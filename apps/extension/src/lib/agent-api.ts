import { BACKEND_URL } from "./constants";
import { callBackground } from "./rpc";
import type { AgentStrategy } from "./strategy-types";

async function authHeaders(): Promise<Record<string, string>> {
  const timestamp = Math.floor(Date.now() / 1000);
  const { signature, address } = await callBackground<{ signature: string; address: string }>({
    type: "SIGN_AUTH_CHALLENGE",
    timestamp,
  });
  return {
    "X-Wallet-Address": address,
    "X-Signature": signature,
    "X-Timestamp": String(timestamp),
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { ...(await authHeaders()) };
  // Only set Content-Type when there's actually a body -- Fastify's default
  // JSON parser rejects an empty body sent with a JSON content-type (as
  // happens on bodyless DELETE/PATCH calls like pause/resume/delete).
  if (init?.body) headers["Content-Type"] = "application/json";
  Object.assign(headers, init?.headers ?? {});
  const response = await fetch(`${BACKEND_URL}${path}`, { ...init, headers });
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(body.error ?? `Request failed: ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export interface ExecutionRecord {
  id: string;
  agent_id: string;
  tx_hash: string;
  action: "buy" | "sell";
  amount: string;
  price: number;
  gas_used: string | null;
  status: "success" | "failed" | "reverted";
  error: string | null;
  created_at: number;
}

export interface AgentRecord {
  id: string;
  wallet_address: string;
  agent_type: "trading" | "notification";
  session_key_address: string | null;
  strategy: string;
  status: string;
  reference_price: number | null;
  created_at: number;
  updated_at: number;
  last_triggered: number | null;
  execution_count: number;
}

export const agentApi = {
  createAgent: (params: {
    sentinelAddress: string;
    agentType: "trading" | "notification";
    sessionKeyAddress?: string;
    sessionKeyPrivateKey?: string;
    strategy: AgentStrategy;
  }) => request<AgentRecord>("/api/agents", { method: "POST", body: JSON.stringify(params) }),

  listAgents: () => request<AgentRecord[]>("/api/agents"),

  getAgent: (id: string) => request<AgentRecord & { executions: ExecutionRecord[] }>(`/api/agents/${id}`),

  pauseAgent: (id: string) => request<AgentRecord>(`/api/agents/${id}/pause`, { method: "PATCH" }),

  resumeAgent: (id: string) => request<AgentRecord>(`/api/agents/${id}/resume`, { method: "PATCH" }),

  deleteAgent: (id: string) => request<void>(`/api/agents/${id}`, { method: "DELETE" }),

  verifyTelegram: (params: { walletAddress: string; chatId: string }) =>
    request<{ verified: boolean; error?: string }>("/api/telegram/verify", {
      method: "POST",
      body: JSON.stringify(params),
    }),

  getPrice: () => request<{ token: string; priceInBot: number }>("/api/price/SDT"),
};
