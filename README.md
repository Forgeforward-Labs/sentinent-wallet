# Sentinel Wallet

A smart contract wallet on BOT Chain that runs autonomous trading and notification agents — entirely without the user needing to be online.

Users create **session-key-scoped agents** through a browser extension. Each agent gets a cryptographically limited key: it can only call specific contracts, specific functions, and spend up to a daily cap. An off-chain watcher service monitors on-chain prices and fires the agent when conditions are met. The EOA private key never leaves the extension.

---

## What It Does

| Capability | How |
|---|---|
| EIP-1193 wallet, inject into any dApp | Chrome MV3 extension, `window.ethereum` provider |
| ERC-4337 smart account per user | `SentinelWallet.sol` forked from eth-infinitism SimpleAccount |
| Autonomous trading agents | Session keys + off-chain watcher + BDEX V2 swaps |
| Price / gas / balance / wallet-activity alerts | Notification agent type, Telegram delivery |
| Cryptographic permission enforcement | `allowedContracts`, `allowedSelectors`, daily spend limit — all on-chain |
| Dual account mode | Toggle between EOA (direct) and Sentinel (smart account) in one click |

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Browser Extension                   │
│  Chrome MV3 · React · Vite · TypeScript             │
│                                                     │
│  sidepanel / popup ──▶ background service worker    │
│  EIP-1193 provider injected as window.ethereum      │
│  EOA keystore (encrypted, never leaves device)      │
└────────────────────┬────────────────────────────────┘
                     │  signs UserOps / sends txs
                     ▼
┌─────────────────────────────────────────────────────┐
│                  BOT Chain (EVM)                     │
│                                                     │
│  SentinelWalletFactory (CREATE2)                    │
│    └─▶ SentinelWallet.sol (per user)                │
│           • owner (EOA) = full access               │
│           • session keys = scoped access            │
│           • daily spend limit, expiry, allowlists   │
│           • BDEX V2 router as swap target           │
└────────────────────┬────────────────────────────────┘
                     │  reads state, submits txs
                     ▼
┌─────────────────────────────────────────────────────┐
│                  Backend Service                     │
│  Node.js · TypeScript · Fastify · SQLite            │
│                                                     │
│  Watcher loop (10 s) ──▶ Agent Runtime              │
│    price / gas / balance / activity sources         │
│    builds swap calldata, signs with session key     │
│    submits directly to SentinelWallet.execute()     │
│                                                     │
│  Telegram bot ──▶ execution alerts, price alerts   │
│  REST API ──▶ extension registers & manages agents  │
└─────────────────────────────────────────────────────┘
```

### Two signing paths, one contract

**Path A — Manual (user interacting with a dApp)**
```
dApp → eth_sendTransaction
  → extension approval popup
  → EOA signs as controller (full access)
  → SentinelWallet.execute(target, value, data)
```

**Path B — Autonomous (agent fires on trigger)**
```
Watcher: price drops 10%
  → Agent Runtime re-validates price
  → builds swap calldata (BDEX V2 swapExactETHForTokens)
  → session key signs directly
  → SentinelWallet.execute() — permission check:
      ✓ target in allowedContracts?
      ✓ selector in allowedSelectors?
      ✓ value ≤ dailyLimit − spentToday?
      ✓ not expired?
  → swap executes → Telegram notification sent
```

---

## Monorepo Structure

```
apps/
  extension/      Chrome MV3 browser extension (React + Vite)
  backend/        Agent watcher + REST API + Telegram bot (Node.js)
  web/            Landing page (Next.js)
packages/
  contracts/      SentinelWallet.sol + SentinelWalletFactory.sol (Hardhat)
  config/         Shared chain config, deployed addresses, ABIs
```

---

## Smart Contracts

### SentinelWallet.sol

Forked from `eth-infinitism/account-abstraction` SimpleAccount, extended with session key validation.

```
owner (EOA)
  registerSessionKey(agent, expiry, dailyLimit, contracts[], selectors[])
  revokeSessionKey(agent)
  pause() / unpause()
  execute(target, value, data)       ← called by EntryPoint or directly

session key
  _validateSignature → checks active + expiry → packs validUntil
  execute → checkSessionKeyPermission:
    allowedContracts[agent][target]
    allowedSelectors[agent][selector]
    daily limit reset + spend tracking
```

### SentinelWalletFactory.sol

CREATE2 factory — deterministic address computed before deployment.

```solidity
factory.getAddress(owner, salt)  // pre-compute address, fund it before deploy
factory.createWallet(owner, salt) // deploy on first use
```

### Deployed (BOT Chain Testnet)

| Contract | Address |
|---|---|
| SentinelWalletFactory | see `packages/config/src/addresses.ts` |
| BDEX V2 Router | `BDEX_V2.router` in `packages/config` |
| Demo Token (SDT) | `demoToken` in `packages/config` |

---

## Browser Extension

Chrome MV3, React, Vite, `@crxjs/vite-plugin`.

**Views**

| View | Purpose |
|---|---|
| Welcome / CreateWallet / ImportWallet | Onboarding — generate or import EOA |
| Unlock | Password entry, session unlock |
| Dashboard | Balance card, quick actions, agent list preview |
| Send / Receive | Manual transfers |
| AgentCreate | Multi-step wizard — trading or notification agent |
| AgentList / AgentDetail | View, pause, revoke agents |
| Market | Agent template browser (coming soon) |
| Activity | Execution history |
| TxApproval / ConnectApproval | dApp approval overlays |
| Settings | Export key, Telegram setup, connected sites, lock |

**Layout toggle** — switch between sidepanel (full browser-height panel) and popup window. Preference persisted in `chrome.storage.local`; background applies `openPanelOnActionClick` on every service-worker restart.

**API authentication** — the extension signs `sentinel:{timestamp}` with the EOA on every backend request. The backend recovers the signer and rejects mismatches or timestamps older than 5 minutes.

---

## Backend

Node.js + TypeScript + Fastify + SQLite (`better-sqlite3`).

### Watcher Loop (10 s interval)

For each active agent:
- **Trading**: fetch current `SDT/BOT` price from BDEX V2 reserves. If trigger condition met → `executeTradingAgent`.
- **Notification**: check configured source (price / gas / balance / wallet activity). If triggered → send Telegram message, mark triggered.

### Agent Runtime (trading)

1. Re-validate price (avoid acting on stale condition).
2. Enforce off-chain daily limit for sell-side (native `value = 0`, can't use on-chain cap).
3. Build swap calldata — `swapExactETHForTokens` (buy) or `swapExactTokensForETH` (sell) on BDEX V2.
4. Approve token if selling (separate `execute` call first).
5. Sign with decrypted session key private key.
6. Submit directly to `SentinelWallet.execute()`.
7. Wait for receipt, record execution, send Telegram notification.
8. Mark agent `executed` / `completed` per `executeOnce` flag.

### REST API

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/agents` | wallet sig | Create agent, register session key with backend |
| `GET` | `/api/agents` | wallet sig | List agents for this wallet |
| `GET` | `/api/agents/:id` | wallet sig | Agent detail + execution history |
| `PATCH` | `/api/agents/:id/pause` | wallet sig | Pause/resume watcher (off-chain) |
| `DELETE` | `/api/agents/:id` | wallet sig | Remove agent record |
| `POST` | `/api/telegram/connect` | wallet sig | Link Telegram chat ID |
| `GET` | `/api/price/:token` | none | Current price (used by extension) |

### Telegram Bot

- `/start` → returns Chat ID to paste into extension
- `/status` → active agent count
- Proactive alerts: trade executed, trade failed, price alert, gas alert, balance alert, wallet activity

---

## Agent Types

### Trading Agent

Watches `SDT/BOT` price. Executes a swap on BDEX V2 when the price moves past a user-defined threshold.

```
Strategy:
  action:           buy | sell
  trigger.type:     price_drop | price_rise
  trigger.threshold: 10%            (e.g. buy when price drops 10%)
  amount.value:     "0.5"           (BOT to spend, or SDT to sell)
  amount.maxSpendPerDay: "2.0"      (daily cap in BOT)
  expiry:           unix timestamp
  executeOnce:      true | false
```

### Notification Agent

Watches any of: token price, gas price, native balance, wallet address activity. Sends a Telegram message when the condition fires.

```
Strategy:
  watch.source:          token_price | gas_price | balance | wallet_activity
  watch.condition:       above | below
  watch.priceTarget:     0.5        (for token_price source)
  watch.cooldownMinutes: 60         (re-alert throttle)
  executeOnce:           true | false
```

---

## Running Locally

### Prerequisites

- Node.js 22+, Yarn 4
- Chrome (for extension)
- Telegram bot token (optional, for notifications)

### 1. Install

```bash
yarn install
```

### 2. Build the extension

```bash
yarn workspace extension build
```

Load `apps/extension/dist/` as an unpacked extension in `chrome://extensions` (Developer mode on).

### 3. Start the backend

```bash
cp apps/backend/.env.example apps/backend/.env
# Fill in TELEGRAM_BOT_TOKEN and SESSION_KEY_ENCRYPTION_KEY (32-byte hex)
yarn workspace backend dev
```

Backend runs at `http://localhost:4000`.

### 4. Environment variables

| Variable | Description |
|---|---|
| `BOHR_RPC_URL` | BOT Chain RPC (default: `https://rpc.bohr.life`) |
| `TELEGRAM_BOT_TOKEN` | From @BotFather |
| `SESSION_KEY_ENCRYPTION_KEY` | 64-char hex (32 bytes) — encrypts session key secrets at rest |
| `PORT` | Backend port (default: 4000) |
| `DB_PATH` | SQLite path (default: `./sentinel.db`) |

### 5. Build contracts

```bash
yarn workspace @repo/contracts compile
yarn workspace @repo/contracts test
```

---

## Demo Flow

1. **Install extension** — load `apps/extension/dist` as unpacked in Chrome.
2. **Create wallet** — generate an EOA, set a password.
3. **Deploy Sentinel** — extension calls factory, deploys `SentinelWallet` for your EOA.
4. **Fund the wallet** — send BOT (native gas + trading capital) to the Sentinel address shown on dashboard.
5. **Connect Telegram** — open Settings → Telegram Setup, paste Chat ID from `/start` command on the bot.
6. **Create a Trading Agent**:
   - Agents tab → New Agent → Trading
   - Set "Buy SDT when price drops 10%", spend limit 0.5 BOT/day, 30-day expiry
   - Extension generates a session keypair, signs `registerSessionKey` with your EOA
   - Session key private key sent (encrypted) to the backend
7. **Watch it execute** — when the SDT/BOT price on BDEX drops ≥10%, the backend fires within 10 seconds. Check the Activity tab or wait for the Telegram message.
8. **Revoke the agent** — Agent Detail → Revoke. Sends `revokeSessionKey` on-chain. Any further UserOps from that key revert.

---

## Security Model

| Component | Trust level | Constraint |
|---|---|---|
| EOA private key | Root | Never leaves the extension. Encrypts session key setup. |
| SentinelWallet contract | High | On-chain, immutable. All permission checks run here. |
| Session key | Medium | Held by backend. Scoped to one router, one function, daily cap. |
| Backend watcher | Low | Can trigger trades within the session key's caps. Cannot exceed them. |
| Price feed | Untrusted | Stale / manipulated price causes a bad trade, not fund theft. Daily cap bounds exposure. |

**Permission invariants (enforced on-chain):**
1. Only the EOA owner can register or revoke session keys.
2. A session key can never call a contract not in its `allowedContracts` set.
3. A session key can never call a function selector not in its `allowedSelectors` set.
4. A session key can never spend more than `dailyLimit` in a 24-hour window.
5. An expired session key always reverts at `_validateSignature`.
6. The owner can pause the entire wallet — all execution blocked, including agents.
7. No session key can call `registerSessionKey`, `revokeSessionKey`, or `pause`.

---

## Tech Stack

| Layer | Stack |
|---|---|
| Smart contracts | Solidity 0.8.24, Hardhat, eth-infinitism BaseAccount |
| Browser extension | React 18, TypeScript, Vite, `@crxjs/vite-plugin`, Chrome MV3 |
| Extension UI | Custom design system — oklch color tokens, Manrope + IBM Plex Mono |
| Backend | Node.js 22, TypeScript, Fastify, better-sqlite3, viem |
| Notifications | Telegram Bot API (grammY) |
| Chain | BOT Chain (EVM-compatible testnet) |
| DEX | BDEX V2 (Uniswap V2 fork) |
| Signing | viem |
