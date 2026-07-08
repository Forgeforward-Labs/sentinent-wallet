import { db } from "./client.js";
import type { UserRow } from "./types.js";

export function upsertUser(params: { walletAddress: string; sentinelAddress: string }): UserRow {
  const now = Date.now();
  db.prepare(
    `INSERT INTO users (wallet_address, sentinel_address, created_at, updated_at)
     VALUES (@walletAddress, @sentinelAddress, @now, @now)
     ON CONFLICT(wallet_address) DO UPDATE SET
       sentinel_address = excluded.sentinel_address,
       updated_at = @now`
  ).run({ ...params, now });
  return getUser(params.walletAddress)!;
}

export function getUser(walletAddress: string): UserRow | undefined {
  return db.prepare(`SELECT * FROM users WHERE wallet_address = ?`).get(walletAddress) as
    | UserRow
    | undefined;
}

export function setTelegramChatId(walletAddress: string, chatId: string): void {
  db.prepare(
    `UPDATE users SET telegram_chat_id = ?, updated_at = ? WHERE wallet_address = ?`
  ).run(chatId, Date.now(), walletAddress);
}

export function getUserByChatId(chatId: string): UserRow | undefined {
  return db.prepare(`SELECT * FROM users WHERE telegram_chat_id = ?`).get(chatId) as
    | UserRow
    | undefined;
}
