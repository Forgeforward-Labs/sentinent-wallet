import { useEffect, useState } from "react";
import { agentApi, type AgentRecord } from "../../lib/agent-api";

interface ActivityItem {
  id: string;
  title: string;
  subtitle: string;
  amount: string;
  amountColor: string;
  iconPath: string;
  iconColor: string;
}

export function Activity() {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    agentApi
      .listAgents()
      .then((agents: AgentRecord[]) => {
        const list: ActivityItem[] = agents
          .filter((a) => a.execution_count > 0)
          .map((a) => {
            const strategy = JSON.parse(a.strategy);
            const isTrading = a.agent_type === "trading";
            const date = a.last_triggered
              ? new Date(a.last_triggered * 1000).toLocaleDateString()
              : "—";
            return {
              id: a.id,
              title: isTrading ? `${strategy.action === "buy" ? "Buy" : "Sell"} (Agent)` : "Alert sent",
              subtitle: `${date} · ${a.execution_count} execution${a.execution_count !== 1 ? "s" : ""}`,
              amount: isTrading ? `${strategy.amount?.value ?? "—"} BOT` : "—",
              amountColor: strategy.action === "sell" ? "var(--danger)" : "var(--accent)",
              iconPath: isTrading ? "M3 3v18h18M7 15l4-5 3 3 5-7" : "M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0",
              iconColor: isTrading ? "var(--accent)" : "oklch(80% 0.13 80)",
            };
          });
        setItems(list);
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="view">
      <span className="section-title" style={{ marginBottom: 16, display: "block" }}>Activity</span>

      {loading && <p className="hint" style={{ textAlign: "center", paddingTop: 20 }}>Loading...</p>}

      {!loading && items.length === 0 && (
        <div style={{ textAlign: "center", paddingTop: 32 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "var(--bg-input)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--text-faint)" strokeWidth="2">
              <circle cx="12" cy="12" r="9" /><path d="M12 7v5l4 2" />
            </svg>
          </div>
          <p className="hint">No activity yet. Create an agent to get started.</p>
        </div>
      )}

      {items.map((item) => (
        <div key={item.id} className="activity-item">
          <div className="activity-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={item.iconColor} strokeWidth="2.2">
              <path d={item.iconPath} />
            </svg>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="activity-title">{item.title}</div>
            <div className="activity-sub">{item.subtitle}</div>
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: item.amountColor, fontFamily: "var(--font-mono)" }}>
            {item.amount}
          </div>
        </div>
      ))}
    </div>
  );
}
