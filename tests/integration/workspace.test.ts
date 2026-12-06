import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CONTEXTUAL_QUESTION, VELORA } from "@firstfive/shared";
import { IN_TASK_QUESTION } from "../../apps/server/src/services/prompts";
import { Client, createHarness, json, resetDb, signupWithAccess, type Harness } from "../setup/harness";

let h: Harness;
beforeAll(async () => {
  h = await createHarness({ DEMO_CREATIONS_PER_HOUR: "1000" });
  await resetDb(h.db);
});
afterAll(async () => h.close());

async function guestProject() {
  const c = new Client(h.app);
  expect((await c.post("/api/demo/session")).statusCode).toBe(201);
  const [p] = json(await c.get("/api/projects")).projects;
  return { c, p };
}

describe("ecommerce workspace (VELORA sample store)", () => {
  it("returns acquisition in the sample store's currency (USD)", async () => {
    const { c, p } = await guestProject();
    const a = json(await c.get(`/api/projects/${p.id}/acquisition`));
    expect(a.project.currency).toBe("USD");
    expect(a.totals.visitors).toBeGreaterThan(0);
  });

  it("lists customer feedback with session, channel and step, owner-scoped", async () => {
    const { c, p } = await guestProject();
    const res = await c.get(`/api/projects/${p.id}/feedback`);
    expect(res.statusCode).toBe(200);
    const body = json(res);
    expect(body.inTaskQuestion).toBe(CONTEXTUAL_QUESTION);
    const inTask = body.items.filter((i: { kind: string }) => i.kind === "in_task");
    const after = body.items.filter((i: { kind: string }) => i.kind === "after_task");
    expect(inTask.length).toBeGreaterThan(0);
    expect(after.length).toBeGreaterThan(0);
    const fragrance = inTask.find((i: { answer: string }) => /fragrance-free/i.test(i.answer));
    expect(fragrance).toMatchObject({ question: CONTEXTUAL_QUESTION, channel: "Organic search" });
    expect(fragrance.sessionId).toBeTruthy();
    expect(fragrance.step).toBeTruthy();
    // After-task answers are open text only, never the bare ease score.
    expect(after.every((i: { answer: string }) => !/^\d$/.test(i.answer))).toBe(true);

    const other = await guestProject();
    expect((await other.c.get(`/api/projects/${p.id}/feedback`)).statusCode).toBe(404);
    expect((await new Client(h.app).get(`/api/projects/${p.id}/feedback`)).statusCode).toBe(401);
  });

  it("labels in-task answers with the SDK's question for real stores", async () => {
    const { client: c } = await signupWithAccess(h);
    const created = await c.post("/api/projects", { name: "Real store", websiteUrl: "https://real-store.example.com" });
    expect(created.statusCode).toBe(201);
    const body = json(await c.get(`/api/projects/${json(created).id}/feedback`));
    expect(body.inTaskQuestion).toBe(IN_TASK_QUESTION);
    expect(body.items).toEqual([]);
  });

  it("shows the ingredient opportunity as 9 of 40 sessions with a recommended action", async () => {
    const { c, p } = await guestProject();
    const opps = json(await c.get(`/api/projects/${p.id}/opportunities`)).opportunities;
    expect(opps).toHaveLength(VELORA.opportunities.length);
    const main = opps.find((o: { title: string }) => o.title === "Make verified ingredient information easier to find");
    expect(main).toMatchObject({ affectedCount: 9, totalSessions: 40, action: "improve_page" });
    const ads = opps.find((o: { action: string }) => o.action === "review_ads");
    const patched = await c.patch(`/api/opportunities/${ads.id}`, { action: "keep_investigating" });
    expect(json(patched).action).toBe("keep_investigating");
  });

  it("seeds three approved experiments with inconclusive, positive and negative outcomes", async () => {
    const { c, p } = await guestProject();
    const exps = json(await c.get(`/api/projects/${p.id}/experiments`)).experiments;
    expect(exps).toHaveLength(3);
    expect(exps.map((e: { outcome: string }) => e.outcome).sort()).toEqual(["inconclusive", "negative", "positive"]);
    const running = exps.find((e: { status: string }) => e.status === "running");
    expect(running.outcome).toBe("inconclusive");
    expect(running.approvedAt).toBeTruthy();
    const primary = running.results.find((r: { primary: boolean }) => r.primary);
    expect(primary.original).toEqual({ visitors: 1000, conversions: 24 });
    expect(primary.variant).toEqual({ visitors: 1000, conversions: 30 });
  });
});
