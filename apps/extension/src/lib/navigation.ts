export type View =
  | "loading"
  | "welcome"
  | "create-wallet"
  | "import-wallet"
  | "telegram-setup"
  | "unlock"
  | "dashboard"
  | "send"
  | "receive"
  | "agent-create"
  | "agent-list"
  | { name: "agent-detail"; agentId: string }
  | "market"
  | "activity"
  | "tx-approval"
  | "connect-approval"
  | "settings";

export function viewName(view: View): string {
  return typeof view === "string" ? view : view.name;
}
