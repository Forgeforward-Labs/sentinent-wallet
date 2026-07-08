export function BalanceDisplay({ label, bot, address }: { label: string; bot: string; address: string | null }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0" }}>
      <div>
        <div style={{ fontSize: 11, color: "var(--text-dim)" }}>{label}</div>
        {address && (
          <div style={{ fontSize: 10.5, color: "var(--text-faint)", fontFamily: "var(--font-mono)" }}>
            {address.slice(0, 6)}...{address.slice(-4)}
          </div>
        )}
      </div>
      <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-sub)", fontFamily: "var(--font-mono)" }}>
        {Number(bot).toFixed(4)} BOT
      </div>
    </div>
  );
}
