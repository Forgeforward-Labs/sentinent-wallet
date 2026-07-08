import { useState } from "react";
import { formatEther } from "viem";
import { callBackground } from "../../lib/rpc";
import type { PendingTxRequest } from "../../lib/messages";

export function TxApproval({ request, onResolved }: { request: PendingTxRequest; onResolved: () => void }) {
  const [busy, setBusy] = useState(false);

  async function resolve(approve: boolean) {
    setBusy(true);
    try {
      await callBackground({ type: "RESOLVE_PENDING_TX", requestId: request.id, approve });
    } finally {
      setBusy(false);
      onResolved();
    }
  }

  let value = "0";
  try { value = formatEther(BigInt(request.value || "0x0")); } catch { /* leave 0 */ }

  return (
    <div className="overlay">
      <div className="overlay-sheet">
        <div className="overlay-origin-row">
          <div className="overlay-origin-icon">🌐</div>
          <div>
            <div className="overlay-origin-name">{request.origin}</div>
            <div className="overlay-origin-sub">wants to send a transaction</div>
          </div>
        </div>

        <div className="card-sm" style={{ marginBottom: 14 }}>
          <div className="overlay-detail-row">
            <span className="overlay-detail-label">Via</span>
            <span className="overlay-detail-value">{request.viaSentinel ? "Sentinel Wallet" : "EOA"}</span>
          </div>
          <div className="overlay-detail-row">
            <span className="overlay-detail-label">To</span>
            <span className="overlay-detail-value">{request.to?.slice(0, 10)}...{request.to?.slice(-6)}</span>
          </div>
          <div className="overlay-detail-row" style={{ marginBottom: 0 }}>
            <span className="overlay-detail-label">Value</span>
            <span className="overlay-detail-value">{value} BOT</span>
          </div>
        </div>

        <div className="card-warning" style={{ marginBottom: 16 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2.3">
            <path d="M12 9v4M12 17h.01M10.3 3.9L2.5 17.3a1.5 1.5 0 001.3 2.2h16.4a1.5 1.5 0 001.3-2.2L13.7 3.9a1.5 1.5 0 00-2.6 0z" />
          </svg>
          <span className="card-warning-text">
            Signing as EOA controller — full permissions
          </span>
        </div>

        <div className="btn-row">
          <button className="btn btn-secondary" disabled={busy} onClick={() => resolve(false)}>Reject</button>
          <button className="btn btn-primary" disabled={busy} onClick={() => resolve(true)}>Approve</button>
        </div>
      </div>
    </div>
  );
}
