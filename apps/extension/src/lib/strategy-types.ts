/// Mirrors apps/backend/src/db/types.ts's strategy shapes (SRD §8.2).
/// Kept as a plain data contract duplicated on both sides of the REST API
/// rather than a shared package, since it's a small, stable wire format.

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
    value: string; // native BOT to spend (buy) or DemoToken to sell (sell)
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
