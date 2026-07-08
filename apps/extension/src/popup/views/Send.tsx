import { useState } from "react";
import { parseEther } from "viem";
import { callBackground } from "../../lib/rpc";
import { explorerTxUrl } from "../../lib/chain";
import type { WalletState } from "../../lib/messages";
import type { View } from "../../lib/navigation";

export function Send({ state, onNavigate }: { state: WalletState; onNavigate: (view: View) => void }) {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);

  async function handleSend() {
    setError(null);
    setBusy(true);
    try {
      const value = parseEther(amount || "0");
      const result = await callBackground<{ hash: string }>({
        type: "SEND_TX",
        to,
        value: value.toString(),
        viaSentinel: state.activeAccount === "sentinel",
      });
      setTxHash(result.hash);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (txHash) {
    return (
      <div className="view" style={{ alignItems: "center", textAlign: "center", paddingTop: 40 }}>
        <div style={{ width: 56, height: 56, borderRadius: 14, background: "var(--accent-bg)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5">
            <path d="M5 12l5 5L19 7" />
          </svg>
        </div>
        <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text-heading)", marginBottom: 8 }}>Sent</div>
        <a href={explorerTxUrl(txHash)} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "var(--accent-text)", marginBottom: 24, display: "block" }}>
          View on explorer →
        </a>
        <button className="btn btn-primary" onClick={() => onNavigate("dashboard")}>Done</button>
      </div>
    );
  }

  return (
    <div className="view">
      <div className="back-row">
        <button className="back-btn" onClick={() => onNavigate("dashboard")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <span className="back-title">Send</span>
      </div>

      <div className="field-group">
        <div className="field-label">Recipient Address</div>
        <input
          className="input"
          placeholder="0x..."
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>

      <div className="field-group">
        <div className="field-label">Asset</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--bg-input)", border: "1px solid var(--border-mid)", borderRadius: 10, padding: "12px 14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 22, height: 22, borderRadius: "50%", background: "var(--accent)" }} />
            <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-hi)" }}>BOT</span>
          </div>
          <span style={{ fontSize: 12, color: "var(--text-dim)" }}>Balance: —</span>
        </div>
      </div>

      <div className="field-group">
        <div className="field-label">Amount</div>
        <div className="input-row">
          <input
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <span className="input-row-accent">MAX</span>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-dim)", padding: "10px 0", borderTop: "1px solid var(--border-faint)", marginBottom: 8 }}>
        <span>Network fee</span>
        <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-sub)" }}>~0.002 BOT</span>
      </div>

      {error && <div className="error-box">{error}</div>}

      <button className="btn btn-primary" disabled={busy || !to || !amount} onClick={handleSend}>
        {busy ? "Sending..." : "Review Send"}
      </button>
    </div>
  );
}
