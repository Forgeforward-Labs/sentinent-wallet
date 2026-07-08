# Sentinel Wallet — Browser Extension

Chrome MV3 extension. Injects an EIP-1193 provider (`window.ethereum`) and manages both a raw EOA and an ERC-4337 `SentinelWallet` smart account. Sidepanel-first; can be toggled to a popup window.

## Stack

- React 18 + TypeScript + Vite
- `@crxjs/vite-plugin` — hot-reload in dev, proper MV3 manifest in prod
- Custom CSS design system — oklch color tokens, Manrope + IBM Plex Mono

## Build

```bash
yarn workspace extension build   # production dist/
yarn workspace extension dev     # hot-reload dev build
```

Load `dist/` as an unpacked extension in `chrome://extensions` (Developer mode on).

## Structure

```
src/
  main.tsx                  Entry point shared by sidepanel.html and index.html
  App.tsx                   Shell layout, routing, layout toggle
  App.css                   Full design-system utility classes
  index.css                 CSS custom properties (oklch tokens, fonts)
  lib/
    messages.ts             Typed RPC protocol (WalletRequest / WalletResponse)
    rpc.ts                  callBackground() — typed wrapper over chrome.runtime.sendMessage
    use-wallet-state.ts     Polling hook for wallet + pending tx state
    navigation.ts           View union type + viewName helper
    keystore.ts             AES-GCM EOA private key encryption
    storage.ts              chrome.storage.local typed helpers
    chain.ts                viem publicClient, SentinelWallet address derivation
    popup-window.ts         openSizedPopupWindow helper
  popup/
    views/                  One file per screen
    components/             AgentCard, StatusBadge, PermissionSummary, etc.
  scripts/
    background/index.ts     Service worker — keystore, tx signing, EIP-1193 relay
    content.ts              Message bridge between injected provider and service worker
    inject.ts               Injects window.ethereum into page context (MAIN world)
sidepanel.html              data-layout-mode="sidepanel" — docked panel entry
index.html                  Popup window entry (no data-layout-mode attribute)
src/manifest.ts             @crxjs defineManifest
```

## Layout modes

The extension runs in two contexts from the same bundle:

| HTML file | Context | Detected by |
|---|---|---|
| `sidepanel.html` | Browser sidepanel | `<html data-layout-mode="sidepanel">` |
| `index.html` | Popup window | absence of the attribute |

The layout toggle button in the header:
- **Sidepanel → Popup**: `callBackground(SET_LAYOUT_MODE, popup)` → `chrome.windows.create({ type: 'popup', width: 390, height: 640 })` → `window.close()`
- **Popup → Sidepanel**: `callBackground(SET_LAYOUT_MODE, sidebar)` → `chrome.sidePanel.open({ windowId })` → `window.close()`

Preference persisted in `chrome.storage.local` (`sentinelLayoutMode`). Background applies correct `setPanelBehavior` on every service-worker restart.

## Background service worker

Single source of truth for all wallet state. Handles:

- EOA generation, import, encryption (`CREATE_WALLET`, `IMPORT_WALLET`)
- Password-based unlock / lock (`UNLOCK`, `LOCK`)
- Account switching EOA ↔ SentinelWallet (`SWITCH_ACCOUNT`)
- SentinelWallet deployment via factory (`DEPLOY_SENTINEL`)
- Manual send (`SEND_TX`)
- Session key registration + revocation (`REGISTER_SESSION_KEY`, `REVOKE_SESSION_KEY`)
- dApp approval queue — `eth_sendTransaction` and `eth_requestAccounts` open a floating approval window
- Layout mode persistence (`SET_LAYOUT_MODE`)

## EIP-1193 Provider

Injected into every page as `window.ethereum`. Routes `eth_sendTransaction` through the extension approval flow. When Sentinel mode is active, the transaction is executed directly via `SentinelWallet.execute()` (EOA signs as owner). EOA mode signs and broadcasts directly.
