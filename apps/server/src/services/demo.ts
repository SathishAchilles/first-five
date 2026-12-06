/**
 * No-login demo: every visitor gets a throwaway guest account that owns its own
 * copy of the Skin & Co. sample store. Isolation comes from ordinary ownership
 * checks (a guest is just another owner); guests are refused anything that
 * touches money, real tracking, publishing, LLM spend, accounts or admin.
 */
import type { User } from "@prisma/client";
import type { AppContext } from "../context";
import { AppError } from "../lib/errors";
import { publicId } from "../lib/crypto";
import { createAuthSession } from "./auth";
import { seedDemoWorkspace } from "./demo-seed";

export const GUEST_EMAIL_DOMAIN = "demo.firstfive.invalid";
const SEED_TX_TIMEOUT_MS = 60_000;

export function guestTtlMs(ctx: AppContext) {
  return ctx.config.DEMO_GUEST_TTL_HOURS * 3_600_000;
}

export function demoModeError() {
  return new AppError(403, "demo_mode", "This isn't available in the demo. Sign in with a builder account to use it.");
}

export function assertNotGuest(user: Pick<User, "isGuest"> | null | undefined) {
  if (user?.isGuest) throw demoModeError();
}

/** Deletes guests past their expiry, then the longest-idle guests beyond the cap. */
export async function purgeGuests(ctx: AppContext, now = new Date()) {
  const expired = await ctx.db.user.deleteMany({ where: { isGuest: true, guestExpiresAt: { lt: now } } });
  let overCap = 0;
  const count = await ctx.db.user.count({ where: { isGuest: true } });
  const excess = count - ctx.config.DEMO_MAX_GUESTS;
  if (excess > 0) {
    const oldest = await ctx.db.user.findMany({ where: { isGuest: true }, orderBy: { guestExpiresAt: "asc" }, take: excess, select: { id: true } });
    overCap = (await ctx.db.user.deleteMany({ where: { id: { in: oldest.map((u) => u.id) } } })).count;
  }
  return { expired: expired.count, overCap };
}

export async function createGuest(ctx: AppContext, userAgent?: string) {
  const now = new Date();
  const count = await ctx.db.user.count({ where: { isGuest: true } });
  if (count >= ctx.config.DEMO_MAX_GUESTS) await purgeGuests(ctx, now);
  const user = await ctx.db.$transaction(
    async (tx) => {
      const guest = await tx.user.create({
        data: {
          email: `guest-${publicId("p", 20).toLowerCase()}@${GUEST_EMAIL_DOMAIN}`,
          name: "Demo visitor",
          passwordHash: "!unset",
          isGuest: true,
          guestExpiresAt: new Date(now.getTime() + guestTtlMs(ctx)),
        },
      });
      await tx.accessGrant.create({
        data: { userId: guest.id, planKey: "demo", source: "demo", studyCredits: 0, maxParticipantsPerStudy: 0 },
      });
      await seedDemoWorkspace(tx, guest.id, now);
      return guest;
    },
    { timeout: SEED_TX_TIMEOUT_MS, maxWait: 10_000 },
  );
  const session = await createAuthSession(ctx, user.id, userAgent);
  const expiresAt = new Date(now.getTime() + guestTtlMs(ctx));
  await ctx.db.authSession.updateMany({ where: { userId: user.id }, data: { expiresAt } });
  return { user, token: session.token, expiresAt };
}

/** Puts the guest's workspace back to the seeded state; the guest keeps their session. */
export async function resetGuest(ctx: AppContext, user: User) {
  if (!user.isGuest) throw new AppError(403, "not_demo", "Only demo workspaces can be reset.");
  await ctx.db.$transaction(
    async (tx) => {
      await tx.project.deleteMany({ where: { ownerId: user.id } });
      await seedDemoWorkspace(tx, user.id);
      await tx.user.update({ where: { id: user.id }, data: { guestExpiresAt: new Date(Date.now() + guestTtlMs(ctx)) } });
    },
    { timeout: SEED_TX_TIMEOUT_MS, maxWait: 10_000 },
  );
}

/** Paths a guest may never call, whatever the method. */
const GUEST_DENY_PREFIXES = ["/api/admin/", "/api/payments/", "/api/access/", "/api/internal/"];

/** [method, path pattern] pairs a guest may not call. */
const GUEST_DENY_ROUTES: [string, RegExp][] = [
  ["PATCH", /^\/api\/account$/],
  // Conversion tracking: guest activity never counts as real funnel activity.
  ["POST", /^\/api\/events$/],
  ["POST", /^\/api\/auth\/set-password$/],
  ["POST", /^\/api\/auth\/signup$/],
  ["POST", /^\/api\/reports\/[^/]+\/publish$/],
  ["POST", /^\/api\/projects\/[^/]+\/setup-sessions$/],
  ["POST", /^\/api\/projects\/[^/]+\/check-connection$/],
  ["POST", /^\/api\/studies\/[^/]+\/analyze$/],
  ["POST", /^\/api\/studies\/[^/]+\/launch$/],
  ["POST", /^\/api\/studies\/[^/]+\/resume$/],
  ["POST", /^\/api\/admin\/.*/],
];

export function guestDenied(method: string, url: string): boolean {
  const path = url.split("?")[0]!;
  if (GUEST_DENY_PREFIXES.some((p) => path.startsWith(p))) return true;
  return GUEST_DENY_ROUTES.some(([m, re]) => m === method && re.test(path));
}
