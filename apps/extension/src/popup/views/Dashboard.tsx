import { useEffect, useState } from "react";
import type { WalletState } from "../../lib/messages";
import type { View } from "../../lib/navigation";
import { getBalances, isSentinelDeployed, type Balances } from "../../lib/account-manager";
import { agentApi, type AgentRecord } from "../../lib/agent-api";
import { callBackground } from "../../lib/rpc";
import { AgentCard } from "../components/AgentCard";

const DEMO_ASSETS = [
  { symbol: "BOT", name: "BOT Chain", color: "var(--accent)", initial: "B" },
  { symbol: "USDC", name: "USD Coin", color: "oklch(72% 0.14 240)", initial: "U" },
];

export function Dashboard({
  state,
  onRefresh,
  onNavigate,
}: {
  state: WalletState;
  onRefresh: () => void;
  onNavigate: (view: View) => void;
}) {
  const [balances, setBalances] = useState<Balances | null>(null);
  const [deployed, setDeployed] = useState(state.sentinelDeployed);
  const [deploying, setDeploying] = useState(false);
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [agentsError, setAgentsError] = useState<string | null>(null);

  const address = state.activeAccount === "sentinel" ? state.sentinelAddress : state.eoaAddress;
  const botBalance = state.activeAccount === "sentinel"
    ? (balances?.sentinelBot ?? "0")
    : (balances?.eoaBot ?? "0");

  useEffect(() => {
    getBalances(state.eoaAddress, state.sentinelAddress).then(setBalances);
    if (state.sentinelAddress && !deployed) {
      isSentinelDeployed(state.sentinelAddress).then(setDeployed);
    }
    agentApi
      .listAgents()
      .then((list) => setAgents(list.slice(0, 2)))
      .catch((err) => setAgentsError(err instanceof Error ? err.message : String(err)));
  }, [state.eoaAddress, state.sentinelAddress, deployed]);

  async function handleDeploy() {
    setDeploying(true);
    try {
      await callBackground({ type: "DEPLOY_SENTINEL" });
      setDeployed(true);
      onRefresh();
    } finally {
      setDeploying(false);
    }
  }

  const shortAddress = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : "—";

  return (
    <div className="view">
      {/* Balance card */}
      <div className="card-gradient" style={{ marginBottom: 16 }}>
        <div className="balance-label-sm">
          {state.activeAccount === "sentinel" ? "Sentinel" : "EOA"} Balance
        </div>
        <div className="balance-amount">
          {Number(botBalance).toFixed(2)}{" "}
          <span className="balance-amount-unit">BOT</span>
        </div>
        <div className="balance-usd">≈ ${(Number(botBalance) * 1.65).toFixed(2)} USD</div>
        <div className="balance-address-pill">
          <span className="balance-address-text mono">{shortAddress}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="2">
            <rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 012-2h10" />
          </svg>
        </div>
      </div>

      {!deployed && state.activeAccount === "sentinel" && (
        <button className="btn btn-secondary" disabled={deploying} onClick={handleDeploy} style={{ marginBottom: 4 }}>
          {deploying ? "Deploying..." : "Deploy Sentinel Wallet"}
        </button>
      )}

      {/* Quick actions */}
      <div className="quick-actions">
        <button className="quick-action" onClick={() => onNavigate("send")}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-sub)" strokeWidth="2">
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
          <span className="quick-action-label">Send</span>
        </button>
        <button className="quick-action" onClick={() => onNavigate("receive")}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-sub)" strokeWidth="2">
            <path d="M12 5v14M5 12l7 7 7-7" />
          </svg>
          <span className="quick-action-label">Receive</span>
        </button>
        <button className="quick-action" onClick={() => onNavigate("agent-list")}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-sub)" strokeWidth="2">
            <path d="M12 2L4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z" />
          </svg>
          <span className="quick-action-label">Agents</span>
        </button>
      </div>

      {/* Assets */}
      <div className="section-header" style={{ marginBottom: 4 }}>
        <span className="section-title-sm">Assets</span>
      </div>
      {DEMO_ASSETS.map((asset) => (
        <div key={asset.symbol} className="asset-item">
          <div className="asset-icon" style={{ background: asset.color }}>
            {asset.initial}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="asset-name">{asset.symbol}</div>
            <div className="asset-symbol">{asset.name}</div>
          </div>
          <div>
            <div className="asset-balance">
              {asset.symbol === "BOT" ? Number(botBalance).toFixed(2) : "0.00"}
            </div>
            <div className="asset-usd">
              ${asset.symbol === "BOT" ? (Number(botBalance) * 1.65).toFixed(2) : "0.00"}
            </div>
          </div>
        </div>
      ))}

      {/* Agents preview */}
      <div className="section-header" style={{ marginTop: 18 }}>
        <span className="section-title-sm">Agents</span>
        <button className="btn-new-agent" onClick={() => onNavigate("agent-create")}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New Agent
        </button>
      </div>

      {agentsError && <div className="error-box">{agentsError}</div>}
      {agents.length === 0 && !agentsError && (
        <p className="hint" style={{ textAlign: "center", padding: "16px 0" }}>No agents yet.</p>
      )}
      {agents.map((agent) => (
        <AgentCard
          key={agent.id}
          agent={agent}
          onPause={() => {
            setAgents((prev) => prev.map((a) => a.id === agent.id ? { ...a, status: "paused" } : a));
            agentApi.pauseAgent(agent.id).catch(onRefresh);
          }}
          onResume={() => {
            setAgents((prev) => prev.map((a) => a.id === agent.id ? { ...a, status: "watching" } : a));
            agentApi.resumeAgent(agent.id).catch(onRefresh);
          }}
          onDelete={() => {
            setAgents((prev) => prev.filter((a) => a.id !== agent.id));
            agentApi.deleteAgent(agent.id).catch(onRefresh);
          }}
          onOpen={() => onNavigate({ name: "agent-detail", agentId: agent.id })}
        />
      ))}

      {/* Settings link */}
      <div style={{ textAlign: "center", marginTop: 8 }}>
        <button
          style={{ background: "none", border: "none", fontSize: 11.5, color: "var(--text-faint)", cursor: "pointer", fontFamily: "var(--font-sans)" }}
          onClick={() => onNavigate("settings")}
        >
          Settings
        </button>
      </div>
    </div>
  );
}
