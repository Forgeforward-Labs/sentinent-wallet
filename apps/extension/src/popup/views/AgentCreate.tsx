import { useState } from "react";
import { parseEther } from "viem";
import { BDEX_V2, getDeployedAddresses, bohrTestnet } from "@repo/config";
import { callBackground } from "../../lib/rpc";
import { agentApi } from "../../lib/agent-api";
import { SWAP_SELECTORS, buildApproveCalldata } from "../../lib/tx-builder";
import type { WalletState } from "../../lib/messages";
import type { View } from "../../lib/navigation";
import type { TradingStrategy, NotificationStrategy } from "../../lib/strategy-types";
import { PermissionSummary } from "../components/PermissionSummary";

type Step =
  | "type"
  | "trading-config"
  | "trading-limits"
  | "trading-review"
  | "notif-config"
  | "notif-review"
  | "live";

const DAY_SECONDS = 24 * 60 * 60;

const AGENT_TYPES = [
  {
    id: "trading",
    name: "Trading Agent",
    description: "Auto-execute trades when conditions hit. Requires wallet permissions.",
    iconPath: "M3 3v18h18M7 15l4-5 3 3 5-7",
    badge: "Active",
  },
  {
    id: "notification",
    name: "Notification Agent",
    description: "Watch and alert only — no transactions, no wallet permissions.",
    iconPath: "M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0",
    badge: "Free",
  },
];


function WizardProgress({ total, current }: { total: number; current: number }) {
  return (
    <div className="wizard-progress">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className="wizard-dot"
          style={{ background: i < current ? "var(--accent)" : "var(--border-mid)" }}
        />
      ))}
    </div>
  );
}

export function AgentCreate({ state, onNavigate }: { state: WalletState; onNavigate: (view: View) => void }) {
  const [step, setStep] = useState<Step>("type");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Trading form
  const [action, setAction] = useState<"buy" | "sell">("buy");
  const [triggerType, setTriggerType] = useState<"price_drop" | "price_rise">("price_drop");
  const [thresholdPercent, setThresholdPercent] = useState("10");
  const [amountValue, setAmountValue] = useState("1");
  const [maxSpendPerDay, setMaxSpendPerDay] = useState("3");
  const [expiryDays, setExpiryDays] = useState("30");
  const [executeOnce, setExecuteOnce] = useState(true);

  // Notification form
  const [watchSource, setWatchSource] = useState<NotificationStrategy["watch"]["source"]>("token_price");
  const [priceCondition, setPriceCondition] = useState<"above" | "below">("below");
  const [priceTarget, setPriceTarget] = useState("0.01");
  const [watchAddress, setWatchAddress] = useState("");
  const [gasCondition, setGasCondition] = useState<"above" | "below">("below");
  const [gasTarget, setGasTarget] = useState("5");
  const [balanceThreshold, setBalanceThreshold] = useState("100");
  const [notifExecuteOnce, setNotifExecuteOnce] = useState(true);
  const [cooldownMinutes, setCooldownMinutes] = useState("60");

  const expiryDate = new Date(Date.now() + Number(expiryDays) * 86400000).toLocaleDateString();

  async function confirmTradingAgent() {
    if (!state.sentinelAddress) return;
    setBusy(true);
    setError(null);
    try {
      const expiry = Math.floor(Date.now() / 1000) + Number(expiryDays) * DAY_SECONDS;
      const dailyLimitWei = parseEther(maxSpendPerDay);
      const registered = await callBackground<{ sessionKeyAddress: string; sessionKeyPrivateKey: string }>({
        type: "REGISTER_SESSION_KEY",
        dailyLimitWei: dailyLimitWei.toString(),
        expiry,
        allowedContracts: [BDEX_V2.router],
        allowedSelectors: [SWAP_SELECTORS[action]],
      });
      if (action === "sell") {
        const { demoToken } = getDeployedAddresses(bohrTestnet.id);
        if (demoToken) {
          await callBackground({ type: "SEND_TX", to: demoToken, value: "0", data: buildApproveCalldata(BDEX_V2.router), viaSentinel: true });
        }
      }
      const strategy: TradingStrategy = {
        type: "trading", executeOnce, action, tokenSymbol: "SDT",
        trigger: { type: triggerType, thresholdPercent: Number(thresholdPercent) },
        amount: { value: amountValue, maxSpendPerDay },
        expiry,
      };
      await agentApi.createAgent({
        sentinelAddress: state.sentinelAddress,
        agentType: "trading",
        sessionKeyAddress: registered.sessionKeyAddress,
        sessionKeyPrivateKey: registered.sessionKeyPrivateKey,
        strategy,
      });
      setStep("live");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function confirmNotificationAgent() {
    if (!state.sentinelAddress) return;
    setBusy(true);
    setError(null);
    try {
      const strategy: NotificationStrategy = {
        type: "notification",
        executeOnce: notifExecuteOnce,
        watch: {
          source: watchSource, tokenSymbol: "SDT", condition: priceCondition,
          priceTarget: Number(priceTarget), watchAddress: watchAddress || undefined,
          gasCondition, gasTarget: Number(gasTarget), balanceThreshold: Number(balanceThreshold),
          cooldownMinutes: notifExecuteOnce ? undefined : Number(cooldownMinutes),
        },
      };
      await agentApi.createAgent({ sentinelAddress: state.sentinelAddress, agentType: "notification", strategy });
      setStep("live");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  // ── Step: type ──────────────────────────────────────

  if (step === "type") {
    return (
      <div className="view">
        <div className="back-row">
          <button className="back-btn" onClick={() => onNavigate("agent-list")}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <span className="back-title">Choose agent type</span>
        </div>

        <div className="step-label" style={{ marginBottom: 16 }}>Step 1</div>

        {AGENT_TYPES.map((at) => (
          <div
            key={at.id}
            className={`option-card ${selectedType === at.id ? "option-card-selected" : ""}`}
            onClick={() => setSelectedType(at.id)}
          >
            <div className={`option-icon ${selectedType === at.id ? "option-icon-accent" : "option-icon-neutral"}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={selectedType === at.id ? "var(--accent)" : "var(--text-sub)"} strokeWidth="2">
                <path d={at.iconPath} />
              </svg>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="option-title">{at.name}</span>
                <span style={{ fontSize: 9.5, fontWeight: 700, color: "var(--accent-text)", background: "var(--accent-bg)", padding: "3px 8px", borderRadius: 20, textTransform: "uppercase" as const }}>
                  {at.badge}
                </span>
              </div>
              <div className="option-desc">{at.description}</div>
            </div>
          </div>
        ))}

        <button
          className="btn btn-primary"
          disabled={!selectedType}
          onClick={() => selectedType === "trading" ? setStep("trading-config") : setStep("notif-config")}
          style={{ marginTop: 6 }}
        >
          Next
        </button>
      </div>
    );
  }

  // ── Step: trading-config ────────────────────────────

  if (step === "trading-config") {
    return (
      <div className="view">
        <div className="back-row">
          <button className="back-btn" onClick={() => setStep("type")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3"><path d="M15 18l-6-6 6-6" /></svg></button>
          <span className="back-title">Configure strategy</span>
        </div>
        <WizardProgress total={5} current={2} />
        <div className="step-label">Step 2</div>

        <div className="field-group">
          <div className="field-label">Action</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className={`btn-toggle ${action === "buy" ? "btn-toggle-active" : "btn-toggle-inactive"}`} onClick={() => setAction("buy")}>Buy</button>
            <button className={`btn-toggle ${action === "sell" ? "btn-toggle-active" : "btn-toggle-inactive"}`} onClick={() => setAction("sell")}>Sell</button>
          </div>
        </div>

        <div className="field-group">
          <div className="field-label">Trigger</div>
          <select className="select" value={triggerType} onChange={(e) => setTriggerType(e.target.value as typeof triggerType)}>
            <option value="price_drop">Price drops by</option>
            <option value="price_rise">Price rises by</option>
          </select>
        </div>

        <div className="field-group">
          <div className="field-label">Threshold (%)</div>
          <div className="input-row">
            <input type="number" value={thresholdPercent} onChange={(e) => setThresholdPercent(e.target.value)} />
            <span className="input-row-suffix">%</span>
          </div>
          <div className="input-hint">
            Trigger when BOT {triggerType === "price_drop" ? "drops" : "rises"} {thresholdPercent}% from reference
          </div>
        </div>

        <div className="field-group">
          <div className="field-label">Amount to {action.toUpperCase()}</div>
          <div className="input-row">
            <input type="number" value={amountValue} onChange={(e) => setAmountValue(e.target.value)} />
            <span className="input-row-suffix">BOT</span>
          </div>
        </div>

        <div className="field-group">
          <div className="field-label">Repeat</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className={`btn-toggle ${executeOnce ? "btn-toggle-active" : "btn-toggle-inactive"}`} onClick={() => setExecuteOnce(true)}>Once</button>
            <button className={`btn-toggle ${!executeOnce ? "btn-toggle-active" : "btn-toggle-inactive"}`} onClick={() => setExecuteOnce(false)}>Repeat</button>
          </div>
        </div>

        <div className="btn-row" style={{ marginTop: 8 }}>
          <button className="btn btn-secondary" onClick={() => setStep("type")}>Back</button>
          <button className="btn btn-primary" onClick={() => setStep("trading-limits")}>Next</button>
        </div>
      </div>
    );
  }

  // ── Step: trading-limits ────────────────────────────

  if (step === "trading-limits") {
    return (
      <div className="view">
        <div className="back-row">
          <button className="back-btn" onClick={() => setStep("trading-config")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3"><path d="M15 18l-6-6 6-6" /></svg></button>
          <span className="back-title">Safety limits</span>
        </div>
        <WizardProgress total={5} current={3} />
        <div className="step-label">Step 3</div>

        <div className="field-group">
          <div className="field-label">Daily Spending Cap (BOT)</div>
          <div className="input-row">
            <input type="number" value={maxSpendPerDay} onChange={(e) => setMaxSpendPerDay(e.target.value)} />
            <span className="input-row-suffix">BOT</span>
          </div>
          <p className="hint" style={{ marginTop: 4 }}>Agent cannot spend more than this per day, even if triggered multiple times.</p>
        </div>

        <div className="field-group">
          <div className="field-label">Agent Expires In</div>
          <div className="input-row">
            <input type="number" value={expiryDays} onChange={(e) => setExpiryDays(e.target.value)} />
            <span className="input-row-suffix">days</span>
          </div>
          <p className="hint" style={{ marginTop: 4 }}>After this, the agent stops automatically. You can revoke it anytime.</p>
        </div>

        <div className="btn-row" style={{ marginTop: 8 }}>
          <button className="btn btn-secondary" onClick={() => setStep("trading-config")}>Back</button>
          <button className="btn btn-primary" onClick={() => setStep("trading-review")}>Next</button>
        </div>
      </div>
    );
  }

  // ── Step: trading-review ────────────────────────────

  if (step === "trading-review") {
    return (
      <div className="view">
        <div className="back-row">
          <button className="back-btn" onClick={() => setStep("trading-limits")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3"><path d="M15 18l-6-6 6-6" /></svg></button>
          <span className="back-title">Review and confirm</span>
        </div>
        <WizardProgress total={5} current={4} />
        <div className="step-label">Step 4</div>

        <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase" as const, letterSpacing: "0.04em", marginBottom: 8 }}>Strategy</div>
        <p style={{ fontSize: 13, color: "var(--text-sub)", lineHeight: 1.6, marginBottom: 18 }}>
          {action === "buy" ? "Buy" : "Sell"} {amountValue} BOT when price{" "}
          {triggerType === "price_drop" ? "drops" : "rises"} {thresholdPercent}%.{" "}
          {executeOnce ? "Execute once." : "Repeats on each trigger."}
        </p>

        <PermissionSummary
          can={[
            "Call swap() on BOT Chain DEX router",
            `Spend up to ${maxSpendPerDay} BOT/day`,
            `Active for ${expiryDays} days (until ${expiryDate})`,
          ]}
          cannot={[
            "Transfer tokens to other wallets",
            "Approve token spending by third parties",
            "Interact with any other contract",
            "Exceed daily spending cap",
          ]}
        />

        {error && <div className="error-box">{error}</div>}

        <button className="btn btn-primary" disabled={busy} onClick={confirmTradingAgent} style={{ marginBottom: 8 }}>
          {busy ? "Signing..." : "Confirm & Sign"}
        </button>
        <p className="hint" style={{ textAlign: "center", marginBottom: 16 }}>
          Signs one transaction to register the agent's session key on-chain.
        </p>

        <div className="under-hood">
          <div className="under-hood-title">Under the hood</div>
          1. Extension generates a new session keypair<br />
          2. Derives permissions from your strategy config<br />
          3. EOA signs registerSessionKey() transaction<br />
          4. Transaction submitted to BOT Chain<br />
          5. Session key + strategy sent to backend watcher
        </div>
      </div>
    );
  }

  // ── Step: notif-config ──────────────────────────────

  if (step === "notif-config") {
    return (
      <div className="view">
        <div className="back-row">
          <button className="back-btn" onClick={() => setStep("type")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3"><path d="M15 18l-6-6 6-6" /></svg></button>
          <span className="back-title">Configure watch condition</span>
        </div>
        <WizardProgress total={3} current={2} />
        <div className="step-label">Step 2</div>

        <div className="field-group">
          <div className="field-label">What to Watch</div>
          <select className="select" value={watchSource} onChange={(e) => setWatchSource(e.target.value as typeof watchSource)}>
            <option value="token_price">Token price</option>
            <option value="wallet_activity">Wallet activity</option>
            <option value="gas_price">Gas price</option>
            <option value="balance">Wallet balance</option>
          </select>
        </div>

        {watchSource === "token_price" && (
          <>
            <div className="field-group">
              <div className="field-label">Condition</div>
              <select className="select" value={priceCondition} onChange={(e) => setPriceCondition(e.target.value as "above" | "below")}>
                <option value="below">Drops below</option>
                <option value="above">Rises above</option>
              </select>
            </div>
            <div className="field-group">
              <div className="field-label">Price Target (USD)</div>
              <div className="input-row">
                <input type="number" value={priceTarget} onChange={(e) => setPriceTarget(e.target.value)} />
                <span className="input-row-suffix">USD</span>
              </div>
            </div>
          </>
        )}

        {watchSource === "wallet_activity" && (
          <div className="field-group">
            <div className="field-label">Wallet Address to Watch</div>
            <input className="input" placeholder="0x..." value={watchAddress} onChange={(e) => setWatchAddress(e.target.value)} />
            <p className="hint" style={{ marginTop: 4 }}>Any transaction to or from this address triggers an alert.</p>
          </div>
        )}

        {watchSource === "gas_price" && (
          <>
            <div className="field-group">
              <div className="field-label">Alert When Gas</div>
              <select className="select" value={gasCondition} onChange={(e) => setGasCondition(e.target.value as "above" | "below")}>
                <option value="below">Drops below</option>
                <option value="above">Rises above</option>
              </select>
            </div>
            <div className="field-group">
              <div className="field-label">Threshold</div>
              <div className="input-row">
                <input type="number" value={gasTarget} onChange={(e) => setGasTarget(e.target.value)} />
                <span className="input-row-suffix">gwei</span>
              </div>
            </div>
          </>
        )}

        {watchSource === "balance" && (
          <div className="field-group">
            <div className="field-label">Alert When Balance Drops Below</div>
            <div className="input-row">
              <input type="number" value={balanceThreshold} onChange={(e) => setBalanceThreshold(e.target.value)} />
              <span className="input-row-suffix">BOT</span>
            </div>
          </div>
        )}

        <div className="field-group">
          <div className="field-label">Repeat</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className={`btn-toggle ${notifExecuteOnce ? "btn-toggle-active" : "btn-toggle-inactive"}`} onClick={() => setNotifExecuteOnce(true)}>Once</button>
            <button className={`btn-toggle ${!notifExecuteOnce ? "btn-toggle-active" : "btn-toggle-inactive"}`} onClick={() => setNotifExecuteOnce(false)}>Repeat</button>
          </div>
        </div>

        {!notifExecuteOnce && (
          <div className="field-group">
            <div className="field-label">Cooldown (minutes)</div>
            <div className="input-row">
              <input type="number" value={cooldownMinutes} onChange={(e) => setCooldownMinutes(e.target.value)} />
              <span className="input-row-suffix">min</span>
            </div>
          </div>
        )}

        <div className="btn-row" style={{ marginTop: 6 }}>
          <button className="btn btn-secondary" onClick={() => setStep("type")}>Back</button>
          <button className="btn btn-primary" onClick={() => setStep("notif-review")}>Next</button>
        </div>
      </div>
    );
  }

  // ── Step: notif-review ──────────────────────────────

  if (step === "notif-review") {
    return (
      <div className="view">
        <div className="back-row">
          <button className="back-btn" onClick={() => setStep("notif-config")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3"><path d="M15 18l-6-6 6-6" /></svg></button>
          <span className="back-title">Review and activate</span>
        </div>
        <WizardProgress total={3} current={3} />
        <div className="step-label">Step 3</div>

        <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-dim)", textTransform: "uppercase" as const, letterSpacing: "0.04em", marginBottom: 8 }}>Watch condition</div>
        <p style={{ fontSize: 13, color: "var(--text-sub)", lineHeight: 1.6, marginBottom: 18 }}>
          Watch {watchSource.replace("_", " ")} — {notifExecuteOnce ? "alert once." : `repeat with ${cooldownMinutes}m cooldown.`}
        </p>

        <PermissionSummary
          can={["Send Telegram notifications only"]}
          cannot={["Execute any transactions", "Move any funds", "Access wallet permissions"]}
        />

        {error && <div className="error-box">{error}</div>}

        <p className="hint" style={{ textAlign: "center", marginBottom: 14 }}>No signature required.</p>

        <button className="btn btn-primary" disabled={busy} onClick={confirmNotificationAgent} style={{ marginBottom: 16 }}>
          {busy ? "Activating..." : "Activate Agent"}
        </button>

        <div className="under-hood">
          <div className="under-hood-title">Under the hood</div>
          1. Agent config sent to backend watcher<br />
          2. Watcher starts polling the data source<br />
          3. No on-chain transaction needed
        </div>
      </div>
    );
  }

  // ── Step: live ──────────────────────────────────────

  return (
    <div className="view">
      <div style={{ fontSize: 17, fontWeight: 800, color: "var(--text-heading)", marginBottom: 16 }}>Agent active</div>
      <div className="agent-card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--accent)", animation: "sentinel-pulse 2s ease-in-out infinite", display: "inline-block" }} />
          <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--accent-text)" }}>WATCHING</span>
        </div>
        <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
          {selectedType === "trading"
            ? `${action === "buy" ? "Buy" : "Sell"} ${amountValue} BOT when price ${triggerType === "price_drop" ? "drops" : "rises"} ${thresholdPercent}%`
            : `Watch ${watchSource.replace("_", " ")}`
          }
        </p>
      </div>

      <button className="btn btn-primary" style={{ marginBottom: 10 }} onClick={() => onNavigate("agent-list")}>
        View Agents
      </button>
      <button
        className="btn btn-secondary"
        onClick={() => {
          setStep("type");
          setSelectedType(null);
          setError(null);
        }}
      >
        + Create another agent
      </button>
    </div>
  );
}
