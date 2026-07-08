import type { FastifyRequest, FastifyReply } from "fastify";
import { recoverMessageAddress, getAddress } from "viem";

const MAX_SKEW_MS = 5 * 60 * 1000;

export interface AuthedRequest extends FastifyRequest {
  walletAddress?: string;
}

/// Verifies the challenge-response auth described in SRD §9.2: the client
/// signs `sentinel:{timestamp}` with the EOA and sends it alongside the
/// claimed wallet address; we recover the signer and check it matches.
export async function verifyWalletAuth(request: AuthedRequest, reply: FastifyReply) {
  const walletAddress = request.headers["x-wallet-address"];
  const signature = request.headers["x-signature"];
  const timestamp = request.headers["x-timestamp"];

  if (typeof walletAddress !== "string" || typeof signature !== "string" || typeof timestamp !== "string") {
    reply.code(401).send({ error: "Missing auth headers" });
    return reply;
  }

  const timestampMs = Number(timestamp) * 1000;
  if (!Number.isFinite(timestampMs) || Math.abs(Date.now() - timestampMs) > MAX_SKEW_MS) {
    reply.code(401).send({ error: "Timestamp out of range" });
    return reply;
  }

  try {
    const recovered = await recoverMessageAddress({
      message: `sentinel:${timestamp}`,
      signature: signature as `0x${string}`,
    });
    if (getAddress(recovered) !== getAddress(walletAddress)) {
      reply.code(401).send({ error: "Signature does not match wallet address" });
      return reply;
    }
  } catch {
    reply.code(401).send({ error: "Invalid signature" });
    return reply;
  }

  request.walletAddress = getAddress(walletAddress);
}
