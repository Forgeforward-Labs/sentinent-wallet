const STATUS_CLASS: Record<string, string> = {
  watching:  "status-watching",
  paused:    "status-paused",
  executed:  "status-executed",
  completed: "status-completed",
  error:     "status-error",
  revoked:   "status-revoked",
};

const DOT_CLASS: Record<string, string> = {
  watching:  "status-dot-watching",
  paused:    "status-dot-paused",
  executed:  "status-dot-executed",
  completed: "status-dot-completed",
  error:     "status-dot-error",
  revoked:   "status-dot-revoked",
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_CLASS[status] ?? "status-revoked";
  const dotCls = DOT_CLASS[status] ?? "status-dot-revoked";
  return (
    <div className={`status-badge ${cls}`}>
      <span className={`status-dot ${dotCls}`} />
      <span className="status-label">{status.toUpperCase()}</span>
    </div>
  );
}
