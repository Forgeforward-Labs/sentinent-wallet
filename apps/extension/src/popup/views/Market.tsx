const MARKET_TEMPLATES = [
  {
    name: "DCA Bot",
    author: "Sentinel Labs",
    description: "Dollar-cost average into BOT every day at a fixed amount. Simple, set-and-forget accumulation strategy.",
    rating: "4.9",
    ratingCount: "2.1k",
    installs: "8,432",
    category: "Trading",
    badge: "Popular",
    badgeColor: "oklch(80% 0.14 155)",
    badgeBg: "oklch(24% 0.03 155)",
    iconColor: "oklch(80% 0.14 240)",
    iconBg: "oklch(24% 0.03 240)",
    iconPath: "M3 3v18h18M7 15l4-5 3 3 5-7",
  },
  {
    name: "Stop Loss",
    author: "Sentinel Labs",
    description: "Automatically sell your position if price drops below a configurable threshold. Protect your downside.",
    rating: "4.7",
    ratingCount: "892",
    installs: "3,201",
    category: "Risk",
    badge: "New",
    badgeColor: "oklch(80% 0.13 80)",
    badgeBg: "oklch(24% 0.02 80)",
    iconColor: "oklch(72% 0.15 25)",
    iconBg: "oklch(26% 0.05 25)",
    iconPath: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  },
  {
    name: "Price Alert",
    author: "Community",
    description: "Get a Telegram notification when a token hits your target price. No transactions — notification only.",
    rating: "4.8",
    ratingCount: "1.4k",
    installs: "12,100",
    category: "Alerts",
    badge: "Free",
    badgeColor: "oklch(65% 0.012 250)",
    badgeBg: "oklch(28% 0.016 250)",
    iconColor: "oklch(88% 0.006 250)",
    iconBg: "oklch(30% 0.016 250)",
    iconPath: "M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0",
  },
];

export function Market() {
  return (
    <div className="view">
      <div style={{ marginBottom: 4 }}>
        <span className="section-title">Agent Marketplace</span>
      </div>
      <p style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 16 }}>
        Install a pre-built strategy in one signature
      </p>

      {MARKET_TEMPLATES.map((tpl) => (
        <div key={tpl.name} className="agent-card">
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: tpl.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={tpl.iconColor} strokeWidth="2">
                  <path d={tpl.iconPath} />
                </svg>
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-hi)" }}>{tpl.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-dim)" }}>by {tpl.author}</div>
              </div>
            </div>
            <span style={{ fontSize: 9.5, fontWeight: 700, color: tpl.badgeColor, background: tpl.badgeBg, padding: "3px 8px", borderRadius: 20, textTransform: "uppercase" as const, letterSpacing: "0.03em", flexShrink: 0 }}>
              {tpl.badge}
            </span>
          </div>

          <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.5, marginBottom: 12 }}>{tpl.description}</p>

          <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 12 }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="oklch(78% 0.15 85)">
              <path d="M12 2l2.9 6.4 7 0.7-5.3 4.7 1.6 6.9L12 17l-6.2 3.7 1.6-6.9L2 9.1l7-0.7z" />
            </svg>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-hi)" }}>{tpl.rating}</span>
            <span style={{ fontSize: 11, color: "var(--text-faint)" }}>({tpl.ratingCount})</span>
          </div>

          <div style={{ display: "flex", gap: 14, marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 9.5, color: "var(--text-faint)", textTransform: "uppercase" as const, letterSpacing: "0.03em" }}>Installs</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-sub)", fontFamily: "var(--font-mono)" }}>{tpl.installs}</div>
            </div>
            <div>
              <div style={{ fontSize: 9.5, color: "var(--text-faint)", textTransform: "uppercase" as const, letterSpacing: "0.03em" }}>Category</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-sub)" }}>{tpl.category}</div>
            </div>
          </div>

          <button className="btn btn-secondary" style={{ borderRadius: 9, padding: "10px", fontSize: 12.5 }}>
            Coming soon
          </button>
        </div>
      ))}

      <p style={{ textAlign: "center", fontSize: 11, color: "var(--text-faint)", padding: "8px 0 4px" }}>
        Marketplace templates coming post-hackathon
      </p>
    </div>
  );
}
