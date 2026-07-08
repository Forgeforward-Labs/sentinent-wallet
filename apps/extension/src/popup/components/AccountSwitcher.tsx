import type { WalletState } from "../../lib/messages";

export function AccountSwitcher({ state, onSwitch }: { state: WalletState; onSwitch: (account: "eoa" | "sentinel") => void }) {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <button
        style={{
          flex: 1, borderRadius: 9, padding: "9px 12px", fontSize: 12.5, fontWeight: 700, cursor: "pointer",
          background: state.activeAccount === "eoa" ? "var(--accent-bg)" : "var(--bg-input)",
          border: `1px solid ${state.activeAccount === "eoa" ? "var(--accent-border-mid)" : "var(--border-mid)"}`,
          color: state.activeAccount === "eoa" ? "var(--accent)" : "var(--text-muted)",
          fontFamily: "var(--font-sans)",
        }}
        onClick={() => onSwitch("eoa")}
      >
        EOA
      </button>
      <button
        style={{
          flex: 1, borderRadius: 9, padding: "9px 12px", fontSize: 12.5, fontWeight: 700, cursor: "pointer",
          background: state.activeAccount === "sentinel" ? "var(--accent-bg)" : "var(--bg-input)",
          border: `1px solid ${state.activeAccount === "sentinel" ? "var(--accent-border-mid)" : "var(--border-mid)"}`,
          color: state.activeAccount === "sentinel" ? "var(--accent)" : "var(--text-muted)",
          fontFamily: "var(--font-sans)",
        }}
        onClick={() => onSwitch("sentinel")}
      >
        Sentinel
      </button>
    </div>
  );
}
