export type AgentType = "trading" | "notification";
export type AgentStatus = "watching" | "paused" | "executed" | "completed" | "error" | "revoked";

export interface UserRow {
  wallet_address: string;
  sentinel_address: string;
  telegram_chat_id: string | null;
  notifications_enabled: number;
  created_at: number;
  updated_at: number;
}

export interface AgentRow {
  id: string;
  wallet_address: string;
  agent_type: AgentType;
  session_key_address: string | null;
  session_key_secret: string | null;
  strategy: string;
  status: AgentStatus;
  reference_price: number | null;
  created_at: number;
  updated_at: number;
  last_triggered: number | null;
  execution_count: number;
}

export interface ExecutionRow {
  id: string;
  agent_id: string;
  tx_hash: string;
  action: "buy" | "sell";
  amount: string;
  price: number;
  gas_used: string | null;
  status: "success" | "failed" | "reverted";
  error: string | null;
  created_at: number;
}

export type NotificationMessageType =
  | "execution_success"
  | "execution_failed"
  | "price_alert"
  | "wallet_activity"
  | "gas_alert"
  | "balance_alert"
  | "expiry_warning"
  | "limit_warning"
  | "revoked";

export interface NotificationRow {
  id: string;
  agent_id: string;
  chat_id: string;
  message_type: NotificationMessageType;
  message: string;
  sent_at: number;
  delivered: number;
}

// -- Strategy shapes (mirrors SRD §8.2) --

export interface TradingStrategy {
  type: "trading";
  executeOnce: boolean;
  action: "buy" | "sell";
  tokenSymbol: string;
  trigger: {
    type: "price_drop" | "price_rise";
    thresholdPercent: number;
  };
  amount: {
    value: string; // amount of native BOT to spend (buy) or DemoToken to sell (sell)
    maxSpendPerDay: string; // native BOT per day
  };
  expiry: number;
}

export interface NotificationStrategy {
  type: "notification";
  executeOnce: boolean;
  watch: {
    source: "token_price" | "wallet_activity" | "gas_price" | "balance";
    tokenSymbol?: string;
    condition?: "above" | "below";
    priceTarget?: number;
    watchAddress?: string;
    gasCondition?: "above" | "below";
    gasTarget?: number;
    balanceThreshold?: number;
    cooldownMinutes?: number;
  };
}

export type AgentStrategy = TradingStrategy | NotificationStrategy;
