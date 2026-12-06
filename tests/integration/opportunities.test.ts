import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connectedProject, createHarness, finishAttempt, json, launchedStudy, resetDb, signupWithAccess, type Harness } from "../setup/harness";

let h: Harness;
let owner: Awaited<ReturnType<typeof signupWithAccess>>;
let project: { id: string; publicId: string };
let study: { id: string; publicId: string };
let sessions: string[] = [];
let reportId: string;

beforeAll(async () => {
  h = await createHarness();
  await resetDb(h.db);
  owner = await signupWithAccess(h, { studyCredits: 1, participantCap: 5 });
  project = (await connectedProject(h.app, owner.client)).project;
  study = await launchedStudy(h.app, owner.client, project.id);
  for (let i = 0; i < 4; i++) sessions.push(await finishAttempt(h, project, study, i === 0));
  reportId = json(await owner.client.post(`/api/studies/${study.id}/reports`)).id;
  const add = (body: Record<string, unknown>) => owner.client.post(`/api/reports/${reportId}/findings`, body);
  expect((await add({ title: "Pricing checked before signup", observed: "3 participants opened /pricing and left at checkout.", evidenceStrength: "supported", suggestion: "Show the price on the signup page.", supportingSessionIds: sessions.slice(1) })).statusCode).toBe(200);
  expect((await add({ title: "Button label unclear", observed: "1 participant hesitated on the product page.", evidenceStrength: "limited", suggestion: "Rename the button to Create account.", supportingSessionIds: [sessions[1]] })).statusCode).toBe(200);
  expect((await add({ title: "Slow page", observed: "One participant mentioned speed.", evidenceStrength: "inconclusive", supportingSessionIds: [sessions[2]] })).statusCode).toBe(200);
});
afterAll(async () => h.close());

const list = async () => json(await owner.client.get(`/api/projects/${project.id}/opportunities`)).opportunities as Array<Record<string, any>>;

async function approve() {
  expect((await owner.client.post(`/api/reports/${reportId}/request-review`)).statusCode).toBe(200);
  const r = await owner.client.post(`/api/reports/${reportId}/review`, { decision: "approved" });
  expect(r.statusCode, r.body).toBe(200);
}

describe("opportunities", () => {
  it("are created on approval only for findings with a suggestion", async () => {
    expect(await list()).toHaveLength(0);
    await approve();
    const items = await list();
    expect(items).toHaveLength(2);
    const top = items[0]!;
    expect(top.rank).toBe(1);
    expect(top.problem).toBe("Pricing checked before signup");
    expect(top.affectedCount).toBe(3);
    expect(top.totalSessions).toBe(4);
    expect(top.impact).toBe("high");
    expect(top.supportingSessions).toHaveLength(3);
    expect(JSON.stringify(top)).not.toMatch(/revenue|₹/i);
  });

  it("orders by the score and re-ranks when effort changes", async () => {
    const [a, b] = await list();
    expect(a!.priority.score).toBeGreaterThan(b!.priority.score);
    // A: 75% reach, low impact, high effort → 75 × 1 × 1 ÷ 3 = 25. B: 25% reach, high impact, medium effort, limited → 25 × 3 × 0.8 ÷ 2 = 30.
    const res = await owner.client.patch(`/api/opportunities/${a!.id}`, { effort: "high", impact: "low" });
    expect(res.statusCode).toBe(200);
    expect(json(res).priority.score).toBe(25);
    expect(json(await owner.client.patch(`/api/opportunities/${b!.id}`, { impact: "high" })).priority.score).toBe(30);
    const after = await list();
    expect(after[0]!.id).toBe(b!.id);
  });

  it("does not duplicate on re-approval and keeps owner-edited ratings", async () => {
    const before = await list();
    expect((await owner.client.post(`/api/reports/${reportId}/reopen`)).statusCode).toBe(200);
    await approve();
    const after = await list();
    expect(after).toHaveLength(before.length);
    const edited = after.find((o) => o.problem === "Pricing checked before signup")!;
    expect(edited.effort).toBe("high");
    expect(edited.impact).toBe("low");
  });

  it("lets the owner add one by hand and move it through statuses", async () => {
    const res = await owner.client.post(`/api/projects/${project.id}/opportunities`, { title: "Show delivery costs earlier", problem: "Delivery surprises shoppers at checkout" });
    expect(res.statusCode).toBe(201);
    const o = json(res);
    expect(o.ownerAdded).toBe(true);
    expect(o.affectedCount).toBe(0);
    for (const status of ["planned", "testing", "fixed", "dismissed", "open"]) {
      expect(json(await owner.client.patch(`/api/opportunities/${o.id}`, { status })).status).toBe(status);
    }
    expect((await owner.client.patch(`/api/opportunities/${o.id}`, { status: "shipped" })).statusCode).toBe(400);
  });

  it("is private to the owner", async () => {
    const other = await signupWithAccess(h);
    const [o] = await list();
    expect((await other.client.get(`/api/projects/${project.id}/opportunities`)).statusCode).toBe(404);
    expect((await other.client.patch(`/api/opportunities/${o!.id}`, { status: "fixed" })).statusCode).toBe(404);
  });
});
