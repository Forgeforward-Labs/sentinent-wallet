import { useEffect, useState } from "react";
import { agentApi, type AgentRecord, type ExecutionRecord } from "../../lib/agent-api";
import { explorerTxUrl } from "../../lib/chain";
import type { View } from "../../lib/navigation";
import { StatusBadge } from "../components/StatusBadge";

export function AgentDetail({ agentId, onNavigate }: { agentId: string; onNavigate: (view: View) => void }) {
  const [agent, setAgent] = useState<(AgentRecord & { executions: ExecutionRecord[] }) | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    agentApi
      .getAgent(agentId)
      .then(setAgent)
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }

  useEffect(load, [agentId]);

  if (error) {
    return (
      <div className="view">
        <div className="error-box">{error}</div>
        <button className="btn btn-secondary" onClick={() => onNavigate("agent-list")}>Back</button>
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="view" style={{ alignItems: "center", paddingTop: 40 }}>
        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Loading...</div>
      </div>
    );
  }

  const strategy = JSON.parse(agent.strategy);
  const isTrading = agent.agent_type === "trading";

  return (
    <div className="view">
      <div className="back-row">
        <button className="back-btn" onClick={() => onNavigate("agent-list")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <span className="back-title">{isTrading ? "Trading Agent" : "Notification Agent"}</span>
        <div style={{ marginLeft: "auto" }}>
          <StatusBadge status={agent.status} />
        </div>
      </div>

      <div className="card-sm" style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase" as const, letterSpacing: "0.04em", marginBottom: 8 }}>Strategy</div>
        <pre style={{ fontSize: 11, whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
          {JSON.stringify(strategy, null, 2)}
        </pre>
      </div>

      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" as const, letterSpacing: "0.04em", marginBottom: 10 }}>
        Execution History
      </div>
      {agent.executions.length === 0 && <p className="hint">No executions yet.</p>}
      {agent.executions.map((exec) => (
        <div key={exec.id} className="card-sm" style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-sub)", marginBottom: 4 }}>
            {exec.action} — {exec.amount} @ ${exec.price}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5 }}>
            <span style={{ color: exec.status === "success" ? "var(--accent)" : "var(--danger)" }}>{exec.status}</span>
            {exec.tx_hash && (
              <a href={explorerTxUrl(exec.tx_hash)} target="_blank" rel="noreferrer" style={{ color: "var(--accent-text)", textDecoration: "none" }}>
                Tx →
              </a>
            )}
          </div>
        </div>
      ))}

      <div className="agent-actions" style={{ marginTop: 16 }}>
        {agent.status === "watching" && (
          <button className="btn-sm btn-sm-secondary" onClick={() => agentApi.pauseAgent(agent.id).then(load)}>Pause</button>
        )}
        {agent.status === "paused" && (
          <button className="btn-sm btn-sm-secondary" onClick={() => agentApi.resumeAgent(agent.id).then(load)}>Resume</button>
        )}
        <button
          className="btn-sm btn-sm-danger"
          onClick={() => agentApi.deleteAgent(agent.id).then(() => onNavigate("agent-list"))}
        >
          {isTrading ? "Revoke" : "Delete"}
        </button>
      </div>
    </div>
  );
}
