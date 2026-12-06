import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SKIN_AND_CO } from "@firstfive/shared";
import { Client, createHarness, json, resetDb, signupWithAccess, type Harness } from "../setup/harness";

let h: Harness;
let owner: Awaited<ReturnType<typeof signupWithAccess>>;
let projectId: string;
let oppId: string;

beforeAll(async () => {
  h = await createHarness({ DEMO_CREATIONS_PER_HOUR: "1000" });
  await resetDb(h.db);
  owner = await signupWithAccess(h);
  projectId = json(await owner.client.post("/api/projects", { name: "Store", websiteUrl: "https://store.example.com" })).id;
  oppId = json(await owner.client.post(`/api/projects/${projectId}/opportunities`, { title: "Show delivery costs earlier", problem: "Shoppers are surprised by delivery at checkout" })).id;
});
afterAll(async () => h.close());

const create = async () => json(await owner.client.post(`/api/projects/${projectId}/experiments`, { opportunityId: oppId }));

describe("experiments", () => {
  it("prefills from an opportunity with an editable, labelled hypothesis", async () => {
    const e = await create();
    expect(e.status).toBe("draft");
    expect(e.opportunity.id).toBe(oppId);
    expect(e.hypothesisSource).toBe("template");
    expect(e.hypothesis).toMatch(/^If we .+, then .+ will go up because .+\.$/);
    expect(e.primaryMetric).toBe("purchase_conversion");
    expect(e.results.every((r: { comparison: unknown }) => r.comparison === null)).toBe(true);
    expect(e.outcome).toBeNull();
    const edited = json(await owner.client.patch(`/api/experiments/${e.id}`, { hypothesis: "If we show delivery on the product page, then purchase conversion will go up because shoppers said so." }));
    expect(edited.hypothesisSource).toBe("owner");
  });

  it("refuses approval without a primary metric", async () => {
    const e = await create();
    await owner.client.patch(`/api/experiments/${e.id}`, { primaryMetric: null });
    const res = await owner.client.post(`/api/experiments/${e.id}/approve`);
    expect(res.statusCode).toBe(422);
    expect(json(res).error.fields.primaryMetric).toBeTruthy();
  });

  it("locks the design once approved and records who approved", async () => {
    const e = await create();
    const approved = json(await owner.client.post(`/api/experiments/${e.id}/approve`));
    expect(approved.status).toBe("approved");
    expect(approved.approvedAt).toBeTruthy();
    expect(approved.handoff.checklist.join(" ")).toContain("First Five doesn't edit your website");
    expect(approved.handoff.assistantPrompt).toContain(approved.hypothesis);
    json(await owner.client.post(`/api/experiments/${e.id}/start`));
    const res = await owner.client.patch(`/api/experiments/${e.id}`, { primaryMetric: "add_to_cart_rate" });
    expect(res.statusCode).toBe(409);
    expect(json(await owner.client.get(`/api/experiments/${e.id}`)).primaryMetric).toBe("purchase_conversion");
    expect((await h.db.opportunity.findUniqueOrThrow({ where: { id: oppId } })).status).toBe("testing");
  });

  it("refuses non-owners", async () => {
    const e = await create();
    const other = await signupWithAccess(h);
    expect((await other.client.post(`/api/experiments/${e.id}/approve`)).statusCode).toBe(404);
    expect((await other.client.get(`/api/experiments/${e.id}`)).statusCode).toBe(404);
  });

  it("refuses conversions above visitors", async () => {
    const e = await create();
    await owner.client.post(`/api/experiments/${e.id}/approve`);
    const res = await owner.client.post(`/api/experiments/${e.id}/results`, { metric: "purchase_conversion", original: { visitors: 200, conversions: 300 }, variant: { visitors: 200, conversions: 10 } });
    expect(res.statusCode).toBe(400);
    const v = await h.db.experimentVariant.findMany({ where: { experimentId: e.id } });
    expect(v.every((x) => JSON.stringify(x.results) === "{}")).toBe(true);
  });

  it.each(SKIN_AND_CO.experiments.map((x) => [x.key, x] as const))("computes the %s outcome from recorded counts", async (_k, seeded) => {
    const e = json(await owner.client.post(`/api/projects/${projectId}/experiments`, { name: seeded.name, hypothesis: seeded.hypothesis, changeDescription: seeded.changeDescription, primaryMetric: seeded.primaryMetric, minSamplePerVariant: seeded.minSamplePerVariant }));
    await owner.client.post(`/api/experiments/${e.id}/approve`);
    const [o, v] = seeded.variants;
    const r = json(await owner.client.post(`/api/experiments/${e.id}/results`, { metric: seeded.primaryMetric, original: o!.results[seeded.primaryMetric], variant: v!.results[seeded.primaryMetric] }));
    expect(r.status).toBe("running");
    const expected = { exp_ingredients: "inconclusive", exp_delivery: "positive", exp_popup: "negative" }[seeded.key];
    expect(r.outcome).toBe(expected);
  });

  it("requires a decision and learning, then updates the opportunity", async () => {
    const e = await create();
    await owner.client.post(`/api/experiments/${e.id}/approve`);
    await owner.client.post(`/api/experiments/${e.id}/results`, { metric: "purchase_conversion", original: { visitors: 10_000, conversions: 180 }, variant: { visitors: 10_000, conversions: 130 } });
    expect((await owner.client.post(`/api/experiments/${e.id}/complete`, { decision: "do_not_ship" })).statusCode).toBe(400);
    const done = json(await owner.client.post(`/api/experiments/${e.id}/complete`, { decision: "do_not_ship", learning: "Showing it up front lowered purchases." }));
    expect(done.status).toBe("completed");
    expect(done.outcome).toBe("negative");
    const opp = await h.db.opportunity.findUniqueOrThrow({ where: { id: oppId } });
    expect(opp.status).toBe("open");
    expect(opp.learning).toBe("Showing it up front lowered purchases.");
  });

  it("can't complete without results", async () => {
    const e = await create();
    await owner.client.post(`/api/experiments/${e.id}/approve`);
    await owner.client.post(`/api/experiments/${e.id}/start`);
    expect((await owner.client.post(`/api/experiments/${e.id}/complete`, { decision: "ship", learning: "x y z" })).statusCode).toBe(422);
  });

  it("gives guests the sample draft without calling a model, and labels seeded results simulated", async () => {
    const g = new Client(h.app);
    expect((await g.post("/api/demo/session")).statusCode).toBe(201);
    const [p] = json(await g.get("/api/projects")).projects;
    const list = json(await g.get(`/api/projects/${p.id}/experiments`)).experiments;
    expect(list).toHaveLength(3);
    expect(list.every((x: { isSimulated: boolean }) => x.isSimulated)).toBe(true);
    expect(list.map((x: { outcome: string }) => x.outcome).sort()).toEqual(["inconclusive", "negative", "positive"]);
    const opps = json(await g.get(`/api/projects/${p.id}/opportunities`)).opportunities;
    const reviews = opps.find((o: { title: string }) => o.title === "Make verified ingredient information easier to find");
    const created = json(await g.post(`/api/projects/${p.id}/experiments`, { opportunityId: reviews.id }));
    expect(created.hypothesisSource).toBe("demo");
    expect(created.hypothesis).toBe(SKIN_AND_CO.headlineExperiment.hypothesis);
    expect(created.outcome).toBeNull();
    expect(created.isSimulated).toBe(false);
  });
});
