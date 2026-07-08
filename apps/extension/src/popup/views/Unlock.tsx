import { useState } from "react";
import { callBackground } from "../../lib/rpc";

export function Unlock({ onUnlocked }: { onUnlocked: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleUnlock() {
    setError(null);
    setBusy(true);
    try {
      await callBackground({ type: "UNLOCK", password });
      onUnlocked();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fullscreen">
      <div className="view-centered">
        <div className="hero-icon-wrap-sm">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z" fill="var(--accent)" />
          </svg>
        </div>

        <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text-heading)", marginBottom: 6 }}>
          Welcome back
        </div>
        <p className="view-sub" style={{ marginBottom: 28 }}>
          Enter your password to unlock Sentinel Wallet
        </p>

        <input
          className="input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && password && handleUnlock()}
          autoFocus
          style={{ marginBottom: 14 }}
        />

        {error && <div className="error-box" style={{ marginBottom: 14 }}>{error}</div>}

        <button className="btn btn-primary" disabled={busy || !password} onClick={handleUnlock}>
          {busy ? "Unlocking..." : "Unlock"}
        </button>
      </div>
    </div>
  );
}
