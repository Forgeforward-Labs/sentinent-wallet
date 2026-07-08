import { useState } from "react";
import { callBackground } from "../../lib/rpc";
import type { PendingConnectionRequest, WalletState } from "../../lib/messages";

export function ConnectApproval({
  request,
  state,
  onResolved,
}: {
  request: PendingConnectionRequest;
  state: WalletState;
  onResolved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const address = state.activeAccount === "sentinel" ? state.sentinelAddress : state.eoaAddress;
  const shortAddress = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "—";

  async function resolve(approve: boolean) {
    setBusy(true);
    try {
      await callBackground({ type: "RESOLVE_PENDING_CONNECTION", requestId: request.id, approve });
    } finally {
      setBusy(false);
      onResolved();
    }
  }

  const isSentinel = state.activeAccount === "sentinel";
  const dotColor = isSentinel ? "var(--accent)" : "oklch(65% 0.012 250)";

  return (
    <div className="overlay">
      <div className="overlay-sheet">
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 18 }}>
          <div className="overlay-origin-icon" style={{ width: 44, height: 44, borderRadius: 12, marginBottom: 12, fontSize: 20 }}>
            🌐
          </div>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--text-hi)", marginBottom: 4 }}>{request.origin}</div>
          <div style={{ fontSize: 12, color: "var(--text-dim)" }}>wants to connect to your wallet</div>
        </div>

        <div className="card-sm" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: dotColor, display: "inline-block" }} />
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-hi)" }}>
              {isSentinel ? "Sentinel Wallet" : "EOA"}
            </span>
          </div>
          <span style={{ fontSize: 11.5, color: "var(--text-dim)", fontFamily: "var(--font-mono)" }}>
            {shortAddress}
          </span>
        </div>

        <div style={{ marginBottom: 16 }}>
          {[
            { can: true,  text: "View your address and balance" },
            { can: true,  text: "Request transactions for you to approve" },
            { can: false, text: "Cannot move funds without your signature" },
          ].map(({ can, text }) => (
            <div key={text} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 0" }}>
              <span style={{ color: can ? "var(--accent)" : "var(--danger)", fontSize: 13 }}>{can ? "✓" : "✕"}</span>
              <span style={{ fontSize: 12, color: can ? "var(--text-sub)" : "var(--text-muted)" }}>{text}</span>
            </div>
          ))}
        </div>

        <div className="btn-row">
          <button className="btn btn-secondary" disabled={busy} onClick={() => resolve(false)}>Cancel</button>
          <button className="btn btn-primary" disabled={busy} onClick={() => resolve(true)}>Connect</button>
        </div>
      </div>
    </div>
  );
}
