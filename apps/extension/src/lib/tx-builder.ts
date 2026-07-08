import { encodeFunctionData, toFunctionSelector, maxUint256 } from "viem";
import { erc20Abi } from "@repo/config";

export const SWAP_SELECTORS = {
  buy: toFunctionSelector("swapExactETHForTokens(uint256,address[],address,uint256)"),
  sell: toFunctionSelector("swapExactTokensForETH(uint256,uint256,address[],address,uint256)"),
} as const;

/// Owner-only: pre-approves the BDEX router to pull DemoToken out of the
/// Sentinel wallet, so a "sell" trading agent's session key (which can only
/// call swapExactTokensForETH, not approve()) is able to move the router's
/// allowance later.
export function buildApproveCalldata(spender: `0x${string}`, amount: bigint = maxUint256) {
  return encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [spender, amount],
  });
}
