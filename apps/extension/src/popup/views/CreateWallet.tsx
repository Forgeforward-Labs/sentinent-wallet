import { useState } from "react";
import { callBackground } from "../../lib/rpc";
import type { View } from "../../lib/navigation";

export function CreateWallet({ mode, onDone }: { mode: "create" | "import"; onDone: (view: View) => void }) {
  const [privateKey, setPrivateKey] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [backupKey, setBackupKey] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<"seed" | "key">("seed");

  async function handleSubmit() {
    setError(null);
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    if (mode === "import" && !privateKey.trim()) { setError("Enter your seed phrase or private key."); return; }

    setBusy(true);
    try {
      if (mode === "create") {
        const result = await callBackground<{ eoaAddress: string; sentinelAddress: string; privateKey: string }>({
          type: "CREATE_WALLET",
          password,
        });
        setBackupKey(result.privateKey);
      } else {
        await callBackground({ type: "IMPORT_WALLET", password, privateKey: privateKey.trim() });
        onDone("telegram-setup");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (backupKey) {
    return (
      <div className="fullscreen">
        <div className="view-padded">
          <div className="step-label">Step 2 of 5</div>
          <div className="view-title">Back up your key</div>
          <p className="view-sub">
            Write this down and store it somewhere safe. This is the ONLY way to recover your wallet.
          </p>

          <div className="key-card">
            <div className="key-card-label">Private key</div>
            <div className="key-card-value">{backupKey}</div>
          </div>

          <div className="card-warning" style={{ marginBottom: 24 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2.3" style={{ flexShrink: 0 }}>
              <path d="M12 9v4M12 17h.01" /><circle cx="12" cy="12" r="9" />
            </svg>
            <span className="card-warning-text">Never share this phrase. Sentinel will never ask for it.</span>
          </div>

          <div className="view-spacer" />
          <button className="btn btn-primary" onClick={() => onDone("telegram-setup")}>
            I've backed it up, continue →
          </button>
        </div>
      </div>
    );
  }

  if (mode === "import") {
    return (
      <div className="fullscreen">
        <div className="view-padded">
          <div className="step-label">Step 2 of 5</div>
          <div className="view-title">Import your wallet</div>
          <p className="view-sub">
            Restore an existing key. It's encrypted and stored only on this device.
          </p>

          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <button
              className={`btn-toggle ${importMode === "seed" ? "btn-toggle-active" : "btn-toggle-inactive"}`}
              onClick={() => setImportMode("seed")}
            >
              Seed phrase
            </button>
            <button
              className={`btn-toggle ${importMode === "key" ? "btn-toggle-active" : "btn-toggle-inactive"}`}
              onClick={() => setImportMode("key")}
            >
              Private key
            </button>
          </div>

          <textarea
            className="textarea"
            placeholder={importMode === "seed" ? "Enter your 12 or 24 word seed phrase..." : "Enter your private key (0x...)"}
            value={privateKey}
            onChange={(e) => setPrivateKey(e.target.value)}
            style={{ marginBottom: 16 }}
          />

          <div className="field-group">
            <div className="field-label">Password</div>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="field-group">
            <div className="field-label">Confirm Password</div>
            <input className="input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </div>

          {error && <div className="error-box">{error}</div>}
          <div className="view-spacer" />
          <button className="btn btn-primary" disabled={busy} onClick={handleSubmit}>
            {busy ? "Importing..." : "Import Wallet"}
          </button>
        </div>
      </div>
    );
  }

  // Create mode
  return (
    <div className="fullscreen">
      <div className="view-padded">
        <div className="step-label">Step 1 of 5</div>
        <div className="view-title">Set up your keys</div>
        <p className="view-sub">
          This key never leaves your device. It's the only thing that can approve agents or move funds.
        </p>

        <div className="field-group">
          <div className="field-label">Password</div>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="field-group">
          <div className="field-label">Confirm Password</div>
          <input className="input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        </div>

        <div className="card-warning" style={{ marginBottom: 16 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2.3" style={{ flexShrink: 0 }}>
            <path d="M12 9v4M12 17h.01" /><circle cx="12" cy="12" r="9" />
          </svg>
          <span className="card-warning-text">This password encrypts your key locally. Sentinel never sends your key anywhere.</span>
        </div>

        {error && <div className="error-box">{error}</div>}
        <div className="view-spacer" />
        <button className="btn btn-primary" disabled={busy} onClick={handleSubmit}>
          {busy ? "Creating..." : "Create New Wallet"}
        </button>
      </div>
    </div>
  );
}
