import { randomUUID } from "crypto";
import { db } from "./client.js";
import type { NotificationMessageType, NotificationRow } from "./types.js";

export function recordNotification(params: {
  agentId: string;
  chatId: string;
  messageType: NotificationMessageType;
  message: string;
  delivered: boolean;
}): NotificationRow {
  const id = randomUUID();
  const now = Date.now();
  db.prepare(
    `INSERT INTO notifications (id, agent_id, chat_id, message_type, message, sent_at, delivered)
     VALUES (@id, @agentId, @chatId, @messageType, @message, @now, @delivered)`
  ).run({ id, ...params, now, delivered: params.delivered ? 1 : 0 });
  return db.prepare(`SELECT * FROM notifications WHERE id = ?`).get(id) as NotificationRow;
}
