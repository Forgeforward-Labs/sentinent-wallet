import { encodeFunctionData, parseEther, formatEther } from "viem";
import { BDEX_V2, bdexRouterAbi, erc20Abi, sentinelWalletAbi, getDeployedAddresses } from "../lib/config.js";
import { publicClient, walletClientFromPrivateKey, explorerTxUrl } from "../lib/chain.js";
import { decryptSecret } from "../lib/crypto.js";
import { getDemoTokenPriceInBot } from "../watchers/price.js";
import { getAgent, markTriggered, setAgentStatus, parseStrategy } from "../db/agents.js";
import { recordExecution, listExecutionsForAgent } from "../db/executions.js";
import { getUser } from "../db/users.js";
import { notify } from "../telegram/bot.js";
import { messages } from "../telegram/messages.js";
import type { AgentRow, TradingStrategy } from "../db/types.js";

const MAX_RETRIES = 3;
const SWAP_DEADLINE_SECONDS = 3600;

function todaySpendSoFar(agentId: string): number {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  return listExecutionsForAgent(agentId)
    .filter((e) => e.status === "success" && e.created_at >= startOfDay.getTime())
    .reduce((sum, e) => sum + Number(e.amount), 0);
}

async function buildSwapCall(strategy: TradingStrategy, demoToken: string, sentinelWallet: string) {
  const deadline = BigInt(Math.floor(Date.now() / 1000) + SWAP_DEADLINE_SECONDS);

  if (strategy.action === "buy") {
    const amountIn = parseEther(strategy.amount.value);
    const swapCalldata = encodeFunctionData({
      abi: bdexRouterAbi,
      functionName: "swapExactETHForTokens",
      args: [0n, [BDEX_V2.wbot, demoToken as `0x${string}`], sentinelWallet as `0x${string}`, deadline],
    });
    return { target: BDEX_V2.router, value: amountIn, data: swapCalldata };
  }

  const amountIn = parseEther(strategy.amount.value);
  const swapCalldata = encodeFunctionData({
    abi: bdexRouterAbi,
    functionName: "swapExactTokensForETH",
    args: [amountIn, 0n, [demoToken as `0x${string}`, BDEX_V2.wbot], sentinelWallet as `0x${string}`, deadline],
  });
  return { target: BDEX_V2.router, value: 0n, data: swapCalldata };
}

/// Executes a trading agent once its watcher-detected condition has fired.
/// Re-validates the price, builds the swap, signs with the session key, and
/// submits directly to SentinelWallet.execute() (no bundler/EntryPoint).
export async function executeTradingAgent(agent: AgentRow): Promise<void> {
  const strategy = parseStrategy(agent) as TradingStrategy;
  const user = getUser(agent.wallet_address);
  if (!user) throw new Error(`No user found for wallet ${agent.wallet_address}`);
  if (!agent.session_key_secret) throw new Error(`Agent ${agent.id} has no session key secret`);

  const chainId = await publicClient.getChainId();
  const { demoToken } = getDeployedAddresses(chainId);
  if (!demoToken) throw new Error("demoToken not configured for this chain");

  // Sell-side spend can't be capped by the contract's value-based daily
  // limit (native `value` is 0 for a token-in swap), so we enforce it
  // off-chain here as a best-effort mitigation for that gap.
  if (strategy.action === "sell") {
    const spent = todaySpendSoFar(agent.id);
    const requested = Number(strategy.amount.value);
    if (spent + requested > Number(strategy.amount.maxSpendPerDay)) {
      await notify(
        user.telegram_chat_id ?? "",
        messages.tradingFailed({
          reason: "Daily limit exceeded (off-chain sell-side check)",
          spentToday: spent,
          dailyLimit: Number(strategy.amount.maxSpendPerDay),
          required: requested,
        })
      );
      return;
    }
  }

  // Re-validate the trigger with a fresh price read to avoid acting on a
  // stale condition.
  const currentPrice = await getDemoTokenPriceInBot();
  const referencePrice = agent.reference_price ?? currentPrice;
  const dropPct = ((referencePrice - currentPrice) / referencePrice) * 100;
  const risePct = ((currentPrice - referencePrice) / referencePrice) * 100;
  const conditionStillMet =
    strategy.trigger.type === "price_drop"
      ? dropPct >= strategy.trigger.thresholdPercent
      : risePct >= strategy.trigger.thresholdPercent;

  if (!conditionStillMet) {
    console.log(`Agent ${agent.id}: condition no longer met on re-validation, skipping.`);
    return;
  }

  const sessionKeyPrivateKey = decryptSecret(agent.session_key_secret) as `0x${string}`;
  const sessionKeyClient = walletClientFromPrivateKey(sessionKeyPrivateKey);
  const { target, value, data } = await buildSwapCall(strategy, demoToken, user.sentinel_address);

  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const hash = await sessionKeyClient.writeContract({
        address: user.sentinel_address as `0x${string}`,
        abi: sentinelWalletAbi,
        functionName: "execute",
        args: [target, value, data],
      });
      const receipt = await publicClient.waitForTransactionReceipt({ hash });

      if (receipt.status === "reverted") {
        recordExecution({
          agentId: agent.id,
          txHash: hash,
          action: strategy.action,
          amount: strategy.amount.value,
          price: currentPrice,
          status: "reverted",
        });
        await notify(user.telegram_chat_id ?? "", messages.tradingReverted());
        return;
      }

      recordExecution({
        agentId: agent.id,
        txHash: hash,
        action: strategy.action,
        amount: strategy.amount.value,
        price: currentPrice,
        gasUsed: receipt.gasUsed.toString(),
        status: "success",
      });
      markTriggered(agent.id);
      if (strategy.executeOnce) {
        setAgentStatus(agent.id, "executed");
      }

      await notify(
        user.telegram_chat_id ?? "",
        messages.tradingExecuted({
          action: strategy.action,
          amount: strategy.amount.value,
          tokenSymbol: "SDT",
          price: currentPrice,
          thresholdPercent: strategy.trigger.thresholdPercent,
          referencePrice,
          spent: strategy.action === "buy" ? Number(strategy.amount.value) : 0,
          dailyLimit: Number(strategy.amount.maxSpendPerDay),
          txUrl: explorerTxUrl(hash),
        })
      );
      return;
    } catch (error) {
      lastError = error;
      console.error(`Agent ${agent.id} execution attempt ${attempt} failed:`, error);
      if (attempt < MAX_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, 2 ** attempt * 1000));
      }
    }
  }

  setAgentStatus(agent.id, "error");
  recordExecution({
    agentId: agent.id,
    txHash: "",
    action: strategy.action,
    amount: strategy.amount.value,
    price: currentPrice,
    status: "failed",
    error: String(lastError),
  });
  await notify(
    user.telegram_chat_id ?? "",
    messages.tradingFailed({
      reason: String(lastError),
      spentToday: todaySpendSoFar(agent.id),
      dailyLimit: Number(strategy.amount.maxSpendPerDay),
      required: Number(strategy.amount.value),
    })
  );
}
