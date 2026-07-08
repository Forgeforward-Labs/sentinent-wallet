import type { AgentRecord } from "../../lib/agent-api";
import type { AgentStrategy } from "../../lib/strategy-types";
import { StatusBadge } from "./StatusBadge";

function summarize(agent: AgentRecord): string {
  const strategy = JSON.parse(agent.strategy) as AgentStrategy;
  if (strategy.type === "trading") {
    return `${strategy.action === "buy" ? "Buy" : "Sell"} ${strategy.amount.value} BOT on ${strategy.trigger.thresholdPercent}% ${
      strategy.trigger.type === "price_drop" ? "drop" : "rise"
    }`;
  }
  const w = strategy.watch;
  switch (w.source) {
    case "token_price": return `Alert when ${w.tokenSymbol ?? "BOT"} ${w.condition} ${w.priceTarget}`;
    case "gas_price":   return `Alert when gas ${w.gasCondition} ${w.gasTarget} gwei`;
    case "balance":     return `Alert when balance drops below ${w.balanceThreshold}`;
    case "wallet_activity": return `Watching activity on ${w.watchAddress?.slice(0, 8)}...`;
  }
}

export function AgentCard({
  agent,
  onPause,
  onResume,
  onDelete,
  onOpen,
}: {
  agent: AgentRecord;
  onPause: () => void;
  onResume: () => void;
  onDelete: () => void;
  onOpen: () => void;
}) {
  const isTrading = agent.agent_type === "trading";

  return (
    <div className="agent-card">
      <div className="agent-card-top">
        <span className="agent-name">{isTrading ? "Trading Agent" : "Notification Agent"}</span>
        <StatusBadge status={agent.status} />
      </div>

      <button
        style={{ background: "none", border: "none", padding: 0, textAlign: "left", cursor: "pointer", width: "100%" }}
        onClick={onOpen}
      >
        <p className="agent-strategy">{summarize(agent)}</p>
      </button>

      <div className="agent-actions">
        {agent.status === "watching" && (
          <button className="btn-sm btn-sm-secondary" onClick={onPause}>Pause</button>
        )}
        {agent.status === "paused" && (
          <button className="btn-sm btn-sm-secondary" onClick={onResume}>Resume</button>
        )}
        <button className="btn-sm btn-sm-danger" onClick={onDelete}>
          {isTrading ? "Revoke" : "Delete"}
        </button>
      </div>
    </div>
  );
}
