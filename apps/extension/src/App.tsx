import { useEffect, useState } from "react";
import "./App.css";
import { callBackground } from "./lib/rpc";
import { openSizedPopupWindow } from "./lib/popup-window";
import { useWalletState } from "./lib/use-wallet-state";
import { viewName, type View } from "./lib/navigation";
import type { WalletState } from "./lib/messages";
import { Welcome } from "./popup/views/Welcome";
import { CreateWallet } from "./popup/views/CreateWallet";
import { TelegramSetup } from "./popup/views/TelegramSetup";
import { Unlock } from "./popup/views/Unlock";
import { Dashboard } from "./popup/views/Dashboard";
import { Send } from "./popup/views/Send";
import { Receive } from "./popup/views/Receive";
import { AgentCreate } from "./popup/views/AgentCreate";
import { AgentList } from "./popup/views/AgentList";
import { AgentDetail } from "./popup/views/AgentDetail";
import { Market } from "./popup/views/Market";
import { Activity } from "./popup/views/Activity";
import { TxApproval } from "./popup/views/TxApproval";
import { ConnectApproval } from "./popup/views/ConnectApproval";
import { Settings } from "./popup/views/Settings";

const POLLABLE_VIEWS = new Set(["dashboard", "send", "receive", "agent-list", "agent-detail", "settings", "market", "activity"]);
const PRE_WALLET_VIEWS = new Set(["create-wallet", "import-wallet"]);
const REPLACEABLE_VIEWS = new Set(["loading", "welcome", "unlock"]);

// Detect from the attribute set on <html> in sidepanel.html; index.html has none → popup
const IS_SIDEPANEL = document.documentElement.dataset.layoutMode === "sidepanel";

async function toggleLayout() {
  if (IS_SIDEPANEL) {
    // 1. Persist preference + update panel behavior (toolbar clicks open popup next time)
    await callBackground({ type: "SET_LAYOUT_MODE", mode: "popup" });
    // 2. Open popup window — chrome.windows.create is reliable unlike chrome.action.openPopup
    await openSizedPopupWindow(chrome.runtime.getURL("index.html"), 390, 640);
    // 3. Close sidepanel only after the popup window is created
    window.close();
  } else {
    // 1. Persist preference + update panel behavior (toolbar clicks open sidepanel next time)
    await callBackground({ type: "SET_LAYOUT_MODE", mode: "sidebar" });
    // 2. Open sidepanel on the most recent normal browser window
    try {
      const windows = await chrome.windows.getAll({ windowTypes: ["normal"] });
      const target = windows.at(-1);
      const sp = chrome.sidePanel as { open: (o: object) => Promise<void> };
      if (target?.id != null) {
        await sp.open({ windowId: target.id });
      }
    } catch { /* ignore */ }
    // 3. Close popup
    window.close();
  }
}

function activeTab(view: View): "wallet" | "agents" | "market" | "activity" | null {
  const n = viewName(view);
  if (["dashboard", "send", "receive"].includes(n)) return "wallet";
  if (["agent-list", "agent-create", "agent-detail"].includes(n)) return "agents";
  if (n === "market") return "market";
  if (n === "activity") return "activity";
  return null;
}

function ShieldIcon({ size = 15, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2L4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z" fill={color} />
    </svg>
  );
}

function Shell({
  view,
  state,
  onNavigate,
  onAccountSwitch,
  children,
}: {
  view: View;
  state: WalletState;
  onNavigate: (v: View) => void;
  onAccountSwitch: (a: "eoa" | "sentinel") => void;
  children: React.ReactNode;
}) {
  const tab = activeTab(view);
  const isSentinel = state.activeAccount === "sentinel";
  const dotColor = isSentinel ? "var(--accent)" : "oklch(65% 0.012 250)";
  const label = isSentinel ? "Sentinel" : "EOA";

  // Highlighted icon = current context; other icon = where toggle will take you
  const popupIconColor  = !IS_SIDEPANEL ? "var(--accent)" : "oklch(52% 0.012 250)";
  const sidebarIconColor = IS_SIDEPANEL  ? "var(--accent)" : "oklch(52% 0.012 250)";

  return (
    <div className="shell">
      <div className="shell-header">
        <div className="shell-logo">
          <div className="shell-logo-icon">
            <ShieldIcon size={15} color="var(--bg-app)" />
          </div>
          <span className="shell-logo-text">Sentinel</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button className="layout-toggle" onClick={toggleLayout} title="Toggle popup / sidebar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke={popupIconColor} strokeWidth="2">
              <rect x="4" y="5" width="16" height="14" rx="2" />
            </svg>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke={sidebarIconColor} strokeWidth="2">
              <rect x="4" y="4" width="16" height="16" rx="2" />
              <path d="M14 4v16" />
            </svg>
          </button>

          <button
            className="account-pill"
            onClick={() => onAccountSwitch(isSentinel ? "eoa" : "sentinel")}
          >
            <span className="account-pill-dot" style={{ background: dotColor }} />
            <span className="account-pill-label">{label}</span>
            <svg className="account-pill-chevron" width="10" height="10" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>
      </div>

      <div className="shell-content">{children}</div>

      <nav className="shell-nav">
        <button className={`nav-tab ${tab === "wallet" ? "active" : ""}`} onClick={() => onNavigate("dashboard")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="6" width="18" height="13" rx="2" />
            <path d="M3 10h18M16 14h2" />
          </svg>
          <span className="nav-tab-label">Wallet</span>
        </button>

        <button className={`nav-tab ${tab === "agents" ? "active" : ""}`} onClick={() => onNavigate("agent-list")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2L4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z" />
          </svg>
          <span className="nav-tab-label">Agents</span>
          <span className="nav-tab-dot" />
        </button>

        <button className={`nav-tab ${tab === "market" ? "active" : ""}`} onClick={() => onNavigate("market")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 3v18h18" /><path d="M7 15l4-5 3 3 5-7" />
          </svg>
          <span className="nav-tab-label">Market</span>
        </button>

        <button className={`nav-tab ${tab === "activity" ? "active" : ""}`} onClick={() => onNavigate("activity")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="9" /><path d="M12 7v5l4 2" />
          </svg>
          <span className="nav-tab-label">Activity</span>
        </button>
      </nav>
    </div>
  );
}

function App() {
  const { state, pendingTx, pendingConnection, loading, refresh } = useWalletState();
  const [view, setView] = useState<View>("loading");

  useEffect(() => {
    if (loading || !state) return;
    setView((current) => {
      const currentName = viewName(current);
      if (!state.hasWallet) {
        return PRE_WALLET_VIEWS.has(currentName) ? current : "welcome";
      }
      if (!state.unlocked) return "unlock";
      if (pendingConnection) return "connect-approval";
      if (pendingTx) return "tx-approval";
      return REPLACEABLE_VIEWS.has(currentName) ? "dashboard" : current;
    });
  }, [loading, state, pendingTx, pendingConnection]);

  useEffect(() => {
    if (!POLLABLE_VIEWS.has(viewName(view))) return;
    const id = setInterval(() => refresh(), 2500);
    return () => clearInterval(id);
  }, [view, refresh]);

  async function handleAccountSwitch(account: "eoa" | "sentinel") {
    await callBackground({ type: "SWITCH_ACCOUNT", account });
    refresh();
  }

  if (loading || !state) {
    return (
      <div className="app-wrapper">
        <div className="fullscreen" style={{ alignItems: "center", justifyContent: "center" }}>
          <div className="hero-icon-wrap">
            <ShieldIcon size={34} color="var(--accent)" />
          </div>
        </div>
      </div>
    );
  }

  const name = viewName(view);

  if (name === "welcome") return <div className="app-wrapper"><Welcome onNavigate={setView} /></div>;
  if (name === "create-wallet") return <div className="app-wrapper"><CreateWallet mode="create" onDone={setView} /></div>;
  if (name === "import-wallet") return <div className="app-wrapper"><CreateWallet mode="import" onDone={setView} /></div>;
  if (name === "unlock") return (
    <div className="app-wrapper">
      <Unlock onUnlocked={() => { refresh(); setView("dashboard"); }} />
    </div>
  );

  const underlyingView: View =
    name === "connect-approval" || name === "tx-approval" ? "dashboard" : view;

  function renderContent() {
    const n = viewName(underlyingView);
    if (typeof underlyingView === "object" && underlyingView.name === "agent-detail") {
      return <AgentDetail agentId={underlyingView.agentId} onNavigate={setView} />;
    }
    switch (n) {
      case "send":           return <Send state={state!} onNavigate={setView} />;
      case "receive":        return <Receive state={state!} onNavigate={setView} />;
      case "agent-list":     return <AgentList onNavigate={setView} />;
      case "agent-create":   return <AgentCreate state={state!} onNavigate={setView} />;
      case "market":         return <Market />;
      case "activity":       return <Activity />;
      case "telegram-setup": return <TelegramSetup state={state!} onDone={setView} />;
      case "settings":       return (
        <Settings state={state!} onNavigate={setView}
          onLocked={() => { refresh(); setView("unlock"); }} />
      );
      default:               return <Dashboard state={state!} onRefresh={refresh} onNavigate={setView} />;
    }
  }

  return (
    <div className="app-wrapper">
      <Shell
        view={underlyingView}
        state={state}
        onNavigate={setView}
        onAccountSwitch={handleAccountSwitch}
      >
        {renderContent()}

        {name === "connect-approval" && pendingConnection && (
          <ConnectApproval
            request={pendingConnection}
            state={state}
            onResolved={() => { refresh(); setView("dashboard"); }}
          />
        )}
        {name === "tx-approval" && pendingTx && (
          <TxApproval
            request={pendingTx}
            onResolved={() => { refresh(); setView("dashboard"); }}
          />
        )}
      </Shell>
    </div>
  );
}

export default App;
