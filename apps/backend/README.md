# Sentinel Wallet — Backend

Agent watcher service, REST API, and Telegram notification bot. Watches on-chain conditions every 10 seconds and executes agent trades autonomously using session keys registered by the user.

## Stack

- Node.js 22, TypeScript, Fastify
- `better-sqlite3` — synchronous SQLite, zero external DB dependency
- viem — chain reads and transaction submission
- grammY — Telegram bot
- AES-256-GCM — session key encryption at rest

## Start

```bash
cp .env.example .env
# fill TELEGRAM_BOT_TOKEN, SESSION_KEY_ENCRYPTION_KEY
yarn workspace backend dev    # tsx watch
yarn workspace backend start  # compiled output
```

Runs on `http://localhost:4000` by default.

## Environment

| Variable | Required | Description |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | For notifications | From @BotFather |
| `SESSION_KEY_ENCRYPTION_KEY` | Yes | 64-char hex (32 bytes) — AES-256 key for session key secrets at rest |
| `BOHR_RPC_URL` | No | Defaults to `https://rpc.bohr.life` |
| `PORT` | No | Defaults to 4000 |
| `DB_PATH` | No | Defaults to `./sentinel.db` |

## Structure

```
src/
  index.ts                  Entry — migrate DB, start bot + watcher, serve API
  api/
    server.ts               Fastify app setup
    routes.ts               All REST endpoints
    auth.ts                 Wallet-signature request authentication
  db/
    schema.ts               SQLite schema + migrate()
    agents.ts               Agent CRUD
    users.ts                User / Telegram link CRUD
    executions.ts           Execution history CRUD
    types.ts                All TypeScript types for DB rows + strategy schemas
  watchers/
    loop.ts                 10 s polling loop — dispatches to trading or notification handler
    price.ts                BDEX V2 on-chain price read (SDT/BOT from pool reserves)
    gas.ts                  Current gas price in gwei
    balance.ts              Native and ERC-20 balance reads
    wallet.ts               Block scanning for wallet activity events
  agentRuntime/
    tradingAgent.ts         Full trade execution: validate, build swap, sign, submit, record
  telegram/
    bot.ts                  grammY bot setup, /start /status /help commands, notify()
    messages.ts             All notification message templates
  lib/
    chain.ts                viem publicClient + walletClientFromPrivateKey
    crypto.ts               AES-256-GCM encrypt/decrypt for session key secrets
    env.ts                  Environment variable loading with validation
```

## API Authentication

Every request (except `GET /api/price/:token`) requires three headers:

```
x-wallet-address: 0xYourEOAAddress
x-timestamp:      1234567890          (unix seconds, must be within 5 min of server time)
x-signature:      0x...               (EOA signature of "sentinel:{timestamp}")
```

The backend recovers the signer from the signature and rejects if it doesn't match the claimed address.

## Watcher Loop

Runs every 10 seconds. For each agent with `status = 'watching'`:

**Trading agent**
1. Fetch current `SDT/BOT` price from BDEX V2 pool reserves.
2. Compare against `reference_price` stored at agent creation.
3. If `price_drop` threshold met → `executeTradingAgent`.

**Notification agent**
Checks one of: `token_price`, `gas_price`, `balance`, `wallet_activity`. If condition fires and cooldown has expired → Telegram message → `markTriggered`.

## Trading Agent Execution

1. Re-fetch price to avoid acting on stale watcher data.
2. Off-chain daily limit check for sell-side (native `value = 0` bypasses on-chain cap).
3. For sells: build ERC-20 `approve` calldata, execute via wallet first.
4. Build swap calldata — `swapExactETHForTokens` (buy) or `swapExactTokensForETH` (sell).
5. Decrypt session key private key from DB.
6. Submit directly to `SentinelWallet.execute()` — session key signs, on-chain permission check runs.
7. Wait for transaction receipt.
8. Record execution in `executions` table.
9. Send Telegram success/failure notification.
10. Set agent `status` to `executed` or `completed` based on `executeOnce` flag.

## Telegram Bot Commands

- `/start` — returns the Chat ID the user pastes into the extension
- `/status` — shows count of active agents linked to this chat
- `/help` — brief usage info

Proactive notifications (sent when agents fire):
- Trade executed (token, amount, price, tx link)
- Trade failed (reason, daily limit status)
- Price alert (token, condition, target vs current)
- Gas alert
- Balance alert
- Wallet activity detected
