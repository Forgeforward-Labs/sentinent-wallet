import { randomUUID } from "crypto";
import { db } from "./client.js";
import type { ExecutionRow } from "./types.js";

export function recordExecution(params: {
  agentId: string;
  txHash: string;
  action: "buy" | "sell";
  amount: string;
  price: number;
  gasUsed?: string;
  status: "success" | "failed" | "reverted";
  error?: string;
}): ExecutionRow {
  const id = randomUUID();
  const now = Date.now();
  db.prepare(
    `INSERT INTO executions (id, agent_id, tx_hash, action, amount, price, gas_used, status, error, created_at)
     VALUES (@id, @agentId, @txHash, @action, @amount, @price, @gasUsed, @status, @error, @now)`
  ).run({ id, ...params, gasUsed: params.gasUsed ?? null, error: params.error ?? null, now });
  return db.prepare(`SELECT * FROM executions WHERE id = ?`).get(id) as ExecutionRow;
}

export function listExecutionsForAgent(agentId: string): ExecutionRow[] {
  return db
    .prepare(`SELECT * FROM executions WHERE agent_id = ? ORDER BY created_at DESC`)
    .all(agentId) as ExecutionRow[];
}
