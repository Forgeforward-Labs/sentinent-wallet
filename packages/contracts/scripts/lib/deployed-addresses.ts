import { existsSync, readFileSync } from "fs";
import { join } from "path";

export const DEPLOYED_ADDRESSES_PATH = join(
  __dirname,
  "..",
  "..",
  "..",
  "config",
  "src",
  "deployed-addresses.generated.ts"
);

type DeployedAddresses = Record<
  number,
  {
    chainId: number;
    sentinelWalletFactory?: string;
    demoToken?: string;
    demoPair?: string;
    deployedAt?: string;
  }
>;

/// Reads the current generated addresses file by extracting the JSON object
/// literal out of the `export const deployedAddresses: ... = {...}` source
/// (avoids needing a TS/JS import across the two packages' build graphs).
export function readDeployedAddresses(): DeployedAddresses {
  if (!existsSync(DEPLOYED_ADDRESSES_PATH)) return {};
  const source = readFileSync(DEPLOYED_ADDRESSES_PATH, "utf-8");
  const match = source.match(/=\s*(\{[\s\S]*\});?\s*$/);
  if (!match) return {};
  return JSON.parse(match[1]!) as DeployedAddresses;
}
