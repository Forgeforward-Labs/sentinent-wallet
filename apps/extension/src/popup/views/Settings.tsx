import { useEffect, useState } from "react";
import { callBackground } from "../../lib/rpc";
import { explorerAddressUrl } from "../../lib/chain";
import type { WalletState } from "../../lib/messages";
import type { View } from "../../lib/navigation";

export function Settings({ state, onLocked, onNavigate }: { state: WalletState; onLocked: () => void; onNavigate: (view: View) => void }) {
  const [exportPassword, setExportPassword] = useState("");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [connectedOrigins, setConnectedOrigins] = useState<string[]>([]);

  function loadOrigins() {
    callBackground<string[]>({ type: "GET_CONNECTED_ORIGINS" }).then(setConnectedOrigins);
  }
  useEffect(loadOrigins, []);

  async function handleDisconnect(origin: string) {
    await callBackground({ type: "DISCONNECT_ORIGIN", origin });
    loadOrigins();
  }

  async function handleLock() {
    await callBackground({ type: "LOCK" });
    onLocked();
  }

  async function handleExport() {
    setError(null);
    try {
      const result = await callBackground<{ privateKey: string }>({ type: "EXPORT_PRIVATE_KEY", password: exportPassword });
      setRevealedKey(result.privateKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function shortAddr(addr: string | null) {
    return addr ? `${addr.slice(0, 8)}...${addr.slice(-6)}` : "—";
  }

  return (
    <div className="view">
      <div className="back-row" style={{ marginBottom: 16 }}>
        <button className="back-btn" onClick={() => onNavigate("dashboard")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <span className="back-title">Settings</span>
      </div>

      <div className="card-sm" style={{ marginBottom: 14 }}>
        <div className="settings-row">
          <span className="settings-label">EOA</span>
          <a href={explorerAddressUrl(state.eoaAddress ?? "")} target="_blank" rel="noreferrer" style={{ color: "var(--accent-text)", fontSize: 11.5, fontFamily: "var(--font-mono)" }}>
            {shortAddr(state.eoaAddress)}
          </a>
        </div>
        <div className="settings-row">
          <span className="settings-label">Sentinel Wallet</span>
          <a href={explorerAddressUrl(state.sentinelAddress ?? "")} target="_blank" rel="noreferrer" style={{ color: "var(--accent-text)", fontSize: 11.5, fontFamily: "var(--font-mono)" }}>
            {shortAddr(state.sentinelAddress)}
          </a>
        </div>
        <div className="settings-row">
          <span className="settings-label">Telegram</span>
          <span className="settings-value" style={{ color: state.telegramChatId ? "var(--accent)" : "var(--text-faint)" }}>
            {state.telegramChatId ? "Connected" : "Not connected"}
          </span>
        </div>
      </div>

      {!state.telegramChatId && (
        <button className="btn btn-secondary" style={{ marginBottom: 14 }} onClick={() => onNavigate("telegram-setup")}>
          Connect Telegram
        </button>
      )}

      <div className="card-sm" style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase" as const, letterSpacing: "0.04em", marginBottom: 10 }}>
          Connected Sites
        </div>
        {connectedOrigins.length === 0 && <p className="hint">No sites connected.</p>}
        {connectedOrigins.map((origin) => (
          <div key={origin} className="settings-row">
            <span style={{ fontSize: 12, color: "var(--text-sub)" }}>{origin}</span>
            <button
              style={{ background: "none", border: "none", color: "var(--danger)", fontSize: 11.5, cursor: "pointer", fontFamily: "var(--font-sans)" }}
              onClick={() => handleDisconnect(origin)}
            >
              Disconnect
            </button>
          </div>
        ))}
      </div>

      <div className="card-sm" style={{ marginBottom: 14 }}>
        {!showExport && (
          <button className="btn btn-danger" onClick={() => setShowExport(true)}>
            Export Private Key
          </button>
        )}
        {showExport && !revealedKey && (
          <>
            <p className="hint" style={{ marginBottom: 10 }}>Enter your password to reveal your private key.</p>
            <input
              className="input"
              type="password"
              placeholder="Password"
              value={exportPassword}
              onChange={(e) => setExportPassword(e.target.value)}
              style={{ marginBottom: 10 }}
            />
            {error && <div className="error-box" style={{ marginBottom: 10 }}>{error}</div>}
            <button className="btn btn-danger" onClick={handleExport}>Reveal</button>
          </>
        )}
        {revealedKey && (
          <>
            <p className="hint" style={{ marginBottom: 8 }}>Never share this. Anyone with this key controls your wallet.</p>
            <div className="key-card-value" style={{ wordBreak: "break-all", fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
              {revealedKey}
            </div>
          </>
        )}
      </div>

      <button className="btn btn-secondary" onClick={handleLock}>
        Lock Wallet
      </button>
    </div>
  );
}
