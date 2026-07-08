import { createWalletClient, http, encodeFunctionData, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { bohrTestnet, sentinelWalletAbi, sentinelWalletFactoryAbi } from "@repo/config";
import { encryptPrivateKey, decryptPrivateKey } from "../../lib/keystore";
import { getStored, setStored } from "../../lib/storage";
import { openSizedPopupWindow } from "../../lib/popup-window";
import { publicClient, sentinelWalletFactoryAddress, computeSentinelAddress } from "../../lib/chain";
import type {
  WalletRequest,
  WalletResponse,
  WalletState,
  PendingTxRequest,
  PendingConnectionRequest,
  ProviderRequestMessage,
  ProviderResponseMessage,
} from "../../lib/messages";

// Restore layout mode preference on every service-worker startup
(async () => {
  const { sentinelLayoutMode } = await chrome.storage.local.get("sentinelLayoutMode");
  const openForSidebar = sentinelLayoutMode !== "popup";
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: openForSidebar }).catch(console.error);
})();

const SESSION_KEY_TOPUP_WEI = 2_000_000_000_000_000_000n; // 2 BOT, covers ~gas for agent txs
const SENTINEL_SALT = 0n;

// -- In-memory session state (cleared on service worker restart -> re-lock) --
let unlockedPrivateKey: Hex | null = null;
const pendingTxRequests = new Map<
  string,
  { request: PendingTxRequest; resolve: (approve: boolean) => void }
>();
const pendingConnectionRequests = new Map<
  string,
  { request: PendingConnectionRequest; resolve: (approve: boolean) => void }
>();

function requireUnlocked(): Hex {
  if (!unlockedPrivateKey) throw new Error("Wallet is locked");
  return unlockedPrivateKey;
}

function eoaWalletClient() {
  const account = privateKeyToAccount(requireUnlocked());
  return createWalletClient({ account, chain: bohrTestnet, transport: http() });
}

type EoaWalletClient = ReturnType<typeof eoaWalletClient>;

// The `as` casts in these two helpers work around a TypeScript
// generic-recursion limitation that only manifests at whole-program scale
// in this repo (isolated single-file repros of these exact
// sendTransaction/writeContract call shapes compile clean under the same
// tsconfig options) -- viem's runtime behavior is unaffected.
function sendTransactionSafe(
  client: EoaWalletClient,
  params: { to: `0x${string}`; value: bigint; data?: Hex }
): Promise<Hex> {
  return (client.sendTransaction as (p: typeof params) => Promise<Hex>)(params);
}

function writeContractSafe(
  client: EoaWalletClient,
  params: {
    address: `0x${string}`;
    abi: readonly unknown[];
    functionName: string;
    args: readonly unknown[];
  }
): Promise<Hex> {
  return (client.writeContract as (p: typeof params) => Promise<Hex>)(params);
}

async function getWalletState(): Promise<WalletState> {
  const stored = await getStored([
    "encryptedKeystore",
    "eoaAddress",
    "sentinelAddress",
    "sentinelDeployed",
    "activeAccount",
    "telegramChatId",
    "onboarded",
  ]);
  return {
    hasWallet: !!stored.encryptedKeystore,
    unlocked: unlockedPrivateKey !== null,
    eoaAddress: stored.eoaAddress ?? null,
    sentinelAddress: stored.sentinelAddress ?? null,
    sentinelDeployed: !!stored.sentinelDeployed,
    activeAccount: stored.activeAccount ?? "eoa",
    telegramChatId: stored.telegramChatId ?? null,
    onboarded: !!stored.onboarded,
  };
}

async function isOriginConnected(origin: string): Promise<boolean> {
  const { connectedOrigins } = await getStored(["connectedOrigins"]);
  return (connectedOrigins ?? []).includes(origin);
}

async function addConnectedOrigin(origin: string): Promise<void> {
  const { connectedOrigins } = await getStored(["connectedOrigins"]);
  const set = new Set(connectedOrigins ?? []);
  set.add(origin);
  await setStored({ connectedOrigins: [...set] });
}

async function removeConnectedOrigin(origin: string): Promise<void> {
  const { connectedOrigins } = await getStored(["connectedOrigins"]);
  await setStored({ connectedOrigins: (connectedOrigins ?? []).filter((o) => o !== origin) });
}

async function setupWallet(privateKey: Hex, password: string) {
  const account = privateKeyToAccount(privateKey);
  const encryptedKeystore = await encryptPrivateKey(privateKey, password);
  const sentinelAddress = await computeSentinelAddress(account.address, SENTINEL_SALT);
  await setStored({
    encryptedKeystore,
    eoaAddress: account.address,
    sentinelAddress,
    sentinelSalt: SENTINEL_SALT.toString(),
    sentinelDeployed: false,
    activeAccount: "eoa",
  });
  unlockedPrivateKey = privateKey;
  return { eoaAddress: account.address, sentinelAddress };
}

function buildSentinelExecuteCalldata(to: `0x${string}`, value: bigint, data: Hex) {
  return encodeFunctionData({
    abi: sentinelWalletAbi,
    functionName: "execute",
    args: [to, value, data],
  });
}

async function sendTx(params: { to: `0x${string}`; value: bigint; data: Hex; viaSentinel: boolean }) {
  const client = eoaWalletClient();
  const state = await getWalletState();

  if (params.viaSentinel) {
    if (!state.sentinelAddress) throw new Error("No Sentinel wallet address");
    return sendTransactionSafe(client, {
      to: state.sentinelAddress as `0x${string}`,
      value: 0n,
      data: buildSentinelExecuteCalldata(params.to, params.value, params.data),
    });
  }

  return sendTransactionSafe(client, {
    to: params.to,
    value: params.value,
    data: params.data,
  });
}

async function handleWalletRequest(request: WalletRequest): Promise<WalletResponse> {
  try {
    switch (request.type) {
      case "GET_STATE":
        return { ok: true, data: await getWalletState() };

      case "CREATE_WALLET": {
        const privateKey = generatePrivateKey();
        const result = await setupWallet(privateKey, request.password);
        return { ok: true, data: { ...result, privateKey } };
      }

      case "IMPORT_WALLET": {
        const pk = request.privateKey.startsWith("0x")
          ? (request.privateKey as Hex)
          : (`0x${request.privateKey}` as Hex);
        const result = await setupWallet(pk, request.password);
        return { ok: true, data: result };
      }

      case "UNLOCK": {
        const { encryptedKeystore } = await getStored(["encryptedKeystore"]);
        if (!encryptedKeystore) throw new Error("No wallet found");
        const privateKey = (await decryptPrivateKey(encryptedKeystore, request.password)) as Hex;
        unlockedPrivateKey = privateKey;
        return { ok: true, data: await getWalletState() };
      }

      case "LOCK": {
        unlockedPrivateKey = null;
        return { ok: true, data: await getWalletState() };
      }

      case "SWITCH_ACCOUNT": {
        await setStored({ activeAccount: request.account });
        return { ok: true, data: await getWalletState() };
      }

      case "DEPLOY_SENTINEL": {
        const client = eoaWalletClient();
        const hash = await writeContractSafe(client, {
          address: sentinelWalletFactoryAddress(),
          abi: sentinelWalletFactoryAbi,
          functionName: "createWallet",
          args: [client.account.address, SENTINEL_SALT],
        });
        await publicClient.waitForTransactionReceipt({ hash });
        await setStored({ sentinelDeployed: true });
        return { ok: true, data: { hash } };
      }

      case "SEND_TX": {
        const hash = await sendTx({
          to: request.to as `0x${string}`,
          value: BigInt(request.value),
          data: (request.data ?? "0x") as Hex,
          viaSentinel: request.viaSentinel,
        });
        return { ok: true, data: { hash } };
      }

      case "SIGN_AUTH_CHALLENGE": {
        const account = privateKeyToAccount(requireUnlocked());
        const signature = await account.signMessage({
          message: `sentinel:${request.timestamp}`,
        });
        return { ok: true, data: { signature, address: account.address } };
      }

      case "REGISTER_SESSION_KEY": {
        const state = await getWalletState();
        if (!state.sentinelAddress) throw new Error("No Sentinel wallet");
        const client = eoaWalletClient();

        const sessionPrivateKey = generatePrivateKey();
        const sessionAccount = privateKeyToAccount(sessionPrivateKey);

        const registerHash = await writeContractSafe(client, {
          address: state.sentinelAddress as `0x${string}`,
          abi: sentinelWalletAbi,
          functionName: "registerSessionKey",
          args: [
            sessionAccount.address,
            request.expiry,
            BigInt(request.dailyLimitWei),
            request.allowedContracts as `0x${string}`[],
            request.allowedSelectors as `0x${string}`[],
          ],
        });
        await publicClient.waitForTransactionReceipt({ hash: registerHash });

        // Top up the session key's own gas balance -- it signs its own
        // transactions directly (no bundler/EntryPoint prefund).
        const topUpHash = await sendTransactionSafe(client, {
          to: state.sentinelAddress as `0x${string}`,
          value: 0n,
          data: buildSentinelExecuteCalldata(sessionAccount.address, SESSION_KEY_TOPUP_WEI, "0x"),
        });
        await publicClient.waitForTransactionReceipt({ hash: topUpHash });

        return {
          ok: true,
          data: {
            sessionKeyAddress: sessionAccount.address,
            sessionKeyPrivateKey: sessionPrivateKey,
            registerTxHash: registerHash,
            topUpTxHash: topUpHash,
          },
        };
      }

      case "REVOKE_SESSION_KEY": {
        const state = await getWalletState();
        if (!state.sentinelAddress) throw new Error("No Sentinel wallet");
        const client = eoaWalletClient();
        const hash = await writeContractSafe(client, {
          address: state.sentinelAddress as `0x${string}`,
          abi: sentinelWalletAbi,
          functionName: "revokeSessionKey",
          args: [request.sessionKeyAddress as `0x${string}`],
        });
        await publicClient.waitForTransactionReceipt({ hash });
        return { ok: true, data: { hash } };
      }

      case "SET_TELEGRAM_CHAT_ID": {
        await setStored({ telegramChatId: request.chatId });
        return { ok: true, data: null };
      }

      case "EXPORT_PRIVATE_KEY": {
        const { encryptedKeystore } = await getStored(["encryptedKeystore"]);
        if (!encryptedKeystore) throw new Error("No wallet found");
        const privateKey = await decryptPrivateKey(encryptedKeystore, request.password);
        return { ok: true, data: { privateKey } };
      }

      case "GET_PENDING_TX": {
        const first = pendingTxRequests.values().next();
        return { ok: true, data: first.done ? null : first.value.request };
      }

      case "RESOLVE_PENDING_TX": {
        const entry = pendingTxRequests.get(request.requestId);
        if (!entry) throw new Error("No such pending request");
        pendingTxRequests.delete(request.requestId);
        entry.resolve(request.approve);
        maybeCloseApprovalWindow();
        return { ok: true, data: null };
      }

      case "GET_PENDING_CONNECTION": {
        const first = pendingConnectionRequests.values().next();
        return { ok: true, data: first.done ? null : first.value.request };
      }

      case "RESOLVE_PENDING_CONNECTION": {
        const entry = pendingConnectionRequests.get(request.requestId);
        if (!entry) throw new Error("No such pending request");
        pendingConnectionRequests.delete(request.requestId);
        if (request.approve) await addConnectedOrigin(entry.request.origin);
        entry.resolve(request.approve);
        maybeCloseApprovalWindow();
        return { ok: true, data: null };
      }

      case "GET_CONNECTED_ORIGINS": {
        const { connectedOrigins } = await getStored(["connectedOrigins"]);
        return { ok: true, data: connectedOrigins ?? [] };
      }

      case "DISCONNECT_ORIGIN": {
        await removeConnectedOrigin(request.origin);
        return { ok: true, data: null };
      }

      case "SET_LAYOUT_MODE": {
        await chrome.storage.local.set({ sentinelLayoutMode: request.mode });
        await chrome.sidePanel.setPanelBehavior({
          openPanelOnActionClick: request.mode === "sidebar",
        });
        return { ok: true, data: null };
      }

      default:
        return { ok: false, error: `Unknown request type: ${(request as { type: string }).type}` };
    }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

// -- EIP-1193 provider relay (from content script, forwarded from the page) --

// chrome.sidePanel.open() only works inside an active user-gesture context.
// By the time a dApp's eth_requestAccounts/eth_sendTransaction call reaches
// us here, it's gone through page click handler -> window.postMessage ->
// content script -> chrome.runtime.sendMessage -> this service worker --
// several async hops that don't preserve the gesture, so sidePanel.open()
// throws and the panel silently never opens. chrome.windows.create() has no
// such restriction, so we use a small popup window for these prompts
// instead (the same approach MetaMask etc. use).
let approvalWindowId: number | null = null;

async function ensureApprovalWindowOpen(): Promise<void> {
  if (approvalWindowId !== null) {
    try {
      await chrome.windows.update(approvalWindowId, { focused: true });
      return;
    } catch {
      approvalWindowId = null; // window was already closed by the user
    }
  }
  const win = await openSizedPopupWindow(chrome.runtime.getURL("sidepanel.html") + "?window=1", 390, 640);
  approvalWindowId = win.id ?? null;
}

function maybeCloseApprovalWindow(): void {
  if (approvalWindowId === null) return;
  if (pendingTxRequests.size === 0 && pendingConnectionRequests.size === 0) {
    chrome.windows.remove(approvalWindowId).catch(() => {});
    approvalWindowId = null;
  }
}

async function requestUserApproval(request: Omit<PendingTxRequest, "id">): Promise<boolean> {
  const id = crypto.randomUUID();
  await ensureApprovalWindowOpen();
  return new Promise((resolve) => {
    pendingTxRequests.set(id, { request: { ...request, id }, resolve });
  });
}

async function requestConnectionApproval(origin: string): Promise<boolean> {
  const id = crypto.randomUUID();
  await ensureApprovalWindowOpen();
  return new Promise((resolve) => {
    pendingConnectionRequests.set(id, { request: { id, origin }, resolve });
  });
}

async function handleProviderRequest(
  message: ProviderRequestMessage,
  origin: string
): Promise<ProviderResponseMessage> {
  try {
    const state = await getWalletState();
    const activeAddress = state.activeAccount === "sentinel" ? state.sentinelAddress : state.eoaAddress;

    switch (message.method) {
      case "eth_accounts": {
        // Passive per EIP-1193: never prompts, only returns an address if
        // this origin was previously approved via eth_requestAccounts.
        const connected = await isOriginConnected(origin);
        return {
          channel: "sentinel-provider-response",
          id: message.id,
          result: connected && activeAddress ? [activeAddress] : [],
        };
      }

      case "eth_requestAccounts": {
        if (!activeAddress) throw new Error("No wallet set up");
        const alreadyConnected = await isOriginConnected(origin);
        if (!alreadyConnected) {
          const approved = await requestConnectionApproval(origin);
          if (!approved) throw new Error("User rejected the connection request");
          await addConnectedOrigin(origin);
        }
        return {
          channel: "sentinel-provider-response",
          id: message.id,
          result: [activeAddress],
        };
      }

      case "eth_chainId":
        return {
          channel: "sentinel-provider-response",
          id: message.id,
          result: `0x${bohrTestnet.id.toString(16)}`,
        };

      case "personal_sign": {
        if (!unlockedPrivateKey) throw new Error("Wallet is locked");
        const [messageHex] = (message.params ?? []) as [string];
        const account = privateKeyToAccount(unlockedPrivateKey);
        const signature = await account.signMessage({ message: { raw: messageHex as Hex } });
        return { channel: "sentinel-provider-response", id: message.id, result: signature };
      }

      case "eth_sendTransaction": {
        const [tx] = (message.params ?? []) as [{ to: string; value?: string; data?: string }];
        const viaSentinel = state.activeAccount === "sentinel";
        const approved = await requestUserApproval({
          origin,
          to: tx.to,
          value: tx.value ?? "0x0",
          data: tx.data ?? "0x",
          viaSentinel,
        });
        if (!approved) throw new Error("User rejected the request");

        const hash = await sendTx({
          to: tx.to as `0x${string}`,
          value: tx.value ? BigInt(tx.value) : 0n,
          data: (tx.data ?? "0x") as Hex,
          viaSentinel,
        });
        return { channel: "sentinel-provider-response", id: message.id, result: hash };
      }

      default:
        throw new Error(`Unsupported method: ${message.method}`);
    }
  } catch (error) {
    return {
      channel: "sentinel-provider-response",
      id: message.id,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && (message as ProviderRequestMessage).channel === "sentinel-provider") {
    handleProviderRequest(
      message as ProviderRequestMessage,
      sender.origin ?? sender.url ?? "unknown"
    ).then(sendResponse);
    return true;
  }

  if (message && typeof (message as WalletRequest).type === "string") {
    handleWalletRequest(message as WalletRequest).then(sendResponse);
    return true;
  }

  return false;
});
