import type { FastifyInstance, FastifyRequest } from "fastify";
import type { AppContext } from "../context";
import { requireUser } from "../http";
import { AppError } from "../lib/errors";
import { SESSION_COOKIE } from "../services/auth";
import { createGuest, resetGuest } from "../services/demo";

export async function demoRoutes(app: FastifyInstance, ctx: AppContext) {
  // Starts (or keeps) a no-login demo workspace for this browser.
  app.post(
    "/api/demo/session",
    {
      config: {
        rateLimit: {
          max: ctx.config.DEMO_CREATIONS_PER_HOUR,
          timeWindow: "1 hour",
          // A visitor who already has a guest session only gets "existing" back, so never limit them.
          allowList: (req: FastifyRequest) => Boolean(req.user?.isGuest),
        },
      },
    },
    async (req, reply) => {
      if (req.user?.isGuest) return { status: "existing" as const };
      if (req.user) throw new AppError(409, "signed_in", "You're signed in to a builder account. Sign out to try the demo store.");
      const { token, expiresAt } = await createGuest(ctx, req.headers["user-agent"]);
      reply.setCookie(SESSION_COOKIE, token, { httpOnly: true, secure: ctx.config.secureCookies, sameSite: "lax", path: "/", expires: expiresAt });
      return reply.status(201).send({ status: "created" as const });
    },
  );

  app.post("/api/demo/reset", { preHandler: requireUser, config: { rateLimit: { max: ctx.config.DEMO_RESETS_PER_HOUR, timeWindow: "1 hour", keyGenerator: (req) => `reset:${req.user?.id ?? req.ip}` } } }, async (req) => {
    await resetGuest(ctx, req.user!);
    return { status: "reset" as const };
  });
}
