import type { View } from "../../lib/navigation";

export function Welcome({ onNavigate }: { onNavigate: (view: View) => void }) {
  return (
    <div className="fullscreen">
      <div className="view-centered">
        <div className="hero-icon-wrap">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z" fill="var(--accent)" />
          </svg>
        </div>

        <div className="view-title-lg">Welcome to Sentinel</div>
        <p className="view-sub" style={{ marginBottom: 32 }}>
          A smart wallet for you — and for the agents that trade on your behalf, within limits you set.
        </p>

        <button className="btn btn-primary" style={{ marginBottom: 12 }} onClick={() => onNavigate("create-wallet")}>
          Get Started
        </button>
        <div style={{ fontSize: 12, color: "var(--text-faint)", cursor: "pointer" }} onClick={() => onNavigate("import-wallet")}>
          Already have a wallet?{" "}
          <span style={{ color: "var(--accent-text)", fontWeight: 600 }}>Import</span>
        </div>
      </div>
    </div>
  );
}
