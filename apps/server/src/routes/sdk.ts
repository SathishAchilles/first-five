/**
 * SDK-facing endpoints (contract: packages/sdk-contract, docs/integrations/SDK_INTEGRATION.md).
 * Called cross-origin from customer websites; never use cookies. CORS is
 * granted only to origins registered on some project, and each handler then
 * enforces the specific project's allowlist. Native apps send no Origin; their
 * x-firstfive-app identity is checked against the same allowlist instead.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { END_FLUSH_GRACE_MS, EndRequestSchema, SDK_APP_HEADER, SDK_LIMITS, VOICE_LIMITS, type EndResponse } from "@firstfive/sdk-contract";
import { z } from "zod";
import type { AppContext } from "../context";
import { sha256 } from "../lib/crypto";
import { AppError } from "../lib/errors";
import { parseAppHeader } from "../lib/url";
import { scheduleOutboxDispatch } from "../services/maintenance";
import { endSession, feedbackUrlFor, waitForSequence } from "../services/sessions";
import { exchangeTicket, finishSetup, getSdkConfig, getSessionState, ingestEvents, isRegisteredOrigin, pairTicket, resolveCredential, type ResolvedCredential } from "../services/sdk";
import { assertVoiceAllowed, storeVoiceNote } from "../services/voice-notes";

declare module "fastify" {
  interface FastifyRequest {
    sdkAllowedOrigin?: string | null;
    /** Browser Origin, or the app identity from x-firstfive-app when there is no Origin. */
    sdkEffectiveOrigin?: string;
    sdkCredential?: ResolvedCredential;
  }
}

export async function sdkRoutes(app: FastifyInstance, ctx: AppContext) {
  const originCache = new Map<string, { allowed: boolean; at: number }>();
  const registered = async (origin: string) => {
    const hit = originCache.get(origin);
    if (hit && Date.now() - hit.at < 30_000) return hit.allowed;
    const allowed = await isRegisteredOrigin(ctx, origin);
    originCache.set(origin, { allowed, at: Date.now() });
    if (originCache.size > 5000) originCache.clear();
    return allowed;
  };

  app.addHook("onRequest", async (req: FastifyRequest) => {
    const origin = req.headers.origin;
    req.sdkAllowedOrigin = origin && (await registered(origin)) ? origin : null;
    const appHeader = req.headers[SDK_APP_HEADER];
    req.sdkEffectiveOrigin = origin ?? parseAppHeader(typeof appHeader === "string" ? appHeader : undefined) ?? undefined;
  });

  app.addHook("onSend", async (req: FastifyRequest, reply: FastifyReply) => {
    reply.header("Vary", "Origin");
    reply.header("Cache-Control", "no-store");
    if (req.sdkAllowedOrigin) reply.header("Access-Control-Allow-Origin", req.sdkAllowedOrigin);
  });

  app.options("/api/sdk/*", async (req, reply) => {
    if (req.sdkAllowedOrigin) {
      reply
        .header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        .header("Access-Control-Allow-Headers", `content-type, authorization, x-firstfive-sdk, ${SDK_APP_HEADER}`)
        .header("Access-Control-Max-Age", "600");
    }
    return reply.status(204).send();
  });

  const credentialKey = (req: FastifyRequest) => `sdk:${sha256(String(req.headers.authorization ?? req.ip)).slice(0, 24)}`;

  app.get(
    "/api/sdk/config",
    { config: { rateLimit: { max: 120, timeWindow: "1 minute" } } },
    async (req, reply) => {
      const q = z.object({ project_id: z.string().regex(/^ffp_[a-z0-9]{8,40}$/), sdk_version: z.string().max(40).optional() }).safeParse(req.query);
      if (!q.success) throw new AppError(400, "invalid_request", "project_id is required.");
      const { body, allowOrigin } = await getSdkConfig(ctx, q.data.project_id, req.sdkEffectiveOrigin, q.data.sdk_version);
      // CORS answers browsers only: an app identity is never echoed as an allowed origin.
      req.sdkAllowedOrigin = req.headers.origin ? allowOrigin : null;
      return reply.header("Cache-Control", "no-store").send(body);
    },
  );

  app.post("/api/sdk/exchange", { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } }, async (req) =>
    exchangeTicket(ctx, req.body, req.sdkEffectiveOrigin),
  );

  // Pairing codes are short, so the per-IP limit is tight; misses also count against the code itself.
  app.post("/api/sdk/pair", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (req) => pairTicket(ctx, req.body, req.sdkEffectiveOrigin));

  app.get("/api/sdk/session", { config: { rateLimit: { max: 120, timeWindow: "1 minute", keyGenerator: credentialKey } } }, async (req) => {
    const r = await resolveCredential(ctx, req.headers.authorization, req.sdkEffectiveOrigin);
    return getSessionState(ctx, r);
  });

  app.post(
    "/api/sdk/events",
    { bodyLimit: SDK_LIMITS.maxBodyBytes, config: { rateLimit: { max: 120, timeWindow: "1 minute", keyGenerator: credentialKey } } },
    async (req, reply) => {
      const r = await resolveCredential(ctx, req.headers.authorization, req.sdkEffectiveOrigin);
      const result = await ingestEvents(ctx, r, req.body);
      // deliver to PostHog right away instead of waiting for the sweep (free instances sleep)
      if (result.accepted.length) scheduleOutboxDispatch(ctx);
      return reply.status(result.rejected.length && !result.accepted.length && !result.duplicates.length ? 422 : 200).send(result);
    },
  );

  // Own scope: only this route accepts a raw audio body.
  await app.register(async (scoped) => {
    scoped.addContentTypeParser(/^audio\//, { parseAs: "buffer" }, (_req, body, done) => done(null, body));
    scoped.post(
      "/api/sdk/voice-notes",
      {
        bodyLimit: VOICE_LIMITS.maxBytes,
        config: { rateLimit: { max: 6, timeWindow: "1 minute", keyGenerator: credentialKey } },
        // after the rate limit, before the body is read
        preParsing: async (req: FastifyRequest) => {
          req.sdkCredential = await resolveCredential(ctx, req.headers.authorization, req.sdkEffectiveOrigin);
          assertVoiceAllowed(ctx, req.sdkCredential);
        },
      },
      async (req, reply) => {
        const r = req.sdkCredential!;
        assertVoiceAllowed(ctx, r);
        const q = z.object({ prompt_id: z.string().uuid() }).strict().safeParse(req.query);
        if (!q.success) throw new AppError(400, "invalid_request", "prompt_id is required.");
        const result = await storeVoiceNote(ctx, r, { promptId: q.data.prompt_id.toLowerCase(), contentType: req.headers["content-type"], body: req.body });
        scheduleOutboxDispatch(ctx);
        return reply.status(201).send(result);
      },
    );
  });

  app.post("/api/sdk/session/end", { config: { rateLimit: { max: 20, timeWindow: "1 minute", keyGenerator: credentialKey } } }, async (req): Promise<EndResponse> => {
    const r = await resolveCredential(ctx, req.headers.authorization, req.sdkEffectiveOrigin);
    if (r.credential.mode !== "live" || !r.session) throw new AppError(403, "credential_scope", "Not a live study credential.");
    const { reason, last_client_sequence } = EndRequestSchema.parse(req.body);
    // C3: give in-flight events (e.g. the goal click) a moment to land before finalising
    if (last_client_sequence !== undefined && r.session.status === "pending") {
      await waitForSequence(ctx, r.session.id, last_client_sequence, END_FLUSH_GRACE_MS);
    }
    const result = await endSession(ctx, r.session.id, reason, "sdk");
    return {
      session_status: result.status,
      final_reason: result.finalReason,
      feedback_url: result.feedbackTicket ? feedbackUrlFor(ctx.config.appUrl, r.session.study.publicId, result.feedbackTicket) : null,
    };
  });

  app.post("/api/sdk/setup/finish", async (req) => {
    const r = await resolveCredential(ctx, req.headers.authorization, req.sdkEffectiveOrigin);
    return finishSetup(ctx, r);
  });
}
