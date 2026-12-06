import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SKIN_AND_CO } from "@firstfive/shared";
import { sha256 } from "../../apps/server/src/lib/crypto";
import { purgeGuests } from "../../apps/server/src/services/demo";
import type { UxDirectorProvider } from "../../apps/server/src/integrations/ux-director";
import type { ModelRequest } from "../../apps/server/src/ux-director/model";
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
      expect(json(third).error.code).toBe("demo_rate_limited");
    } finally {
      await limited.close();
    }
  });

  it("never limits a visitor who already has a guest session", async () => {
    const limited = await createHarness({ DEMO_CREATIONS_PER_HOUR: "1" });
    try {
      const c = new Client(limited.app);
      expect((await c.post("/api/demo/session")).statusCode).toBe(201);
      for (let i = 0; i < 3; i++) {
        const again = await c.post("/api/demo/session");
        expect(again.statusCode).toBe(200);
        expect(json(again).status).toBe("existing");
      }
      expect((await new Client(limited.app).post("/api/demo/session")).statusCode).toBe(429);
    } finally {
      await limited.close();
    }
  });
});

describe("demo data and AI", () => {
  const original = () => h.ctx.providers.uxDirector;
  let saved: UxDirectorProvider;
  let calls: ModelRequest<never>[] = [];
  let answer: (req: ModelRequest<never>) => unknown = () => {
    throw new Error("no stub answer");
  };
  const usage = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, duration_ms: 1, calls: 1 };
  function useStubModel() {
    saved = original();
    const stub: UxDirectorProvider = {
      ...saved,
      name: "ux_director",
      configured: true,
      implemented: true,
      model: {
        call: async (req) => {
          calls.push(req as never);
          return { output: answer(req as never) as never, usage, model: "stub-model" };
        },
      } as never,
    };
    (h.ctx.providers as { uxDirector: UxDirectorProvider }).uxDirector = stub;
  }
  const restore = () => {
    if (saved) (h.ctx.providers as { uxDirector: UxDirectorProvider }).uxDirector = saved;
    calls = [];
  };

  async function sample(c: Client) {
    const [p] = json((await c.get("/api/projects"))).projects;
    const opps = json((await c.get(`/api/projects/${p.id}/opportunities`))).opportunities as { id: string; title: string; status: string }[];
    return { project: p, opps, main: opps.find((o) => o.title === SKIN_AND_CO.opportunities[0]!.title)! };
  }

  it("seeds after-visit answers that differ from the in-page answer, and claims no SDK traffic", async () => {
    const c = await guest();
    const { project } = await sample(c);
    const fb = json((await c.get(`/api/projects/${project.id}/feedback`)));
    const bySession = new Map<string, { inTask?: string; after?: string }>();
    for (const i of fb.items as { sessionId: string; kind: string; answer: string }[]) {
      const e = bySession.get(i.sessionId) ?? {};
      if (i.kind === "in_task") e.inTask = i.answer;
      else e.after = i.answer;
      bySession.set(i.sessionId, e);
    }
    const both = [...bySession.values()].filter((e) => e.inTask && e.after);
    expect(both.length).toBeGreaterThan(10);
    for (const e of both) expect(e.after).not.toBe(e.inTask);
    expect(fb.items.some((i: { answer: string }) => i.answer === "Easy, found what I needed.")).toBe(true);
    const detail = json((await c.get(`/api/projects/${project.id}`)));
    expect(detail.isSample).toBe(true);
    expect(detail.lastSdkVersion).toBeNull();
    expect(detail.lastConfigPingAt).toBeNull();
  });

  it("lists fixed and dismissed opportunities after the open ones", async () => {
    const c = await guest();
    const { opps } = await sample(c);
    const closed = (s: string) => s === "fixed" || s === "dismissed";
    const firstClosed = opps.findIndex((o) => closed(o.status));
    expect(firstClosed).toBeGreaterThan(0);
    expect(opps.slice(firstClosed).every((o) => closed(o.status))).toBe(true);
  });

  it("defaults a guest plan to the seeded experiment's metric and sample size", async () => {
    const c = await guest();
    const { project, main } = await sample(c);
    const res = await c.post(`/api/projects/${project.id}/experiments`, { opportunityId: main.id });
    expect(res.statusCode).toBe(201);
    const e = json(res);
    const seeded = SKIN_AND_CO.headlineExperiment;
    expect(e.primaryMetric).toBe(seeded.primaryMetric);
    expect(e.secondaryMetrics).toEqual(seeded.secondaryMetrics);
    expect(e.minSamplePerVariant).toBe(2_000);
    // No model in the harness: the seeded hypothesis, labelled as demo.
    expect(e.hypothesisSource).toBe("demo");
    expect(e.hypothesis).toBe(seeded.hypothesis);
  });

  it("explains an opportunity from its own evidence with the template when no model is set", async () => {
    const c = await guest();
    expect(json((await c.get("/api/auth/session"))).me.aiAvailable).toBe(false);
    const { main } = await sample(c);
    const res = await c.post(`/api/opportunities/${main.id}/explain`, {});
    expect(res.statusCode).toBe(200);
    const body = json(res);
    expect(body.source).toBe("template");
    expect(body.model).toBeUndefined();
    expect(body.text).toContain("9 of 40 shoppers");
    expect(body.text).toContain("fragrance-free");
    expect(body.text).not.toMatch(/[—–]/);
    expect(body.text.split("\n\n")).toHaveLength(5);
    // Owner-scoped: another guest can't read it.
    expect((await (await guest()).post(`/api/opportunities/${main.id}/explain`, {})).statusCode).toBe(404);
  });

  it("gives guests real model output within a per-guest budget, then falls back", async () => {
    useStubModel();
    try {
      const c = await guest();
      expect(json((await c.get("/api/auth/session"))).me.aiAvailable).toBe(true);
      const { project, main } = await sample(c);
      answer = () => ({
        what_we_saw: "9 of 40 sensitive-skin shoppers opened the ingredients twice and left.",
        what_shoppers_said: "They asked whether it is fragrance-free.",
        possible_reason: "The fragrance-free note is likely hard to find.",
        why_this_action_fits: "The answer exists, so making it visible is a small page change.",
        what_would_make_it_more_certain: "Test the change against the original.",
      });
      const first = json((await c.post(`/api/opportunities/${main.id}/explain`, {})));
      expect(first).toMatchObject({ source: "ai", model: "stub-model" });
      expect(first.text).toContain("What we saw: 9 of 40");
      const sent = calls[0]!;
      expect(sent.timeoutMs).toBe(25_000);
      expect(sent.system).toMatch(/Never invent numbers/);
      const ev = JSON.parse(sent.input.replace(/^<evidence>|<\/evidence>$/g, ""));
      expect(ev).toMatchObject({ affected_shoppers: 9, out_of_shoppers: 40, suggested_change: SKIN_AND_CO.opportunities[0]!.suggestion, recommended_action: "Improve the page" });
      expect(ev.verbatim_quotes.length).toBeGreaterThan(0);
      expect(ev.verbatim_quotes.length).toBeLessThanOrEqual(5);

      // A number that isn't in the evidence is never shown.
      answer = () => ({ what_we_saw: "Conversion would rise by 37%.", what_shoppers_said: "They asked.", possible_reason: "Hard to find.", why_this_action_fits: "Small change.", what_would_make_it_more_certain: "Test it." });
      expect(json((await c.post(`/api/opportunities/${main.id}/explain`, {}))).source).toBe("template");

      // Hypothesis drafts use the model and are labelled ux_director.
      answer = () => ({ hypothesis: "If we show the fragrance-free note next to Add to cart, then purchase conversion will go up because 9 of 40 shoppers looked for it and left." });
      const draft = json((await c.post(`/api/projects/${project.id}/experiments`, { opportunityId: main.id })));
      expect(draft.hypothesisSource).toBe("ux_director");
      expect(draft.minSamplePerVariant).toBe(2_000);
      // A model failure falls back to the seeded draft.
      answer = () => {
        throw new Error("boom");
      };
      expect(json((await c.post(`/api/projects/${project.id}/experiments`, { opportunityId: main.id }))).hypothesisSource).toBe("demo");

      // Budget: explanations stop calling the model after the per-guest limit.
      answer = () => ({ what_we_saw: "Shoppers left.", what_shoppers_said: "They asked.", possible_reason: "Hard to find.", why_this_action_fits: "Small change.", what_would_make_it_more_certain: "Test it." });
      const limit = h.ctx.config.DEMO_AI_CALLS_PER_GUEST;
      const results: string[] = [];
      for (let i = 0; i < limit; i++) results.push(json((await c.post(`/api/opportunities/${main.id}/explain`, {}))).source);
      expect(results.filter((s) => s === "ai").length).toBe(limit - 2);
      expect(results.at(-1)).toBe("template");
      const before = calls.length;
      await c.post(`/api/opportunities/${main.id}/explain`, {});
      expect(calls.length).toBe(before);

      // Drafts have their own budget, counted from AI-drafted experiments.
      answer = () => ({ hypothesis: "If we show the note, then purchase conversion will go up because shoppers looked for it." });
      const sources: string[] = [];
      for (let i = 0; i < limit; i++) sources.push(json((await c.post(`/api/projects/${project.id}/experiments`, { opportunityId: main.id }))).hypothesisSource);
      expect(sources.filter((s) => s === "ux_director").length).toBe(limit - 1);
      expect(sources.at(-1)).toBe("demo");
    } finally {
      restore();
    }
  });
});

void APP_URL;
