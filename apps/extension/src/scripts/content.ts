import type { ProviderRequestMessage, ProviderResponseMessage } from "../lib/messages";

/// Relays EIP-1193 requests from the page's MAIN-world provider (inject.ts)
/// to the background service worker, and posts responses back to the page.
window.addEventListener("message", (event) => {
  if (event.source !== window) return;
  const data = event.data as ProviderRequestMessage | undefined;
  if (!data || data.channel !== "sentinel-provider") return;

  chrome.runtime.sendMessage(data, (response: ProviderResponseMessage) => {
    window.postMessage(response, "*");
  });
});
