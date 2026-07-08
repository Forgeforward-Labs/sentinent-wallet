import { useState } from "react";
import { callBackground } from "../../lib/rpc";
import { agentApi } from "../../lib/agent-api";
import type { View } from "../../lib/navigation";
import type { WalletState } from "../../lib/messages";

export function TelegramSetup({ state, onDone }: { state: WalletState; onDone: (view: View) => void }) {
  const [chatId, setChatId] = useState(state.telegramChatId ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleVerify() {
    if (!state.eoaAddress) return;
    setError(null);
    setBusy(true);
    try {
      const result = await agentApi.verifyTelegram({ walletAddress: state.eoaAddress, chatId });
      if (!result.verified) { setError(result.error ?? "Could not verify. Did you /start the bot?"); return; }
      await callBackground({ type: "SET_TELEGRAM_CHAT_ID", chatId });
      onDone("dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="view">
      <div className="view-title" style={{ fontSize: 17 }}>Connect Telegram</div>
      <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5, margin: "0 0 20px" }}>
        Agent alerts are delivered via Telegram DM. Message our bot to get your chat ID, then paste it below.
      </p>

      <div style={{ display: "flex", alignItems: "center", gap: 10, background: "var(--bg-input)", border: "1px solid var(--border-mid)", borderRadius: 10, padding: "12px 14px", marginBottom: 16 }}>
        <div style={{ width: 28, height: 28, borderRadius: 8, background: "oklch(35% 0.1 240)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 14 }}>
          ✈️
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-hi)" }}>@SentinelWalletBot</div>
          <div style={{ fontSize: 11, color: "var(--text-dim)" }}>Send /start to get your chat ID</div>
        </div>
      </div>

      <div className="field-group">
        <div className="field-label">Telegram Username or Chat ID</div>
        <input
          className="input"
          placeholder="@yourhandle or 123456789"
          value={chatId}
          onChange={(e) => setChatId(e.target.value)}
        />
      </div>

      {error && <div className="error-box">{error}</div>}

      <button className="btn btn-primary" disabled={busy || !chatId} onClick={handleVerify} style={{ marginBottom: 10 }}>
        {busy ? "Verifying..." : "Connect & Continue"}
      </button>
      <div
        style={{ fontSize: 12, color: "var(--text-faint)", textAlign: "center", cursor: "pointer" }}
        onClick={() => onDone("dashboard")}
      >
        Skip for now
      </div>
    </div>
  );
}
