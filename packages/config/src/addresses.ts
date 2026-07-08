import { deployedAddresses } from "./deployed-addresses.generated";

export function getDeployedAddresses(chainId: number) {
  const entry = deployedAddresses[chainId];
  if (!entry) {
    throw new Error(
      `No deployed addresses recorded for chain ${chainId}. Run the contracts package's deploy script first.`
    );
  }
  return entry;
}

export { deployedAddresses };
