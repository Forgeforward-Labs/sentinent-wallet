import { formatUnits } from "viem";
import { publicClient } from "../lib/chain.js";

export async function getGasPriceGwei(): Promise<number> {
  const gasPrice = await publicClient.getGasPrice();
  return Number(formatUnits(gasPrice, 9));
}
