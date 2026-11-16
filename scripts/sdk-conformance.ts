/**
 * Mobile SDK conformance check (contract v1.1).
 *
 * Starts a throwaway PostgreSQL and the real app, creates an app project and
 * study, then replays a recorded SDK event stream through the API with
 * app.inject, the way an app SDK would: setup through the app link, one live
 * attempt through the link and one through the pairing code, batches with
 * platform and app_version, the goal verified by the server, and `end`
 * returning a feedback URL. Exits non-zero if any check fails.
 *
 *   npx tsx scripts/sdk-conformance.ts --platform android
 *   npx tsx scripts/sdk-conformance.ts --platform ios --stream path/to/recorded-stream.json
 *
 * The SDK repositories run this in CI against a local First Five, feeding the
 * stream their own build recorded (`--stream`). Without `--stream` it uses the
 * built-in stream below. It never calls a model and never touches a remote database.
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { generateCodes } from "../apps/server/src/services/access-codes";
import { buildLocalApp, Client, startPostgres } from "./ux-director-local";

/** One recorded SDK event without the fields the SDK fills in per session (ids, sequence, timestamp, mode). */
interface RecordedEvent {
  /** Milliseconds after the previous event. */
  after_ms?: number;
  event_name: string;
  page_path?: string;
  element_id?: string;
  element_type?: string;
  element_label?: string;
  custom_event_name?: string;
  properties?: Record<string, string | number | boolean>;
}

export interface RecordedStream {
  app_id: string;
  app_version: string;
  study: { start_path: string; goal_type: "page_reached" | "element_clicked" | "custom_event"; goal_target: string; goal_page_path?: string };
  setup: RecordedEvent[];
  live: RecordedEvent[];
}

const BUILT_IN: RecordedStream = {
  app_id: "com.firstfive.conformance",
  app_version: "1.0.0 (1)",
  study: { start_path: "/onboarding/welcome", goal_type: "page_reached", goal_target: "/home" },
  setup: [
    { event_name: "ff_page_viewed", page_path: "/onboarding/welcome" },
    { event_name: "ff_element_discovered", page_path: "/onboarding/welcome", element_id: "onboarding_start", element_type: "button", element_label: "Get started" },
    { event_name: "ff_element_clicked", page_path: "/onboarding/welcome", element_id: "onboarding_start", element_type: "button", element_label: "Get started" },
    { event_name: "ff_page_viewed", page_path: "/onboarding/permissions" },
    { event_name: "ff_element_discovered", page_path: "/onboarding/permissions", element_id: "permissions_allow", element_type: "button", element_label: "Allow" },
    { event_name: "ff_element_discovered", page_path: "/onboarding/permissions", element_id: "auto:3f9a1c0d2b7e", element_type: "button", element_label: "Not now" },
    { event_name: "ff_page_viewed", page_path: "/home" },
  ],
  live: [
    { event_name: "ff_page_viewed", page_path: "/onboarding/welcome" },
    { after_ms: 2500, event_name: "ff_element_clicked", page_path: "/onboarding/welcome", element_id: "onboarding_start", element_type: "button", element_label: "Get started" },
    { after_ms: 400, event_name: "ff_page_viewed", page_path: "/onboarding/permissions" },
    { after_ms: 6000, event_name: "ff_activity", page_path: "/onboarding/permissions" },
    { after_ms: 1200, event_name: "ff_element_clicked", page_path: "/onboarding/permissions", element_id: "permissions_allow", element_type: "button", element_label: "Allow" },
    { after_ms: 300, event_name: "ff_page_viewed", page_path: "/home" },
  ],
};

let failures = 0;
function check(name: string, ok: boolean, detail?: unknown) {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail === undefined ? "" : `  → ${typeof detail === "string" ? detail : JSON.stringify(detail).slice(0, 300)}`}`);
  return ok;
}

let ipCounter = 0;
const nextIp = () => `10.99.${(++ipCounter >> 8) & 255}.${ipCounter & 255}`;

/** Fills in what an SDK adds to each recorded event, spacing timestamps by after_ms (ending now). */
function materialize(recorded: RecordedEvent[], base: Record<string, string>, firstSeq = 0) {
  const total = recorded.reduce((ms, e) => ms + (e.after_ms ?? 0), 0);
  let at = Date.now() - total;
  return recorded.map(({ after_ms, ...e }, i) => {
    at += after_ms ?? 0;
    return { schema_version: 1, event_id: randomUUID(), client_sequence: firstSeq + i, timestamp: new Date(at).toISOString(), ...base, ...e };
  });
}

async function main() {
  const { values } = parseArgs({
    options: {
      platform: { type: "string", default: "android" },
      stream: { type: "string" },
      port: { type: "string", default: "54360" },
    },
  });
  const platform = values.platform;
  if (platform !== "android" && platform !== "ios") throw new Error("--platform must be android or ios");
  const stream: RecordedStream = values.stream ? JSON.parse(readFileSync(values.stream, "utf8")) : BUILT_IN;
  const identity = { "x-firstfive-app": `${platform}:${stream.app_id}` };
  const batchMeta = { schema_version: 1, sdk_version: `${platform}-conformance`, platform, app_version: stream.app_version };

  const { pg, url } = await startPostgres(Number(values.port), true);
  const { app, ctx, db } = await buildLocalApp(url, { ANTHROPIC_API_KEY: "" });
  const sdk = (method: "GET" | "POST", path: string, opts: { cred?: string; payload?: object; ip?: string; headers?: Record<string, string> } = {}) =>
    app.inject({
      method,
      url: path,
      remoteAddress: opts.ip ?? nextIp(),
      headers: { ...identity, ...(opts.cred ? { authorization: `Bearer ${opts.cred}` } : {}), ...opts.headers },
      payload: opts.payload,
    });
  const postBatches = async (cred: string, events: object[]) => {
    const results = [];
    for (let i = 0; i < events.length; i += 50) results.push((await sdk("POST", "/api/sdk/events", { cred, payload: { ...batchMeta, events: events.slice(i, i + 50) } })).json());
    return {
      accepted: results.flatMap((r) => r.accepted ?? []),
      rejected: results.flatMap((r) => r.rejected ?? []),
      goal: results.at(-1)?.goal ?? null,
    };
  };

  try {
    console.log(`First Five SDK conformance · platform ${platform} · app ${stream.app_id} · ${stream.setup.length} setup and ${stream.live.length} live events\n`);

    // Builder: account, app project, setup link.
    const builder = new Client(app, nextIp());
    await builder.ok("POST", "/api/auth/signup", { email: `conformance-${Date.now()}@example.com`, password: "correct-horse-battery" });
    const { codes } = await generateCodes(ctx, { label: "conformance", audience: "internal", planKey: "complimentary", studyCredits: 1, participantCap: 10, count: 1, maxRedemptions: 1 });
    await builder.ok("POST", "/api/access/redeem", { code: codes[0] });
    const project = await builder.ok("POST", "/api/projects", { name: "Conformance app", platform, app: { appId: stream.app_id, launchLinkBase: "https://conformance.example.com/ff" } });
    check("app project created with the app identity as its origin", project.canonicalOrigin === `app:${platform}:${stream.app_id}`, project.canonicalOrigin);

    const config = await sdk("GET", `/api/sdk/config?project_id=${project.publicId}&sdk_version=${platform}-conformance`);
    check("config accepts the app identity and reports contract_revision 2", config.statusCode === 200 && config.json().contract_revision === 2, config.statusCode);
    check("config never echoes the app identity as a CORS origin", config.headers["access-control-allow-origin"] === undefined);

    // Setup through the app link.
    const setup = await builder.ok("POST", `/api/projects/${project.id}/setup-sessions`);
    const setupTicket = String(setup.launchUrl).split("#ff_setup=")[1];
    check("setup link is the launch link base with #ff_setup", String(setup.launchUrl).startsWith("https://conformance.example.com/ff#ff_setup=") && Boolean(setupTicket), setup.launchUrl);
    check("setup issues an 8-character pairing code", /^[0-9A-HJKMNP-TV-Z]{8}$/.test(setup.pairingCode ?? ""), setup.pairingCode);
    const sx = await sdk("POST", "/api/sdk/exchange", { payload: { project_id: project.publicId, ticket: setupTicket, sdk_version: `${platform}-conformance` } });
    check("setup exchange returns a setup credential", sx.statusCode === 200 && sx.json().mode === "setup", sx.statusCode);
    const setupCred = sx.json().credential as string;
    const setupEvents = materialize(stream.setup, { project_id: project.publicId, mode: "setup" });
    const setupResult = await postBatches(setupCred, setupEvents);
    check("every recorded setup event is accepted", setupResult.accepted.length === setupEvents.length && setupResult.rejected.length === 0, setupResult.rejected);
    const resend = (await sdk("POST", "/api/sdk/events", { cred: setupCred, payload: { ...batchMeta, events: setupEvents.slice(0, 1) } })).json();
    check("a re-sent event is acknowledged as a duplicate", resend.duplicates?.length === 1 && resend.accepted?.length === 0, resend);
    const wrongPlatform = (await sdk("POST", "/api/sdk/events", { cred: setupCred, payload: { schema_version: 1, events: materialize(stream.setup.slice(0, 1), { project_id: project.publicId, mode: "setup" }, 1000) } })).json();
    check("a batch without platform is rejected with wrong_platform", wrongPlatform.rejected?.[0]?.code === "wrong_platform", wrongPlatform.rejected);
    const finished = await sdk("POST", "/api/sdk/setup/finish", { cred: setupCred });
    check("setup finish succeeds", finished.statusCode === 200, finished.statusCode);
    const stored = await db.eventRecord.findMany({ where: { projectId: project.id } });
    check("events are stored with the platform and app version", stored.length > 0 && stored.every((e) => e.platform === platform && e.appVersion === stream.app_version), stored.length);

    // Study on a discovered screen.
    const draft = await builder.ok("POST", "/api/studies", {
      projectId: project.id,
      name: "Conformance study",
      task: "Finish onboarding.",
      startPath: stream.study.start_path,
      goalType: stream.study.goal_type,
      goalTarget: stream.study.goal_target,
      ...(stream.study.goal_page_path ? { goalPagePath: stream.study.goal_page_path } : {}),
      timeLimitSeconds: 300,
      participantLimit: 10,
    });
    const study = await builder.ok("POST", `/api/studies/${draft.id}/launch`);
    check("study launches on the recorded screens", study.status === "active", study.status);

    // Two live attempts: one through the link, one through the pairing code.
    for (const via of ["link", "pairing code"] as const) {
      const participant = new Client(app, nextIp());
      const attempt = await participant.ok("POST", `/api/public/studies/${study.publicId}/attempts`, { consent: true });
      check(`[${via}] attempt link opens the start screen`, String(attempt.launchUrl).startsWith(`https://conformance.example.com/ff${stream.study.start_path}#ff_launch=`), attempt.launchUrl);
      const handoff =
        via === "link"
          ? await sdk("POST", "/api/sdk/exchange", { payload: { project_id: project.publicId, ticket: String(attempt.launchUrl).split("#ff_launch=")[1] } })
          : await sdk("POST", "/api/sdk/pair", { payload: { project_id: project.publicId, code: attempt.pairingCode, sdk_version: `${platform}-conformance` } });
      const ex = handoff.json();
      if (!check(`[${via}] handoff returns a live credential for the attempt`, handoff.statusCode === 200 && ex.mode === "live" && ex.study?.session_id === attempt.sessionId, { status: handoff.statusCode, mode: ex.mode, error: ex.error?.code })) continue;
      const session = await sdk("GET", "/api/sdk/session", { cred: ex.credential });
      check(`[${via}] session resumes with the same credential`, session.statusCode === 200 && session.json().study?.status === "pending", session.statusCode);
      const live = materialize(stream.live, { project_id: project.publicId, mode: "live", study_id: study.publicId, session_id: attempt.sessionId });
      const result = await postBatches(ex.credential, live);
      check(`[${via}] every recorded live event is accepted`, result.accepted.length === live.length && result.rejected.length === 0, result.rejected);
      check(`[${via}] the server verifies the goal`, result.goal?.verified === true, result.goal);
      const end = await sdk("POST", "/api/sdk/session/end", { cred: ex.credential, payload: { reason: "finished", last_client_sequence: live.length - 1 } });
      const body = end.json();
      check(`[${via}] end completes the attempt and returns a feedback URL`, end.statusCode === 200 && body.session_status === "completed" && /\/t\/ffs_[a-z0-9]+\/feedback#h=/.test(body.feedback_url ?? ""), body);
      const again = await sdk("POST", via === "link" ? "/api/sdk/exchange" : "/api/sdk/pair", {
        payload: via === "link" ? { project_id: project.publicId, ticket: String(attempt.launchUrl).split("#ff_launch=")[1] } : { project_id: project.publicId, code: attempt.pairingCode },
      });
      check(`[${via}] the handoff can't be used twice`, again.statusCode === 410, again.statusCode);
    }

    const wrongIdentity = await sdk("GET", `/api/sdk/config?project_id=${project.publicId}`, { headers: { "x-firstfive-app": `${platform}:com.example.other` } });
    check("an unregistered app identity is rejected", wrongIdentity.statusCode === 403, wrongIdentity.statusCode);
  } finally {
    await app.close();
    await db.$disconnect();
    await pg.stop();
  }
  console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) failed.`}`);
  if (failures) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
