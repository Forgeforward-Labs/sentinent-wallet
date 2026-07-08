import type { FastifyInstance } from "fastify";
import { verifyWalletAuth, type AuthedRequest } from "./auth.js";
import { upsertUser, getUser, setTelegramChatId } from "../db/users.js";
import {
  createAgent,
  getAgent,
  listAgentsForWallet,
  setAgentStatus,
  deleteAgent,
} from "../db/agents.js";
import { listExecutionsForAgent } from "../db/executions.js";
import { encryptSecret } from "../lib/crypto.js";
import { notify } from "../telegram/bot.js";
import { getDemoTokenPriceInBot } from "../watchers/price.js";
import type { AgentStrategy } from "../db/types.js";

interface CreateAgentBody {
  sentinelAddress: string;
  agentType: "trading" | "notification";
  sessionKeyAddress?: string;
  sessionKeyPrivateKey?: string;
  strategy: AgentStrategy;
}

export async function registerRoutes(app: FastifyInstance) {
  app.addHook("preHandler", async (request, reply) => {
    // /api/price/:token is public; everything else requires wallet auth.
    if (request.url.startsWith("/api/price/")) return;
    return verifyWalletAuth(request as AuthedRequest, reply);
  });

  app.post<{ Body: CreateAgentBody }>("/api/agents", async (request, reply) => {
    const walletAddress = (request as AuthedRequest).walletAddress!;
    const body = request.body;

    upsertUser({ walletAddress, sentinelAddress: body.sentinelAddress });

    let referencePrice: number | undefined;
    if (body.strategy.type === "trading") {
      referencePrice = await getDemoTokenPriceInBot();
    }

    const agent = createAgent({
      walletAddress,
      agentType: body.agentType,
      sessionKeyAddress: body.sessionKeyAddress,
      sessionKeySecretEncrypted: body.sessionKeyPrivateKey
        ? encryptSecret(body.sessionKeyPrivateKey)
        : undefined,
      strategy: body.strategy,
      referencePrice,
    });

    reply.code(201).send(agent);
  });

  app.get("/api/agents", async (request, reply) => {
    const walletAddress = (request as AuthedRequest).walletAddress!;
    reply.send(listAgentsForWallet(walletAddress));
  });

  app.get<{ Params: { id: string } }>("/api/agents/:id", async (request, reply) => {
    const agent = getAgent(request.params.id);
    if (!agent || agent.wallet_address !== (request as AuthedRequest).walletAddress) {
      reply.code(404).send({ error: "Agent not found" });
      return;
    }
    reply.send({ ...agent, executions: listExecutionsForAgent(agent.id) });
  });

  app.patch<{ Params: { id: string } }>("/api/agents/:id/pause", async (request, reply) => {
    const agent = getAgent(request.params.id);
    if (!agent || agent.wallet_address !== (request as AuthedRequest).walletAddress) {
      reply.code(404).send({ error: "Agent not found" });
      return;
    }
    setAgentStatus(agent.id, "paused");
    reply.send({ ...agent, status: "paused" });
  });

  app.patch<{ Params: { id: string } }>("/api/agents/:id/resume", async (request, reply) => {
    const agent = getAgent(request.params.id);
    if (!agent || agent.wallet_address !== (request as AuthedRequest).walletAddress) {
      reply.code(404).send({ error: "Agent not found" });
      return;
    }
    setAgentStatus(agent.id, "watching");
    reply.send({ ...agent, status: "watching" });
  });

  app.delete<{ Params: { id: string } }>("/api/agents/:id", async (request, reply) => {
    const agent = getAgent(request.params.id);
    if (!agent || agent.wallet_address !== (request as AuthedRequest).walletAddress) {
      reply.code(404).send({ error: "Agent not found" });
      return;
    }
    if (agent.agent_type === "trading") {
      // Revocation of the on-chain session key happens client-side (owner
      // signs revokeSessionKey()); this just marks our records revoked.
      setAgentStatus(agent.id, "revoked");
    } else {
      deleteAgent(agent.id);
    }
    reply.code(204).send();
  });

  app.post<{ Body: { chatId: string } }>(
    "/api/telegram/verify",
    async (request, reply) => {
      const walletAddress = (request as AuthedRequest).walletAddress!;
      const { chatId } = request.body;
      const delivered = await notify(
        chatId,
        "✅ Sentinel Wallet connected. You'll receive notifications here."
      );
      if (!delivered) {
        reply.send({ verified: false, error: "Could not deliver message. Did you /start the bot?" });
        return;
      }
      setTelegramChatId(walletAddress, chatId);
      reply.send({ verified: true });
    }
  );

  app.get("/api/price/:token", async (_request, reply) => {
    const price = await getDemoTokenPriceInBot();
    reply.send({ token: "SDT", priceInBot: price });
  });
}
