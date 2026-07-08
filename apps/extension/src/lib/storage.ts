/// Thin typed wrapper around chrome.storage.local.

export interface StoredState {
  encryptedKeystore?: string; // JSON string: { salt, iv, ciphertext } all hex
  eoaAddress?: string;
  sentinelAddress?: string;
  sentinelSalt?: string; // bigint as string
  sentinelDeployed?: boolean;
  activeAccount?: "eoa" | "sentinel";
  telegramChatId?: string;
  onboarded?: boolean;
  connectedOrigins?: string[];
}

export async function getStored<K extends keyof StoredState>(
  keys: K[]
): Promise<Pick<StoredState, K>> {
  const result = await chrome.storage.local.get(keys as string[]);
  return result as Pick<StoredState, K>;
}

export async function setStored(patch: Partial<StoredState>): Promise<void> {
  await chrome.storage.local.set(patch);
}

export async function getAllStored(): Promise<StoredState> {
  return (await chrome.storage.local.get()) as StoredState;
}
