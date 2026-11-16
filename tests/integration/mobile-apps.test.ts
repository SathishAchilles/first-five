/**
 * App projects (contract v1.1): app identity in place of Origin, app launch
 * links, pairing codes, platform checks and late delivery. Requests are
 * hand-built contract fixtures, as in tests/contract; they are not the mobile SDKs.
 */
import { randomUUID } from "node:crypto";
import type { StudyMetrics } from "@firstfive/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildEvidence } from "../../apps/server/src/services/evidence";
import { connectedProject, createHarness, json, launchedStudy, resetDb, SITE, sdkEvent, signupWithAccess, startParticipant, type Harness } from "../setup/harness";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
  await resetDb(h.db);
});
afterAll(async () => h.close());

const APP_ID = "com.acme.shop";
const APP_HEADER = { "x-firstfive-app": `android:${APP_ID}` };
const IDENTITY = `app:android:${APP_ID}`;

let ipCounter = 0;
/** A distinct client address per simulated device, so per-IP rate limits don't leak between tests. */
const nextIp = () => `10.20.${(++ipCounter >> 8) & 255}.${ipCounter & 255}`;

type Sdk = { method?: "GET" | "POST"; headers?: Record<string, string>; ip?: string; payload?: object };
const sdk = (url: string, o: Sdk = {}) =>
  h.app.inject({ method: o.method ?? "POST", url, remoteAddress: o.ip ?? nextIp(), headers: { ...APP_HEADER, ...o.headers }, payload: o.payload });

async function appProject(app: Record<string, unknown> = {}) {
  const s = await signupWithAccess(h);
  const res = await s.client.post("/api/projects", {
    name: "Acme Shop",
    platform: "android",
    app: { appId: APP_ID, launchLinkBase: "https://acme.example/ff", installInstructions: "Join the internal test track first.", installUrl: "https://play.google.com/apps/internaltest/123", ...app },
  });
  if (res.statusCode !== 201) throw new Error(`app project failed: ${res.body}`);
  return { client: s.client, project: json(res) };
}

const ticketOf = (launchUrl: string) => launchUrl.split("#")[1]!.replace(/^(ff_setup|ff_launch)=/, "");

/** Walks setup through the app link and returns the setup credential. */
async function connectApp(client: Awaited<ReturnType<typeof appProject>>["client"], project: { id: string; publicId: string }) {
  const setup = json(await client.post(`/api/projects/${project.id}/setup-sessions`));
  const ex = await sdk("/api/sdk/exchange", { payload: { project_id: project.publicId, ticket: ticketOf(setup.launchUrl) } });
  if (ex.statusCode !== 200) throw new Error(`setup exchange failed: ${ex.body}`);
  const base = { project_id: project.publicId, mode: "setup" as const };
  const events = [
    sdkEvent(base, 0, { event_name: "ff_page_viewed", page_path: "/onboarding" }),
    sdkEvent(base, 1, { event_name: "ff_element_discovered", page_path: "/onboarding", element_id: "onboarding_continue", element_type: "button", element_label: "Continue" }),
    sdkEvent(base, 2, { event_name: "ff_page_viewed", page_path: "/home" }),
  ];
  const res = await sdk("/api/sdk/events", { headers: { authorization: `Bearer ${json(ex).credential}` }, payload: { schema_version: 1, platform: "android", app_version: "2.3.1", events } });
  if (res.statusCode !== 200) throw new Error(`setup events failed: ${res.body}`);
  return json(ex).credential as string;
}

async function appStudy() {
  const { client, project } = await appProject();
  await connectApp(client, project);
  const draft = json(
    await client.post("/api/studies", {
      projectId: project.id,
      name: "Onboarding",
      task: "Finish onboarding and reach the home screen.",
      startPath: "/onboarding",
      goalType: "page_reached",
      goalTarget: "/home",
      timeLimitSeconds: 300,
      participantLimit: 5,
    }),
  );
  const launched = await client.post(`/api/studies/${draft.id}/launch`);
  if (launched.statusCode !== 200) throw new Error(`launch failed: ${launched.body}`);
  return { client, project, study: json(launched) };
}

describe("app projects", () => {
  it("creates an Android project identified by its app, with no website origins to manage", async () => {
    const { client, project } = await appProject();
    expect(project.platform).toBe("android");
    expect(project.canonicalOrigin).toBe(IDENTITY);
    expect(project.origins.map((o: { origin: string }) => o.origin)).toEqual([IDENTITY]);
    expect(project.websiteUrl).toBe("https://acme.example/ff");
    expect(project.app).toMatchObject({ appId: APP_ID, launchLinkBase: "https://acme.example/ff", customScheme: null, installInstructions: "Join the internal test track first." });
    const add = await client.post(`/api/projects/${project.id}/origins`, { origin: "https://other.example.com" });
    expect(add.statusCode).toBe(400);
    expect(json(add).error.code).toBe("not_supported");
    const remove = await client.del(`/api/projects/${project.id}/origins`, { origin: IDENTITY });
    expect(json(remove).error.code).toBe("not_supported");
  });

  it("uses the custom scheme when there is no launch link", async () => {
    const { client, project } = await appProject({ launchLinkBase: undefined, customScheme: "acmeshop" });
    expect(project.websiteUrl).toBe("acmeshop://ff");
    const setup = json(await client.post(`/api/projects/${project.id}/setup-sessions`));
    expect(setup.launchUrl).toMatch(/^acmeshop:\/\/ff#ff_setup=[\w-]{20,}$/);
    expect(setup.pairingCode).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
  });

  it.each([
    [{ appId: "acme" }, "appId"],
    [{ appId: "1acme.shop" }, "appId"],
    [{ launchLinkBase: undefined }, "launchLinkBase"],
    [{ launchLinkBase: "http://acme.example/ff" }, "launchLinkBase"],
    [{ launchLinkBase: undefined, customScheme: "Acme Shop" }, "customScheme"],
    [{ installUrl: "http://example.com/app.apk" }, "installUrl"],
  ])("rejects invalid app settings %o", async (app, field) => {
    const { client } = await signupWithAccess(h);
    const res = await client.post("/api/projects", { name: "Bad", platform: "android", app: { appId: APP_ID, launchLinkBase: "https://acme.example/ff", ...app } });
    expect(res.statusCode).toBe(400);
    expect(json(res).error.fields[field]).toBeTruthy();
  });

  it("still requires a website address for website projects", async () => {
    const { client } = await signupWithAccess(h);
    const res = await client.post("/api/projects", { name: "Site" });
    expect(res.statusCode).toBe(400);
    expect(json(res).error.fields.websiteUrl).toBeTruthy();
    const web = json(await client.post("/api/projects", { name: "Site", websiteUrl: SITE }));
    expect(web.platform).toBe("web");
    expect(web.app).toBeNull();
    expect(json(await client.post(`/api/projects/${web.id}/setup-sessions`)).pairingCode).toBeNull();
  });
});

describe("app identity on the SDK API", () => {
  it("binds the setup credential to the app identity, and never echoes it as a CORS origin", async () => {
    const { client, project } = await appProject();
    const cfg = await sdk(`/api/sdk/config?project_id=${project.publicId}`, { method: "GET" });
    expect(cfg.statusCode).toBe(200);
    expect(cfg.headers["access-control-allow-origin"]).toBeUndefined();
    expect(json(cfg).contract_revision).toBe(2);
    expect(json(cfg).allowed_origins).toEqual([IDENTITY]);

    const setup = json(await client.post(`/api/projects/${project.id}/setup-sessions`));
    expect(setup.launchUrl).toMatch(/^https:\/\/acme\.example\/ff#ff_setup=/);
    const ex = await sdk("/api/sdk/exchange", { payload: { project_id: project.publicId, ticket: ticketOf(setup.launchUrl) } });
    expect(ex.statusCode).toBe(200);
    expect(json(ex).mode).toBe("setup");
    const cred = await h.db.sdkCredential.findFirstOrThrow({ where: { projectId: project.id } });
    expect(cred.origin).toBe(IDENTITY);
    // The same credential is refused under another app identity.
    const other = await sdk("/api/sdk/session", { method: "GET", headers: { "x-firstfive-app": "android:com.evil.app", authorization: `Bearer ${json(ex).credential}` } });
    expect(other.statusCode).toBe(403);
  });

  it("rejects an unregistered identity and records a connection issue naming it", async () => {
    const { client, project } = await appProject();
    const setup = json(await client.post(`/api/projects/${project.id}/setup-sessions`));
    const wrong = await sdk("/api/sdk/exchange", { headers: { "x-firstfive-app": "android:com.acme.other" }, payload: { project_id: project.publicId, ticket: ticketOf(setup.launchUrl) } });
    expect(wrong.statusCode).toBe(403);
    expect(json(wrong).error.code).toBe("origin_not_allowed");
    const detail = json(await client.get(`/api/projects/${project.id}`));
    expect(detail.lastIssue).toContain("app:android:com.acme.other");
    // No identity at all is rejected the same way; the ticket is still unused.
    const none = await h.app.inject({ method: "POST", url: "/api/sdk/exchange", remoteAddress: nextIp(), payload: { project_id: project.publicId, ticket: ticketOf(setup.launchUrl) } });
    expect(none.statusCode).toBe(403);
    expect((await sdk("/api/sdk/exchange", { payload: { project_id: project.publicId, ticket: ticketOf(setup.launchUrl) } })).statusCode).toBe(200);
  });

  it("stores platform and app version, and rejects a batch for the wrong platform", async () => {
    const { client, project } = await appProject();
    const credential = await connectApp(client, project);
    const stored = await h.db.eventRecord.findMany({ where: { projectId: project.id } });
    expect(stored.length).toBe(3);
    expect(stored.every((e) => e.platform === "android" && e.appVersion === "2.3.1")).toBe(true);
    const discovery = json(await client.get(`/api/projects/${project.id}/discovery`));
    expect(discovery.pages.map((p: { path: string }) => p.path).sort()).toEqual(["/home", "/onboarding"]);

    const base = { project_id: project.publicId, mode: "setup" as const };
    const asWeb = await sdk("/api/sdk/events", { headers: { authorization: `Bearer ${credential}` }, payload: { schema_version: 1, events: [sdkEvent(base, 3, { event_name: "ff_page_viewed", page_path: "/cart" })] } });
    expect(asWeb.statusCode).toBe(422);
    expect(json(asWeb).rejected.map((r: { code: string }) => r.code)).toEqual(["wrong_platform"]);
    const asIos = await sdk("/api/sdk/events", { headers: { authorization: `Bearer ${credential}` }, payload: { schema_version: 1, platform: "ios", events: [sdkEvent(base, 4, { event_name: "ff_page_viewed", page_path: "/cart" }), { junk: true }] } });
    expect(json(asIos).rejected.map((r: { code: string }) => r.code)).toEqual(["wrong_platform", "wrong_platform"]);
    expect(await h.db.eventRecord.count({ where: { projectId: project.id } })).toBe(3);
  });
});

describe("POST /api/sdk/pair", () => {
  it("issues a credential for the right code once, and 404s a wrong code", async () => {
    const { client, project } = await appProject();
    const setup = json(await client.post(`/api/projects/${project.id}/setup-sessions`));
    const wrong = await sdk("/api/sdk/pair", { payload: { project_id: project.publicId, code: setup.pairingCode === "00000000" ? "11111111" : "00000000" } });
    expect(wrong.statusCode).toBe(404);
    const right = await sdk("/api/sdk/pair", { payload: { project_id: project.publicId, code: setup.pairingCode, sdk_version: "android-0.1.0" } });
    expect(right.statusCode).toBe(200);
    expect(json(right)).toMatchObject({ mode: "setup", project_id: project.publicId });
    expect(json(right).credential).toBeTruthy();
    const again = await sdk("/api/sdk/pair", { payload: { project_id: project.publicId, code: setup.pairingCode } });
    expect(again.statusCode).toBe(410);
    expect(json(again).error.code).toBe("ticket_consumed");
    // The link ticket for the same setup is now used up too.
    expect((await sdk("/api/sdk/exchange", { payload: { project_id: project.publicId, ticket: ticketOf(setup.launchUrl) } })).statusCode).toBe(410);
  });

  it("rejects malformed codes and codes from another app identity", async () => {
    const { client, project } = await appProject();
    const setup = json(await client.post(`/api/projects/${project.id}/setup-sessions`));
    expect((await sdk("/api/sdk/pair", { payload: { project_id: project.publicId, code: "ABC" } })).statusCode).toBe(400);
    expect((await sdk("/api/sdk/pair", { payload: { project_id: project.publicId, code: setup.pairingCode, ticket: "x" } })).statusCode).toBe(400);
    const other = await sdk("/api/sdk/pair", { headers: { "x-firstfive-app": "ios:com.acme.shop" }, payload: { project_id: project.publicId, code: setup.pairingCode } });
    expect(other.statusCode).toBe(403);
  });

  it("allows five attempts per minute from one address", async () => {
    const { project } = await appProject();
    const ip = nextIp();
    const codes = ["00000000", "11111111", "22222222", "33333333", "44444444", "55555555"];
    const statuses: number[] = [];
    for (const code of codes) statuses.push((await sdk("/api/sdk/pair", { ip, payload: { project_id: project.publicId, code } })).statusCode);
    expect(statuses.slice(0, 5).every((s) => s === 404)).toBe(true);
    expect(statuses[5]).toBe(429);
  });

  it("invalidates the newest open code after five wrong codes", async () => {
    const { client, project } = await appProject();
    const setup = json(await client.post(`/api/projects/${project.id}/setup-sessions`));
    const wrongCodes = ["00000000", "11111111", "22222222", "33333333", "44444444"].filter((c) => c !== setup.pairingCode).slice(0, 4);
    for (const code of wrongCodes) expect((await sdk("/api/sdk/pair", { payload: { project_id: project.publicId, code } })).statusCode).toBe(404);
    let ticket = await h.db.sdkTicket.findFirstOrThrow({ where: { projectId: project.id, kind: "setup_launch" } });
    expect(ticket.pairingFailures).toBe(4);
    expect(ticket.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect((await sdk("/api/sdk/pair", { payload: { project_id: project.publicId, code: "55555555" === setup.pairingCode ? "66666666" : "55555555" } })).statusCode).toBe(404);
    ticket = await h.db.sdkTicket.findFirstOrThrow({ where: { id: ticket.id } });
    expect(ticket.pairingFailures).toBe(5);
    expect(ticket.expiresAt.getTime()).toBeLessThanOrEqual(Date.now());
    const late = await sdk("/api/sdk/pair", { payload: { project_id: project.publicId, code: setup.pairingCode } });
    expect(late.statusCode).toBe(410);
    expect(json(late).error.code).toBe("ticket_expired");
  });
});

describe("app studies", () => {
  it("hands the participant an app link, a pairing code and install help, and verifies a screen goal", async () => {
    const { project, study } = await appStudy();
    const info = json(await h.app.inject({ url: `/api/public/studies/${study.publicId}` }));
    expect(info.platform).toBe("android");
    const p = await startParticipant(h.app, study.publicId);
    expect(p.res.statusCode).toBe(201);
    expect(p.attempt.launchUrl).toMatch(/^https:\/\/acme\.example\/ff\/onboarding#ff_launch=[\w-]{20,}$/);
    expect(p.attempt.pairingCode).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
    expect(p.attempt.installInstructions).toBe("Join the internal test track first.");
    expect(p.attempt.installUrl).toBe("https://play.google.com/apps/internaltest/123");

    // Reopening the page before the app connects issues a fresh link and code.
    const again = json(await p.participant.post(`/api/public/studies/${study.publicId}/attempts`, { consent: true }));
    expect(again.sessionId).toBe(p.attempt.sessionId);
    expect(again.pairingCode).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
    expect(again.pairingCode).not.toBe(p.attempt.pairingCode);

    const paired = await sdk("/api/sdk/pair", { payload: { project_id: project.publicId, code: again.pairingCode } });
    expect(paired.statusCode).toBe(200);
    const ex = json(paired);
    expect(ex.mode).toBe("live");
    expect(ex.study).toMatchObject({ session_id: p.attempt.sessionId, goal_type: "page_reached" });
    const auth = { authorization: `Bearer ${ex.credential}` };
    const base = { project_id: project.publicId, mode: "live" as const, study_id: study.publicId, session_id: p.attempt.sessionId };
    const batch = await sdk("/api/sdk/events", {
      headers: auth,
      payload: {
        schema_version: 1,
        platform: "android",
        app_version: "2.3.1",
        events: [sdkEvent(base, 0, { event_name: "ff_page_viewed", page_path: "/onboarding" }), sdkEvent(base, 1, { event_name: "ff_page_viewed", page_path: "/home" })],
      },
    });
    expect(json(batch).goal.verified).toBe(true);
    const end = json(await sdk("/api/sdk/session/end", { headers: auth, payload: { reason: "finished" } }));
    expect(end.session_status).toBe("completed");
    expect(end.feedback_url).toContain(`/t/${study.publicId}/feedback#h=`);
  });

  it("flags events delivered after the deadline grace and records a late goal without verifying it", async () => {
    const { project, study } = await appStudy();
    const p = await startParticipant(h.app, study.publicId);
    const ex = json(await sdk("/api/sdk/exchange", { payload: { project_id: project.publicId, ticket: ticketOf(p.attempt.launchUrl) } }));
    // The device went offline: the deadline has passed by the time the queue flushes.
    const now = Date.now();
    const session = await h.db.studySession.update({
      where: { publicId: p.attempt.sessionId },
      data: { startedAt: new Date(now - 6 * 60_000), deadlineAt: new Date(now - 60_000) },
    });
    const base = { project_id: project.publicId, mode: "live" as const, study_id: study.publicId, session_id: p.attempt.sessionId };
    const at = (msAgo: number) => new Date(now - msAgo).toISOString();
    const goal = sdkEvent(base, 1, { event_name: "ff_page_viewed", page_path: "/home", timestamp: at(90_000) });
    const res = await sdk("/api/sdk/events", {
      headers: { authorization: `Bearer ${ex.credential}` },
      payload: { schema_version: 1, platform: "android", events: [sdkEvent(base, 0, { event_name: "ff_page_viewed", page_path: "/onboarding", timestamp: at(120_000) }), goal] },
    });
    expect(res.statusCode).toBe(200);
    expect(json(res).accepted).toHaveLength(2);
    expect(json(res).goal.verified).toBe(false);
    let s = await h.db.studySession.findUniqueOrThrow({ where: { id: session.id } });
    expect(s.status).toBe("dropped");
    expect(s.dataQualityFlags).toEqual(["late_delivery"]);
    const receipt = await h.db.criticalEventReceipt.findUniqueOrThrow({ where: { studySessionId_kind: { studySessionId: session.id, kind: "late_goal" } } });
    expect(receipt).toMatchObject({ verified: false, eventId: goal.event_id });

    // A second late flush keeps a single flag.
    await sdk("/api/sdk/events", {
      headers: { authorization: `Bearer ${ex.credential}` },
      payload: { schema_version: 1, platform: "android", events: [sdkEvent(base, 2, { event_name: "ff_page_viewed", page_path: "/home", event_id: randomUUID(), timestamp: at(80_000) })] },
    });
    s = await h.db.studySession.findUniqueOrThrow({ where: { id: session.id } });
    expect(s.dataQualityFlags).toEqual(["late_delivery"]);

    // The UX Director evidence names the platform and marks the late events and attempt.
    const studyRow = await h.db.study.findUniqueOrThrow({ where: { publicId: study.publicId } });
    const metrics = { completed: 0, dropped: 1, pending: 0, finalized: 1, medianCompletionMs: null, feedbackCoverage: { numerator: 0 } } as unknown as StudyMetrics;
    const { pkg } = await buildEvidence(h.ctx, { studyId: studyRow.id, studyPublicId: study.publicId, version: 1, snapshotId: randomUUID(), snapshotAt: new Date(), metrics });
    expect(pkg.study.platform).toBe("android");
    const evidenceSession = pkg.sessions.find((x) => x.session_id === p.attempt.sessionId)!;
    expect(evidenceSession.data_quality_flag).toBe("late_delivery");
    expect(evidenceSession.events.find((e) => e.event_id === goal.event_id)?.late_delivery).toBe(true);
  });

  it("keeps website studies on the website link with no pairing code", async () => {
    const { client } = await signupWithAccess(h);
    const { project } = await connectedProject(h.app, client);
    const study = await launchedStudy(h.app, client, project.id);
    expect(json(await h.app.inject({ url: `/api/public/studies/${study.publicId}` })).platform).toBe("web");
    const p = await startParticipant(h.app, study.publicId);
    expect(p.attempt.launchUrl).toMatch(new RegExp(`^${SITE}/signup#ff_launch=`));
    expect(p.attempt).toMatchObject({ pairingCode: null, installInstructions: null, installUrl: null });
    expect(await h.db.sdkTicket.count({ where: { projectId: project.id, pairingCodeHash: { not: null } } })).toBe(0);
  });
});
