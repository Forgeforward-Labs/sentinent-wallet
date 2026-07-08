import { db } from "./client.js";

export function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      wallet_address         TEXT PRIMARY KEY,
      sentinel_address       TEXT NOT NULL,
      telegram_chat_id       TEXT,
      notifications_enabled  INTEGER DEFAULT 1,
      created_at             INTEGER NOT NULL,
      updated_at              INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agents (
      id                   TEXT PRIMARY KEY,
      wallet_address       TEXT NOT NULL REFERENCES users(wallet_address),
      agent_type           TEXT NOT NULL, -- 'trading' | 'notification'
      session_key_address  TEXT,          -- NULL for notification agents
      session_key_secret   TEXT,          -- encrypted, NULL for notification agents
      strategy             TEXT NOT NULL, -- JSON string
      status               TEXT NOT NULL DEFAULT 'watching',
      reference_price      REAL,
      created_at           INTEGER NOT NULL,
      updated_at           INTEGER NOT NULL,
      last_triggered       INTEGER,
      execution_count      INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS executions (
      id          TEXT PRIMARY KEY,
      agent_id    TEXT NOT NULL REFERENCES agents(id),
      tx_hash     TEXT NOT NULL,
      action      TEXT NOT NULL, -- 'buy' | 'sell'
      amount      TEXT NOT NULL,
      price       REAL NOT NULL,
      gas_used    TEXT,
      status      TEXT NOT NULL, -- 'success' | 'failed' | 'reverted'
      error       TEXT,
      created_at  INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id            TEXT PRIMARY KEY,
      agent_id      TEXT NOT NULL REFERENCES agents(id),
      chat_id       TEXT NOT NULL,
      message_type  TEXT NOT NULL,
      message       TEXT NOT NULL,
      sent_at       INTEGER NOT NULL,
      delivered     INTEGER DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_agents_wallet ON agents(wallet_address);
    CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);
    CREATE INDEX IF NOT EXISTS idx_executions_agent ON executions(agent_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_agent ON notifications(agent_id);
  `);
}
