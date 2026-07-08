import styles from "./page.module.css";

function ShieldIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2L4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z"
        fill="oklch(15% 0.012 250)"
      />
    </svg>
  );
}

const howSteps = [
  {
    accent: false,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="oklch(88% 0.006 250)" strokeWidth="2">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.5-7 8-7s8 3 8 7" />
      </svg>
    ),
    title: "Path A — Manual",
    desc: "You connect to any dApp like normal. Every transaction still routes through your smart wallet — you sign with your owner key, with full permissions, every time.",
    steps: [
      "dApp requests a transaction",
      "You review and sign with your EOA",
      "Wallet contract executes on-chain",
    ],
  },
  {
    accent: true,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="oklch(85% 0.14 155)" strokeWidth="2">
        <path d="M12 2L4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z" />
      </svg>
    ),
    title: "Path B — Autonomous",
    desc: "An agent holds a session key scoped to one contract, one function, and a daily spending cap. It watches the market and acts — it can never do anything outside those bounds.",
    steps: [
      "Watcher detects your trigger condition",
      "Session key signs, contract checks every rule",
      "Trade executes, you get a Telegram alert",
    ],
  },
];

const securityCards = [
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="oklch(85% 0.006 250)" strokeWidth="2">
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8 12h8" />
      </svg>
    ),
    title: "Contract allowlist",
    desc: "An agent can only call the specific contracts you approved — nothing else.",
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="oklch(85% 0.006 250)" strokeWidth="2">
        <path d="M9 3h6l1 4h4l-1 5-4 9H9L5 12 4 7h4z" />
      </svg>
    ),
    title: "Function selectors",
    desc: "Even on an allowed contract, only whitelisted functions can be called — never transfer() or approve().",
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="oklch(85% 0.006 250)" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 3" />
      </svg>
    ),
    title: "Daily spending caps",
    desc: "Every session key has a hard 24-hour limit enforced on-chain — it resets, it never rolls over.",
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="oklch(85% 0.006 250)" strokeWidth="2">
        <path d="M12 2L4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
    title: "Instant revocation",
    desc: "One signature invalidates a session key on-chain. Any pending action from it reverts.",
  },
];

const demoFeatures = [
  "Define once, in a simple form — no code",
  "Revoke instantly — the key stops working on-chain",
  "Get a Telegram alert the moment it trades",
];

function CheckIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="oklch(85% 0.14 155)" strokeWidth="3">
      <path d="M5 12l5 5L19 7" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <div className={styles.brand}>
          <div className={styles.brandIcon}>
            <ShieldIcon />
          </div>
          <span className={styles.brandName}>Sentinel</span>
        </div>
        <div className={styles.navRight}>
          <div className={styles.navLinks}>
            <button className={styles.navLink}>How it works</button>
            <button className={styles.navLink}>Security</button>
            <button className={styles.navLink}>Agents</button>
          </div>
          <a href="#install" className={styles.btnPrimary}>
            Get the extension
          </a>
        </div>
      </nav>

      <section className={styles.hero}>
        <div className={styles.heroBadge}>
          <div className={styles.pulseDot} />
          <span className={`${styles.heroBadgeText} ${styles.mono}`}>
            Live on BOT Chain testnet
          </span>
        </div>

        <h1 className={styles.heroTitle}>
          One wallet. Your keys.
          <br />
          Agents that can&apos;t overstep.
        </h1>
        <p className={styles.heroSubtitle}>
          Sentinel is a smart contract wallet that lets AI agents trade on
          your behalf — bound by cryptographic permissions they can never
          exceed, not promises they might break.
        </p>

        <div className={styles.heroCtas}>
          <a href="#install" className={styles.ctaPrimaryLg}>
            Get the extension — Free
          </a>
          <button className={styles.ctaSecondaryLg}>Read the docs</button>
        </div>

        <div className={styles.heroShot}>
          <img
            src="/dashboard.png"
            alt="Sentinel Wallet dashboard showing balance, quick actions, and active trading and notification agents"
            className={styles.heroShotImg}
          />
        </div>
      </section>

      <section className={styles.statsStrip}>
        <div className={styles.statsGrid}>
          <div>
            <div className={`${styles.statNumber} ${styles.mono}`}>1</div>
            <div className={styles.statLabel}>
              Smart contract wallet, two signing paths
            </div>
          </div>
          <div>
            <div className={`${styles.statNumber} ${styles.mono}`}>0</div>
            <div className={styles.statLabel}>
              Times an agent can exceed its permissions
            </div>
          </div>
          <div>
            <div className={`${styles.statNumber} ${styles.mono}`}>24/7</div>
            <div className={styles.statLabel}>
              Agents watch markets while you&apos;re offline
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionEyebrow}>How it works</div>
          <h2 className={styles.sectionTitle}>One contract. Two ways in.</h2>
        </div>

        <div className={styles.howGrid}>
          {howSteps.map((path) => (
            <div
              key={path.title}
              className={path.accent ? styles.howCardAccent : styles.howCard}
            >
              <div className={styles.howCardHeader}>
                <div
                  className={
                    path.accent ? styles.howIconBoxAccent : styles.howIconBox
                  }
                >
                  {path.icon}
                </div>
                <div className={styles.howCardTitle}>{path.title}</div>
              </div>
              <p
                className={
                  path.accent ? styles.howCardDescAccent : styles.howCardDesc
                }
              >
                {path.desc}
              </p>
              <div className={styles.howSteps}>
                {path.steps.map((step, i) => (
                  <div
                    key={step}
                    className={path.accent ? styles.howStepAccent : styles.howStep}
                  >
                    <div
                      className={
                        path.accent ? styles.howStepNumAccent : styles.howStepNum
                      }
                    >
                      <span className={styles.mono}>{i + 1}</span>
                    </div>
                    <span
                      className={
                        path.accent ? styles.howStepTextAccent : styles.howStepText
                      }
                    >
                      {step}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.demoSection}>
        <div className={styles.demoGrid}>
          <div>
            <div className={styles.demoEyebrow}>Trading agent</div>
            <h2 className={styles.demoTitle}>
              &ldquo;Buy the dip&rdquo; — while you sleep.
            </h2>
            <p className={styles.demoDesc}>
              Set a strategy in plain terms: buy BOT if the price drops 10%.
              Sentinel converts it into an on-chain permission — one
              contract, one function, one daily cap — and an agent watches
              the market for you.
            </p>
            <div className={styles.demoFeatureList}>
              {demoFeatures.map((feature) => (
                <div key={feature} className={styles.demoFeature}>
                  <div className={styles.demoFeatureCheck}>
                    <CheckIcon />
                  </div>
                  <span className={styles.demoFeatureText}>{feature}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.demoCard}>
            <div className={styles.demoCardHeader}>
              <span className={styles.demoCardName}>Trading Agent</span>
              <div className={styles.demoStatusPill}>
                <div className={styles.pulseDot} />
                <span className={`${styles.demoStatusText} ${styles.mono}`}>
                  WATCHING
                </span>
              </div>
            </div>
            <div className={styles.demoStrategy}>
              Buy 500 BOT if price drops 10% from $1.66
            </div>
            <div className={styles.demoRows}>
              <div className={styles.demoRow}>
                <span className={styles.demoRowLabel}>Allowed contract</span>
                <span className={`${styles.demoRowValue} ${styles.mono}`}>
                  Router only
                </span>
              </div>
              <div className={styles.demoRow}>
                <span className={styles.demoRowLabel}>Daily limit</span>
                <span className={`${styles.demoRowValue} ${styles.mono}`}>
                  600 BOT
                </span>
              </div>
              <div className={styles.demoRow}>
                <span className={styles.demoRowLabel}>Expires</span>
                <span className={`${styles.demoRowValue} ${styles.mono}`}>
                  30 days
                </span>
              </div>
            </div>
            <div className={styles.demoAlert}>
              <span className={styles.demoAlertEmoji}>📩</span>
              <span className={styles.demoAlertText}>
                &ldquo;Bought 500 BOT — price fell 10%, matched your strategy,
                stayed within your daily limit.&rdquo;
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionEyebrow}>Security model</div>
          <h2 className={styles.sectionTitle}>
            Permissions enforced by the contract, not a promise.
          </h2>
        </div>

        <div className={styles.securityGrid}>
          {securityCards.map((card) => (
            <div key={card.title} className={styles.securityCard}>
              <div className={styles.securityIconBox}>{card.icon}</div>
              <div className={styles.securityCardTitle}>{card.title}</div>
              <p className={styles.securityCardDesc}>{card.desc}</p>
            </div>
          ))}
        </div>

        <div className={styles.securityNotice}>
          <div className={styles.securityNoticeLeft}>
            <div className={styles.securityNoticeIconBox}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="oklch(75% 0.15 25)" strokeWidth="2">
                <path d="M12 9v4M12 17h.01M10.3 3.9L2.5 17.3a1.5 1.5 0 001.3 2.2h16.4a1.5 1.5 0 001.3-2.2L13.7 3.9a1.5 1.5 0 00-2.6 0z" />
              </svg>
            </div>
            <div className={styles.securityNoticeText}>
              Your owner key never leaves the extension. It&apos;s the only
              key that can register or revoke agents, or pause the wallet
              entirely.
            </div>
          </div>
          <button className={styles.securityNoticeLink}>
            Read the security model →
          </button>
        </div>
      </section>

      <section id="install" className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionEyebrow}>Get started</div>
          <h2 className={styles.sectionTitle}>
            Install Sentinel — manually, for now.
          </h2>
          <p className={styles.demoDesc} style={{ margin: "16px auto 0", maxWidth: 520 }}>
            Sentinel isn&apos;t on the Chrome Web Store yet, so install the
            build directly. It takes about a minute.
          </p>
        </div>

        <div className={styles.installCard}>
          <div className={styles.installSteps}>
            <div className={styles.installStep}>
              <div className={`${styles.installStepNum} ${styles.mono}`}>1</div>
              <span className={styles.installStepText}>
                Download the extension build below (<code>.zip</code>)
              </span>
            </div>
            <div className={styles.installStep}>
              <div className={`${styles.installStepNum} ${styles.mono}`}>2</div>
              <span className={styles.installStepText}>
                Unzip it anywhere on your computer
              </span>
            </div>
            <div className={styles.installStep}>
              <div className={`${styles.installStepNum} ${styles.mono}`}>3</div>
              <span className={styles.installStepText}>
                Open <code>chrome://extensions</code> and turn on{" "}
                <strong>Developer mode</strong> (top right)
              </span>
            </div>
            <div className={styles.installStep}>
              <div className={`${styles.installStepNum} ${styles.mono}`}>4</div>
              <span className={styles.installStepText}>
                Click <strong>Load unpacked</strong> and select the unzipped{" "}
                <code>sentinel-wallet-extension</code> folder
              </span>
            </div>
          </div>

          <div className={styles.installActions}>
            <a
              href="/sentinel-extension.zip"
              download
              className={styles.ctaPrimaryLg}
            >
              Download extension (.zip)
            </a>
            <span className={styles.installNote}>
              Free · No Chrome Web Store review yet · v0.0.1
            </span>
          </div>
        </div>
      </section>

      <section className={styles.finalCta}>
        <div className={styles.finalCtaInner}>
          <h2 className={styles.finalCtaTitle}>
            Your keys. Your rules. Your agents.
          </h2>
          <p className={styles.finalCtaDesc}>
            Install Sentinel and deploy your smart wallet in under two
            minutes.
          </p>
          <a href="#install" className={styles.ctaPrimaryXl}>
            Get the extension — Free
          </a>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerBrand}>
          <div className={styles.footerIcon}>
            <ShieldIcon size={11} />
          </div>
          <span className={styles.footerBrandText}>Sentinel Wallet</span>
        </div>
        <span className={styles.footerNote}>
          Built for BOT Chain · Session keys, not custody.
        </span>
      </footer>
    </div>
  );
}
