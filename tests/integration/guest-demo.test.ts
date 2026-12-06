import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SKIN_AND_CO } from "@firstfive/shared";
import { sha256 } from "../../apps/server/src/lib/crypto";
import { purgeGuests } from "../../apps/server/src/services/demo";
import { APP_URL, Client, createHarness, json, makeSuperadmin, resetDb, signupWithAccess, type Harness } from "../setup/harness";

let h: Harness;
beforeAll(async () => {
  h = await createHarness({ DEMO_CREATIONS_PER_HOUR: "1000" });
  await resetDb(h.db);
});
afterAll(async () => h.close());

async function guest() {
  const c = new Client(h.app);
  const res = await c.post("/api/demo/session");
  expect(res.statusCode).toBe(201);
  return c;
}

describe("guest demo workspace", () => {
  it("reports no session as 200 { me: null } rather than a 401", async () => {
    const res = await new Client(h.app).get("/api/auth/session");
    expect(res.statusCode).toBe(200);
    expect(json(res)).toEqual({ me: null });
  });

  it("starts a populated Skin & Co. workspace with no login, quickly", async () => {
    const started = Date.now();
    const c = await guest();
    const elapsed = Date.now() - started;
    expect(elapsed).toBeLessThan(5_000);
    const me = json((await c.get("/api/auth/me")));
    expect(me.user.isGuest).toBe(true);
    expect(me.entitlement.status).toBe("active");
    const projects = json((await c.get("/api/projects"))).projects;
    expect(projects).toHaveLength(1);
    expect(projects[0].name).toBe(SKIN_AND_CO.name);
    const [study] = json((await c.get(`/api/projects/${projects[0].id}/studies`))).studies;
    const dash = json((await c.get(`/api/studies/${study.id}/dashboard`)));
    expect(dash.metrics.attempts).toBe(SKIN_AND_CO.sessions.length);
    const reports = json((await c.get("/api/reports"))).reports;
    expect(reports[0].findingCount).toBe(SKIN_AND_CO.problems.length);
    const report = json((await c.get(`/api/reports/${reports[0].id}`)));
    const main = report.findings.find((f: { title: string }) => f.title === SKIN_AND_CO.mainProblem.title);
    expect(main.affectedCount).toBe(9);
    expect(main.quotes.length).toBeGreaterThanOrEqual(3);
  });

  it("keeps the same workspace when the session is reused", async () => {
    const c = await guest();
    const again = await c.post("/api/demo/session");
    expect(json(again).status).toBe("existing");
    expect(await h.db.user.count({ where: { isGuest: true } })).toBeGreaterThanOrEqual(2);
  });

  it("isolates guests from each other", async () => {
    const a = await guest();
    const b = await guest();
    const [pa] = json((await a.get("/api/projects"))).projects;
    const [pb] = json((await b.get("/api/projects"))).projects;
    expect(pa.id).not.toBe(pb.id);
    expect((await a.get(`/api/projects/${pb.id}`)).statusCode).toBe(404);
    const [sb] = json((await b.get(`/api/projects/${pb.id}/studies`))).studies;
    expect((await a.get(`/api/studies/${sb.id}/dashboard`)).statusCode).toBe(404);
    const [rb] = json((await b.get("/api/reports"))).reports;
    expect((await a.get(`/api/reports/${rb.id}`)).statusCode).toBe(404);
  });

  it("refuses consequential actions with a demo-mode error", async () => {
    const c = await guest();
    const [p] = json((await c.get("/api/projects"))).projects;
    const [s] = json((await c.get(`/api/projects/${p.id}/studies`))).studies;
    const [r] = json((await c.get("/api/reports"))).reports;
    const denied: [string, string][] = [
      ["GET", "/api/admin/overview"],
      ["GET", "/api/admin/clients"],
      ["POST", "/api/payments/checkout"],
      ["POST", "/api/access/redeem"],
      ["PATCH", "/api/account"],
      ["POST", `/api/reports/${r.id}/publish`],
      ["POST", `/api/projects/${p.id}/setup-sessions`],
      ["POST", `/api/studies/${s.id}/analyze`],
      ["POST", `/api/studies/${s.id}/launch`],
      ["POST", "/api/events"],
    ];
    for (const [method, url] of denied) {
      const res = await c.req(method as "GET", url, method === "GET" ? undefined : {});
      expect(res.statusCode, `${method} ${url}`).toBe(403);
      expect(json(res).error.code, `${method} ${url}`).toBe("demo_mode");
    }
    expect(await h.db.report.count({ where: { id: r.id, status: "published" } })).toBe(0);
  });

  it("rejects SDK traffic for a sample store", async () => {
    const c = await guest();
    const [p] = json((await c.get("/api/projects"))).projects;
    await h.db.sdkCredential.create({
      data: { projectId: p.id, mode: "setup", tokenHash: sha256("guest-credential"), origin: SKIN_AND_CO.websiteUrl, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    const res = await h.app.inject({ method: "GET", url: "/api/sdk/session", headers: { authorization: "Bearer guest-credential", origin: SKIN_AND_CO.websiteUrl } });
    expect(res.statusCode).toBe(403);
    // Also for a non-sample project a guest owns.
    await h.db.project.update({ where: { id: p.id }, data: { isSample: false } });
    const again = await h.app.inject({ method: "GET", url: "/api/sdk/session", headers: { authorization: "Bearer guest-credential", origin: SKIN_AND_CO.websiteUrl } });
    expect(again.statusCode).toBe(403);
  });

  it("resets the workspace to the seeded state", async () => {
    const c = await guest();
    const [p] = json((await c.get("/api/projects"))).projects;
    await h.db.opportunity.updateMany({ where: { projectId: p.id }, data: { title: "Edited by guest" } });
    const res = await c.post("/api/demo/reset");
    expect(res.statusCode).toBe(200);
    const [p2] = json((await c.get("/api/projects"))).projects;
    expect(p2.id).not.toBe(p.id);
    expect(await h.db.opportunity.count({ where: { projectId: p2.id, title: "Edited by guest" } })).toBe(0);
    expect(await h.db.opportunity.count({ where: { projectId: p2.id } })).toBe(SKIN_AND_CO.opportunities.length);
    expect(json((await c.get("/api/auth/me"))).user.isGuest).toBe(true);
  });

  it("purges expired guests only", async () => {
    const c = await guest();
    const me = json((await c.get("/api/auth/me")));
    await h.db.user.update({ where: { id: me.user.id }, data: { guestExpiresAt: new Date(Date.now() - 1000) } });
    const before = await h.db.user.count({ where: { isGuest: true } });
    const result = await purgeGuests(h.ctx);
    expect(result.expired).toBe(1);
    expect(await h.db.user.count({ where: { isGuest: true } })).toBe(before - 1);
    expect(await h.db.project.count({ where: { ownerId: me.user.id } })).toBe(0);
    expect((await c.get("/api/projects")).statusCode).toBe(401);
  });

  it("keeps guests out of admin reporting, and real accounts keep working", async () => {
    const admin = await signupWithAccess(h, { extra: { email: "ops@example.com" } });
    await makeSuperadmin(h.db, "ops@example.com");
    const clients = json((await admin.client.get("/api/admin/clients")));
    expect(clients.clients.every((r: { email: string }) => !r.email.endsWith("demo.firstfive.invalid"))).toBe(true);
    const overview = json((await admin.client.get("/api/admin/overview")));
    expect(JSON.stringify(overview)).not.toContain("demo.firstfive.invalid");
    const guestIds = (await h.db.user.findMany({ where: { isGuest: true }, select: { id: true } })).map((u) => u.id);
    expect(await h.db.conversionEvent.count({ where: { userId: { in: guestIds } } })).toBe(0);
    // A signed-in builder can't start a demo on top of their account.
    expect((await admin.client.post("/api/demo/session")).statusCode).toBe(409);
    // Logging in from a guest browser switches to the real account.
    const c = await guest();
    const login = await c.post("/api/auth/login", { email: "ops@example.com", password: "correct-horse-battery" });
    expect(login.statusCode).toBe(200);
    expect(json((await c.get("/api/auth/me"))).user.isGuest).toBe(false);
  });
});

describe("guest creation rate limit", () => {
  it("refuses more creations per address than the hourly limit", async () => {
    const limited = await createHarness({ DEMO_CREATIONS_PER_HOUR: "2" });
    try {
      for (let i = 0; i < 2; i++) expect((await new Client(limited.app).post("/api/demo/session")).statusCode).toBe(201);
      const third = await new Client(limited.app).post("/api/demo/session");
      expect(third.statusCode).toBe(429);
    } finally {
      await limited.close();
    }
  });
});

void APP_URL;
