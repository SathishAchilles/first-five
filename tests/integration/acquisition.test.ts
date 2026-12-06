import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client, connectedProject, createHarness, json, launchedStudy, resetDb, signupWithAccess, type Harness } from "../setup/harness";

let h: Harness;
let owner: Awaited<ReturnType<typeof signupWithAccess>>;
let project: { id: string; publicId: string };
let study: { id: string; publicId: string };

beforeAll(async () => {
  h = await createHarness();
  await resetDb(h.db);
  owner = await signupWithAccess(h, { studyCredits: 2, participantCap: 10 });
  project = (await connectedProject(h.app, owner.client)).project;
  study = await launchedStudy(h.app, owner.client, project.id, { participantLimit: 10 });
});
afterAll(async () => h.close());

async function start(acquisition?: unknown) {
  const p = new Client(h.app);
  const res = await p.post(`/api/public/studies/${study.publicId}/attempts`, { consent: true, ...(acquisition ? { acquisition } : {}) });
  expect(res.statusCode, res.body).toBe(201);
  return h.db.studySession.findFirstOrThrow({ where: { publicId: json(res).sessionId } });
}

const CSV = [
  "date,channel,visitors,orders,revenue,spend",
  "2026-11-01,instagram_ads,1000,15,15750,6000",
  "2026-11-01,organic_search,500,12,12600,",
  "2026-11-02,Google Ads,800,18,18900,4000",
].join("\n");

describe("acquisition", () => {
  it("records the channel and UTM tags from a tagged study link", async () => {
    const s = await start({ utmSource: "instagram", utmMedium: "paid_social", utmCampaign: "vitc_launch", hasFbclid: true, referrerDomain: "instagram.com" });
    expect(s).toMatchObject({ acquisitionChannel: "instagram_ads", utmSource: "instagram", utmMedium: "paid_social", utmCampaign: "vitc_launch", hasFbclid: true, referrerDomain: "instagram.com" });
  });

  it("keeps only the referrer's domain and classifies organic Google", async () => {
    const s = await start({ referrerDomain: "google.com" });
    expect(s.acquisitionChannel).toBe("organic_search");
    const bad = await new Client(h.app).post(`/api/public/studies/${study.publicId}/attempts`, {
      consent: true,
      acquisition: { referrerDomain: "https://www.google.com/search?q=vitamin+c" },
    });
    expect(bad.statusCode).toBe(400);
  });

  it("treats a link with no signals as direct", async () => {
    expect((await start()).acquisitionChannel).toBe("direct");
  });

  it("imports a valid CSV and reports channels with their counts", async () => {
    const res = await owner.client.post(`/api/projects/${project.id}/channel-performance`, { csv: CSV });
    expect(res.statusCode, res.body).toBe(200);
    expect(json(res)).toEqual({ imported: 3, replaced: 0 });
    const a = json(await owner.client.get(`/api/projects/${project.id}/acquisition`));
    expect(a.totals.visitors).toBe(2300);
    expect(a.totals.orders).toBe(45);
    const ig = a.channels.find((c: { channel: string }) => c.channel === "instagram_ads");
    expect(ig.conversion).toMatchObject({ numerator: 15, denominator: 1000, exact: 1.5 });
    expect(ig.spend).toBe(6000);
    expect(a.channels.find((c: { channel: string }) => c.channel === "google_ads").visitors).toBe(800);
    expect(a.integrations.find((i: { key: string }) => i.key === "meta_ads").status).toBe("planned");
    expect(a.integrations.find((i: { key: string }) => i.key === "google_ads").status).toBe("planned");
  });

  it("rejects a bad CSV with line numbers and saves nothing", async () => {
    const before = await h.db.channelPerformance.count();
    const res = await owner.client.post(`/api/projects/${project.id}/channel-performance`, {
      csv: "date,channel,visitors,orders,revenue\n2026-11-05,instagram_ads,100,5,500\n2026-11-05,meta_ads,-3,0,0\n2026-11-06,direct,10,20,100",
    });
    expect(res.statusCode).toBe(400);
    const body = json(res);
    expect(body.error.code).toBe("csv_invalid");
    expect(body.error.fields.lines).toContain("Line 3");
    expect(body.error.fields.lines).toContain("Line 4");
    expect(await h.db.channelPerformance.count()).toBe(before);
  });

  it("replaces a row when the same date and channel are imported again", async () => {
    const res = await owner.client.post(`/api/projects/${project.id}/channel-performance`, {
      csv: "date,channel,visitors,orders,revenue\n2026-11-01,instagram_ads,1200,20,21000",
    });
    expect(json(res)).toEqual({ imported: 0, replaced: 1 });
    const row = await h.db.channelPerformance.findFirstOrThrow({ where: { projectId: project.id, channel: "instagram_ads" } });
    expect(row.visitors).toBe(1200);
  });

  it("is visible only to the project owner", async () => {
    const other = await signupWithAccess(h);
    expect((await other.client.get(`/api/projects/${project.id}/acquisition`)).statusCode).toBe(404);
    expect((await other.client.post(`/api/projects/${project.id}/channel-performance`, { csv: CSV })).statusCode).toBe(404);
  });
});
