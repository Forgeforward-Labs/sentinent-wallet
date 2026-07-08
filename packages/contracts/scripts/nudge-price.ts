import hre from "hardhat";
import { parseEther } from "viem";
import { BDEX_V2, bdexRouterAbi, bdexPairAbi, erc20Abi, bohrTestnet } from "@repo/config";
import { readDeployedAddresses } from "./lib/deployed-addresses";

/// Demo helper: moves the DemoToken/WBOT price on cue so the Trading/
/// Notification agents can be triggered predictably during a demo, instead
/// of waiting on real testnet market conditions.
///
/// Usage:
///   NUDGE_DIRECTION=down NUDGE_AMOUNT=5000 hardhat run scripts/nudge-price.ts --network bohr
///     -> sells 5000 DemoToken into the pool for BOT (price of DemoToken drops)
///   NUDGE_DIRECTION=up NUDGE_AMOUNT=2 hardhat run scripts/nudge-price.ts --network bohr
///     -> spends 2 BOT buying DemoToken (price of DemoToken rises)

const direction = process.env.NUDGE_DIRECTION === "up" ? "up" : "down";
const amount = parseEther(process.env.NUDGE_AMOUNT ?? (direction === "down" ? "5000" : "2"));

async function main() {
  const [deployer] = await hre.viem.getWalletClients({ chain: bohrTestnet });
  const publicClient = await hre.viem.getPublicClient({ chain: bohrTestnet });
  const chainId = await publicClient.getChainId();

  const { demoToken, demoPair } = readDeployedAddresses()[chainId] ?? {};
  if (!demoToken || !demoPair) {
    throw new Error("No demoToken/demoPair recorded -- run deploy-demo-token.ts first.");
  }

  const [reserve0, reserve1] = await publicClient.readContract({
    address: demoPair as `0x${string}`,
    abi: bdexPairAbi,
    functionName: "getReserves",
  });
  console.log(`Reserves before: ${reserve0} / ${reserve1}`);

  const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);

  if (direction === "down") {
    console.log(`Selling ${amount} DemoToken for BOT (pushing DemoToken price down)...`);
    await deployer.writeContract({
      address: demoToken as `0x${string}`,
      abi: erc20Abi,
      functionName: "approve",
      args: [BDEX_V2.router, amount],
    });
    const hash = await deployer.writeContract({
      address: BDEX_V2.router,
      abi: bdexRouterAbi,
      functionName: "swapExactTokensForETH",
      args: [amount, 0n, [demoToken as `0x${string}`, BDEX_V2.wbot], deployer.account.address, deadline],
    });
    await publicClient.waitForTransactionReceipt({ hash });
  } else {
    console.log(`Spending ${amount} BOT buying DemoToken (pushing DemoToken price up)...`);
    const hash = await deployer.writeContract({
      address: BDEX_V2.router,
      abi: bdexRouterAbi,
      functionName: "swapExactETHForTokens",
      args: [0n, [BDEX_V2.wbot, demoToken as `0x${string}`], deployer.account.address, deadline],
      value: amount,
    });
    await publicClient.waitForTransactionReceipt({ hash });
  }

  const [after0, after1] = await publicClient.readContract({
    address: demoPair as `0x${string}`,
    abi: bdexPairAbi,
    functionName: "getReserves",
  });
  console.log(`Reserves after: ${after0} / ${after1}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
