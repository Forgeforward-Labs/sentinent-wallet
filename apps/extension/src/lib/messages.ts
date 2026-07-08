/// Message protocol between popup/side-panel UI <-> background service
/// worker, and between the injected page provider <-> content script <->
/// background. All background messaging goes through chrome.runtime
/// sendMessage/onMessage (background is the single source of truth for the
/// keystore and active account).

export type WalletRequest =
  | { type: "GET_STATE" }
  | { type: "CREATE_WALLET"; password: string }
  | { type: "IMPORT_WALLET"; password: string; privateKey: string }
  | { type: "UNLOCK"; password: string }
  | { type: "LOCK" }
  | { type: "SWITCH_ACCOUNT"; account: "eoa" | "sentinel" }
  | { type: "DEPLOY_SENTINEL" }
  | {
      type: "SEND_TX";
      to: string;
      value: string; // wei, as string
      data?: string;
      viaSentinel: boolean;
    }
  | { type: "SIGN_AUTH_CHALLENGE"; timestamp: number }
  | {
      type: "REGISTER_SESSION_KEY";
      dailyLimitWei: string;
      expiry: number;
      allowedContracts: string[];
      allowedSelectors: string[];
    }
  | { type: "REVOKE_SESSION_KEY"; sessionKeyAddress: string }
  | { type: "SET_TELEGRAM_CHAT_ID"; chatId: string }
  | { type: "EXPORT_PRIVATE_KEY"; password: string }
  | { type: "RESOLVE_PENDING_TX"; requestId: string; approve: boolean }
  | { type: "GET_PENDING_TX" }
  | { type: "RESOLVE_PENDING_CONNECTION"; requestId: string; approve: boolean }
  | { type: "GET_PENDING_CONNECTION" }
  | { type: "GET_CONNECTED_ORIGINS" }
  | { type: "DISCONNECT_ORIGIN"; origin: string }
  | { type: "SET_LAYOUT_MODE"; mode: "popup" | "sidebar" };

export interface WalletState {
  hasWallet: boolean;
  unlocked: boolean;
  eoaAddress: string | null;
  sentinelAddress: string | null;
  sentinelDeployed: boolean;
  activeAccount: "eoa" | "sentinel";
  telegramChatId: string | null;
  onboarded: boolean;
}

export interface PendingTxRequest {
  id: string;
  origin: string;
  to: string;
  value: string;
  data: string;
  viaSentinel: boolean;
}

export interface PendingConnectionRequest {
  id: string;
  origin: string;
}

export type WalletResponse<T = unknown> = { ok: true; data: T } | { ok: false; error: string };

/// Sent from the injected page-context provider, relayed by the content
/// script, to the background's EIP-1193 handler.
export interface ProviderRequestMessage {
  channel: "sentinel-provider";
  id: string;
  method: string;
  params?: unknown[];
}

export interface ProviderResponseMessage {
  channel: "sentinel-provider-response";
  id: string;
  result?: unknown;
  error?: string;
}
