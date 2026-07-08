import Database from "better-sqlite3";
import { env } from "../lib/env.js";

export const db = new Database(env.DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
