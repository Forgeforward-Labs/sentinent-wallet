import type { WalletState } from "../../lib/messages";
import type { View } from "../../lib/navigation";
import { AddressQRCode } from "../components/AddressQRCode";

export function Receive({ state, onNavigate }: { state: WalletState; onNavigate: (view: View) => void }) {
  const address = state.activeAccount === "sentinel" ? state.sentinelAddress : state.eoaAddress;

  function copyAddress() {
    if (address) navigator.clipboard.writeText(address).catch(() => {});
  }

  return (
    <div className="view">
      <div className="back-row">
        <button className="back-btn" onClick={() => onNavigate("dashboard")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <span className="back-title">Receive</span>
      </div>

      <p style={{ fontSize: 12.5, color: "var(--text-muted)", textAlign: "center", lineHeight: 1.5, margin: "0 0 20px" }}>
        Send BOT or any supported asset to this address. Funds arrive directly in your Sentinel wallet.
      </p>

      {address ? (
        <AddressQRCode value={address} size={150} />
      ) : (
        <div className="qr-placeholder" style={{ width: 150, height: 150, margin: "0 auto 20px" }}>
          No address
        </div>
      )}

      <div className="key-card">
        <div className="key-card-label">
          {state.activeAccount === "sentinel" ? "Sentinel wallet" : "EOA"} address
        </div>
        <div className="key-card-value">{address ?? "—"}</div>
      </div>

      <button className="btn btn-primary" onClick={copyAddress} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
          <rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 012-2h10" />
        </svg>
        Copy Address
      </button>

      <div className="card-warning" style={{ marginTop: 16 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2.3" style={{ flexShrink: 0 }}>
          <path d="M12 9v4M12 17h.01" /><circle cx="12" cy="12" r="9" />
        </svg>
        <span className="card-warning-text">
          Only send assets on BOT Chain. Other networks will result in permanent loss.
        </span>
      </div>
    </div>
  );
}
