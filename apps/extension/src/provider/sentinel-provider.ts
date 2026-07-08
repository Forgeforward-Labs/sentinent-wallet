import type { ProviderRequestMessage, ProviderResponseMessage } from "../lib/messages";

type EthereumEventName = "accountsChanged" | "chainChanged";

// Minimal shield icon, inlined so no extension-resource fetch is needed from
// the page context.
const ICON_DATA_URI =
  "data:image/svg+xml;base64," +
  btoa(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#7c3aed"/><path d="M16 6l9 4v6c0 6-4 9.5-9 10-5-.5-9-4-9-10v-6l9-4z" fill="#fff"/></svg>`
  );

interface EIP6963ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

/// Minimal EIP-1193 provider injected as window.ethereum. Every request is
/// forwarded via window.postMessage to the isolated-world content script,
/// which relays it to the background service worker (the only place the
/// keystore/signing logic lives) and posts the response back.
class SentinelProvider {
  isSentinelWallet = true;
  private listeners = new Map<EthereumEventName, Set<(...args: unknown[]) => void>>();
  private pending = new Map<string, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

  constructor() {
    window.addEventListener("message", (event) => {
      if (event.source !== window) return;
      const data = event.data as ProviderResponseMessage | undefined;
      if (!data || data.channel !== "sentinel-provider-response") return;
      const entry = this.pending.get(data.id);
      if (!entry) return;
      this.pending.delete(data.id);
      if (data.error) entry.reject(new Error(data.error));
      else entry.resolve(data.result);
    });
  }

  async request(args: { method: string; params?: unknown[] }): Promise<unknown> {
    const id = crypto.randomUUID();
    const message: ProviderRequestMessage = {
      channel: "sentinel-provider",
      id,
      method: args.method,
      params: args.params,
    };
    const promise = new Promise<unknown>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
    window.postMessage(message, "*");
    return promise;
  }

  on(event: EthereumEventName, handler: (...args: unknown[]) => void) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(handler);
  }

  removeListener(event: EthereumEventName, handler: (...args: unknown[]) => void) {
    this.listeners.get(event)?.delete(handler);
  }
}

const PROVIDER_INFO: EIP6963ProviderInfo = {
  uuid: crypto.randomUUID(),
  name: "Sentinel Wallet",
  icon: ICON_DATA_URI,
  rdns: "com.sentinelwallet.extension",
};

export function installProvider() {
  const provider = new SentinelProvider();

  // Legacy path: dApps that check window.ethereum directly (still common).
  Object.defineProperty(window, "ethereum", {
    value: provider,
    writable: false,
    configurable: true,
  });

  // EIP-6963 path: most current wallet-connect UIs (RainbowKit, ConnectKit,
  // wagmi, Web3Modal) discover wallets exclusively through this event
  // instead of window.ethereum, specifically to avoid the multi-extension
  // clobbering problem window.ethereum has. Without this announcement,
  // Sentinel never shows up in their wallet lists even though window.ethereum
  // is set correctly.
  const announce = () => {
    window.dispatchEvent(
      new CustomEvent("eip6963:announceProvider", {
        detail: Object.freeze({ info: PROVIDER_INFO, provider }),
      })
    );
  };

  window.addEventListener("eip6963:requestProvider", announce);
  announce();
}
