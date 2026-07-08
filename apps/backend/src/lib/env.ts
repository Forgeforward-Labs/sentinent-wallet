import "dotenv/config";

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  BOHR_RPC_URL: process.env.BOHR_RPC_URL ?? "https://rpc.bohr.life",
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN ?? "",
  SESSION_KEY_ENCRYPTION_KEY: process.env.SESSION_KEY_ENCRYPTION_KEY ?? "",
  PORT: Number(process.env.PORT ?? 4000),
  DB_PATH: process.env.DB_PATH ?? "./sentinel.db",
};

export function requireTelegramToken(): string {
  return required("TELEGRAM_BOT_TOKEN", env.TELEGRAM_BOT_TOKEN || undefined);
}

export function requireEncryptionKey(): Buffer {
  const key = required("SESSION_KEY_ENCRYPTION_KEY", env.SESSION_KEY_ENCRYPTION_KEY || undefined);
  const buf = Buffer.from(key, "hex");
  if (buf.length !== 32) {
    throw new Error("SESSION_KEY_ENCRYPTION_KEY must be a 32-byte hex string (64 hex chars)");
  }
  return buf;
}
