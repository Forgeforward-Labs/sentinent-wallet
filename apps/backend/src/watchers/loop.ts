import { listActiveAgents, parseStrategy, setAgentStatus, markTriggered } from "../db/agents.js";
import { getUser } from "../db/users.js";
import { notify } from "../telegram/bot.js";
import { messages } from "../telegram/messages.js";
import { getDemoTokenPriceInBot } from "./price.js";
import { getGasPriceGwei } from "./gas.js";
import { getNativeBalance, getTokenBalance } from "./balance.js";
import { scanBlocksForActivity, getLatestBlockNumber } from "./wallet.js";
import { executeTradingAgent } from "../agentRuntime/tradingAgent.js";
import type { AgentRow, NotificationStrategy, TradingStrategy } from "../db/types.js";
import { explorerTxUrl } from "../lib/chain.js";

const POLL_INTERVAL_MS = 10_000;
const lastCheckedBlock = new Map<string, bigint>();

function isTradingTriggerMet(strategy: TradingStrategy, referencePrice: number, currentPrice: number): boolean {
  const dropPct = ((referencePrice - currentPrice) / referencePrice) * 100;
  const risePct = ((currentPrice - referencePrice) / referencePrice) * 100;
  return strategy.trigger.type === "price_drop"
    ? dropPct >= strategy.trigger.thresholdPercent
    : risePct >= strategy.trigger.thresholdPercent;
}

function cooldownActive(agent: AgentRow, cooldownMinutes?: number): boolean {
  if (!cooldownMinutes || !agent.last_triggered) return false;
  return Date.now() - agent.last_triggered < cooldownMinutes * 60_000;
}

async function processTradingAgent(agent: AgentRow) {
  const strategy = parseStrategy(agent) as TradingStrategy;
  const currentPrice = await getDemoTokenPriceInBot();
  const referencePrice = agent.reference_price ?? currentPrice;
  if (isTradingTriggerMet(strategy, referencePrice, currentPrice)) {
    await executeTradingAgent(agent);
  }
}

async function processNotificationAgent(agent: AgentRow) {
  const strategy = parseStrategy(agent) as NotificationStrategy;
  const user = getUser(agent.wallet_address);
  if (!user?.telegram_chat_id) return;
  if (cooldownActive(agent, strategy.watch.cooldownMinutes)) return;

  let triggered = false;
  let message = "";

  switch (strategy.watch.source) {
    case "token_price": {
      const current = await getDemoTokenPriceInBot();
      const target = strategy.watch.priceTarget ?? 0;
      triggered =
        strategy.watch.condition === "below" ? current < target : current > target;
      if (triggered) {
        message = messages.priceAlert({
          tokenSymbol: strategy.watch.tokenSymbol ?? "SDT",
          condition: strategy.watch.condition ?? "below",
          target,
          current,
        });
      }
      break;
    }
    case "gas_price": {
      const current = await getGasPriceGwei();
      const target = strategy.watch.gasTarget ?? 0;
      triggered = strategy.watch.gasCondition === "below" ? current < target : current > target;
      if (triggered) {
        message = messages.gasAlert({ gwei: current });
      }
      break;
    }
    case "balance": {
      const current = await getNativeBalance(user.sentinel_address);
      const threshold = strategy.watch.balanceThreshold ?? 0;
      triggered = current < threshold;
      if (triggered) {
        message = messages.balanceAlert({
          tokenSymbol: "BOT",
          current,
          threshold,
          wallet: user.sentinel_address,
        });
      }
      break;
    }
    case "wallet_activity": {
      const watchAddress = strategy.watch.watchAddress ?? user.sentinel_address;
      const latest = await getLatestBlockNumber();
      const from = lastCheckedBlock.get(agent.id) ?? latest;
      lastCheckedBlock.set(agent.id, latest);
      if (latest > from) {
        const events = await scanBlocksForActivity(watchAddress, from + 1n, latest);
        if (events.length > 0) {
          const event = events[0]!;
          triggered = true;
          message = messages.walletActivity({
            watched: watchAddress,
            from: event.from,
            value: event.value.toString(),
            txUrl: explorerTxUrl(event.hash),
          });
        }
      }
      break;
    }
  }

  if (triggered) {
    const delivered = await notify(user.telegram_chat_id, message);
    markTriggered(agent.id);
    if (strategy.executeOnce) {
      setAgentStatus(agent.id, "completed");
    }
    if (!delivered) {
      console.warn(`Notification for agent ${agent.id} failed to deliver.`);
    }
  }
}

async function tick() {
  const agents = listActiveAgents().filter((a) => a.status === "watching");
  for (const agent of agents) {
    try {
      if (agent.agent_type === "trading") {
        await processTradingAgent(agent);
      } else {
        await processNotificationAgent(agent);
      }
    } catch (error) {
      console.error(`Watcher tick failed for agent ${agent.id}:`, error);
    }
  }
}

let intervalHandle: ReturnType<typeof setInterval> | undefined;

export function startWatcherLoop() {
  if (intervalHandle) return;
  intervalHandle = setInterval(() => {
    tick().catch((error) => console.error("Watcher loop tick failed:", error));
  }, POLL_INTERVAL_MS);
  console.log(`Watcher loop started (polling every ${POLL_INTERVAL_MS / 1000}s).`);
}

export function stopWatcherLoop() {
  if (intervalHandle) clearInterval(intervalHandle);
  intervalHandle = undefined;
}
