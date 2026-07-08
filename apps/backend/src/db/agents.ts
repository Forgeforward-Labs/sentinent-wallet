import { randomUUID } from "crypto";
import { db } from "./client.js";
import type { AgentRow, AgentStatus, AgentStrategy } from "./types.js";

export function createAgent(params: {
  walletAddress: string;
  agentType: "trading" | "notification";
  sessionKeyAddress?: string;
  sessionKeySecretEncrypted?: string;
  strategy: AgentStrategy;
  referencePrice?: number;
}): AgentRow {
  const id = randomUUID();
  const now = Date.now();
  db.prepare(
    `INSERT INTO agents (
       id, wallet_address, agent_type, session_key_address, session_key_secret,
       strategy, status, reference_price, created_at, updated_at
     ) VALUES (@id, @walletAddress, @agentType, @sessionKeyAddress, @sessionKeySecretEncrypted,
       @strategy, 'watching', @referencePrice, @now, @now)`
  ).run({
    id,
    walletAddress: params.walletAddress,
    agentType: params.agentType,
    sessionKeyAddress: params.sessionKeyAddress ?? null,
    sessionKeySecretEncrypted: params.sessionKeySecretEncrypted ?? null,
    strategy: JSON.stringify(params.strategy),
    referencePrice: params.referencePrice ?? null,
    now,
  });
  return getAgent(id)!;
}

export function getAgent(id: string): AgentRow | undefined {
  return db.prepare(`SELECT * FROM agents WHERE id = ?`).get(id) as AgentRow | undefined;
}

export function listAgentsForWallet(walletAddress: string): AgentRow[] {
  return db
    .prepare(`SELECT * FROM agents WHERE wallet_address = ? ORDER BY created_at DESC`)
    .all(walletAddress) as AgentRow[];
}

export function listActiveAgents(): AgentRow[] {
  return db
    .prepare(`SELECT * FROM agents WHERE status IN ('watching', 'paused')`)
    .all() as AgentRow[];
}

export function countActiveAgents(walletAddress: string): number {
  const row = db
    .prepare(
      `SELECT COUNT(*) as count FROM agents WHERE wallet_address = ? AND status = 'watching'`
    )
    .get(walletAddress) as { count: number };
  return row.count;
}

export function setAgentStatus(id: string, status: AgentStatus): void {
  db.prepare(`UPDATE agents SET status = ?, updated_at = ? WHERE id = ?`).run(
    status,
    Date.now(),
    id
  );
}

export function markTriggered(id: string): void {
  db.prepare(
    `UPDATE agents SET last_triggered = ?, execution_count = execution_count + 1, updated_at = ? WHERE id = ?`
  ).run(Date.now(), Date.now(), id);
}

export function deleteAgent(id: string): void {
  db.prepare(`DELETE FROM notifications WHERE agent_id = ?`).run(id);
  db.prepare(`DELETE FROM executions WHERE agent_id = ?`).run(id);
  db.prepare(`DELETE FROM agents WHERE id = ?`).run(id);
}

export function parseStrategy(agent: AgentRow): AgentStrategy {
  return JSON.parse(agent.strategy) as AgentStrategy;
}
