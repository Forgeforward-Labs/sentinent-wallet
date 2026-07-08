import { useEffect, useState } from "react";
import { agentApi, type AgentRecord } from "../../lib/agent-api";
import type { View } from "../../lib/navigation";
import { AgentCard } from "../components/AgentCard";

export function AgentList({ onNavigate }: { onNavigate: (view: View) => void }) {
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  function load() {
    agentApi
      .listAgents()
      .then(setAgents)
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }

  useEffect(load, []);

  return (
    <div className="view">
      <div className="section-header">
        <span className="section-title">Agents</span>
        <button className="btn-new-agent" onClick={() => onNavigate("agent-create")}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New Agent
        </button>
      </div>

      {error && <div className="error-box">{error}</div>}
      {agents.length === 0 && !error && (
        <div style={{ textAlign: "center", padding: "32px 0" }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "var(--accent-bg)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
              <path d="M12 2L4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z" />
            </svg>
          </div>
          <p className="hint">No agents yet. Create one to automate your strategy.</p>
        </div>
      )}

      {agents.map((agent) => (
        <AgentCard
          key={agent.id}
          agent={agent}
          onPause={() => agentApi.pauseAgent(agent.id).then(load)}
          onResume={() => agentApi.resumeAgent(agent.id).then(load)}
          onDelete={() => agentApi.deleteAgent(agent.id).then(load)}
          onOpen={() => onNavigate({ name: "agent-detail", agentId: agent.id })}
        />
      ))}
    </div>
  );
}
