import type { WalletRequest, WalletResponse } from "./messages";

/// Sends a typed request to the background service worker and unwraps the
/// WalletResponse envelope, throwing on failure.
export async function callBackground<T = unknown>(request: WalletRequest): Promise<T> {
  const response = (await chrome.runtime.sendMessage(request)) as WalletResponse<T>;
  if (response.ok === false) throw new Error(response.error);
  return response.data;
}
