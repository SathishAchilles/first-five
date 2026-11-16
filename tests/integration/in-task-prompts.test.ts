/**
 * In-task questions, driven by simulated SDK events (contract fixtures, not
 * the real SDK): storage, timeline, the anchored after-task question, report
 * quoting and studies with the setting off. The UX Director model is a stub.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import type { ModelRequest } from "../../apps/server/src/ux-director/model";
import type { UxDirectorProvider } from "../../apps/server/src/integrations/ux-director";
import {
  FINDING_SCORER_SYSTEM,
  MAP_SYSTEM,
  PROMPT_ANSWERS_SYSTEM,
  RECOMMENDATION_SCORER_SYSTEM,
  REDUCE_SYSTEM,
} from "../../apps/server/src/ux-director/prompts";
import {
  Client,
  connectedProject,
  createHarness,
  json,
  resetDb,
  SITE,
  sdkEvent,
  sdkEvents,
  sdkExchange,
  signupWithAccess,
  startParticipant,
  type Harness,
} from "../setup/harness";

let h: Harness;
let builder: Client;
let project: { id: string; publicId: string };

type Call = (req: ModelRequest<never>) => Promise<unknown>;
let onCall: Call = async () => {
  throw new Error("no stub answer");
};

const usage = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, duration_ms: 1, calls: 1 };

function useStubModel() {
  const stub: UxDirectorProvider = {
    name: "ux_director",
    configured: true,
    implemented: true,
    model: { call: async (req) => ({ output: (await onCall(req as never)) as never, usage, model: "stub-model" }) },
    missingKeys: () => [],
    generateContextualQuestion: async () => null,
    healthCheck: async () => ({ ok: true, status: "verified", message: "stub" }) as never,
  };
  (h.ctx.providers as { uxDirector: UxDirectorProvider }).uxDirector = stub;
}

async function until<T>(fn: () => Promise<T | null | undefined | false>, ms = 10_000): Promise<T> {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error("condition not met in time");
    await new Promise((r) => setTimeout(r, 50));
  }
}

const evidenceBlocks = (input: string) => [...input.matchAll(/<evidence>\n([\s\S]*?)\n<\/evidence>/g)].map((m) => JSON.parse(m[1]!));

/** Home → Pricing → Sign up, with Pricing as a labelled milestone. */
async function createStudy(name: string, extra: Record<string, unknown> = {}) {
  const res = await builder.post("/api/studies", {
    projectId: project.id,
    name,
    task: "Find the plan that fits you and sign up.",
    startPath: "/",
    goalType: "page_reached",
    goalTarget: "/signup",
    milestones: [{ label: "Pricing", type: "page_reached", target: "/pricing" }],
    ...extra,
  });
  expect(res.statusCode).toBe(201);
  return json(res);
}

async function launch(study: { id: string }) {
  const res = await builder.post(`/api/studies/${study.id}/launch`);
  expect(res.statusCode).toBe(200);
  return json(res);
}

async function liveAttempt(study: { publicId: string }) {
  const p = await startParticipant(h.app, study.publicId);
  const ex = json(await sdkExchange(h.app, project.publicId, p.attempt.launchUrl));
  const base = { project_id: project.publicId, mode: "live" as const, study_id: study.publicId, session_id: p.attempt.sessionId as string };
  let seq = 0;
  const send = async (events: Record<string, unknown>[]) => json(await sdkEvents(h.app, ex.credential, events.map((f) => sdkEvent(base, seq++, f))));
  const end = async (reason: "finished" | "gave_up") => {
    const body = json(
      await h.app.inject({ method: "POST", url: "/api/sdk/session/end", headers: { origin: SITE, authorization: `Bearer ${ex.credential}` }, payload: { reason } }),
    );
    return new URL(body.feedback_url).hash.replace("#h=", "");
  };
  return { exchange: ex, sessionPublicId: p.attempt.sessionId as string, send, end };
}

const page = (page_path: string) => ({ event_name: "ff_page_viewed", page_path });
const shown = (prompt_id: string, trigger: string, step_index: number | null, page_path: string) => ({ event_name: "ff_prompt_shown", page_path, prompt: { prompt_id, trigger, step_index } });
const answered = (prompt_id: string, trigger: string, step_index: number | null, page_path: string, answer: string, answer_kind = "one_tap") => ({
  event_name: "ff_prompt_answered",
  page_path,
  prompt: { prompt_id, trigger, step_index, answer_kind, answer },
});
const suppressed = (prompt_id: string, trigger: string, step_index: number | null, page_path: string, suppressed_reason: string) => ({
  event_name: "ff_prompt_suppressed",
  page_path,
  prompt: { prompt_id, trigger, step_index, suppressed_reason },
});
const dismissed = (prompt_id: string, trigger: string, step_index: number | null, page_path: string) => ({ event_name: "ff_prompt_dismissed", page_path, prompt: { prompt_id, trigger, step_index } });

const sessionDetail = async (study: { id: string }, publicId: string) => {
  const sessions = json(await builder.get(`/api/studies/${study.id}/sessions`)).sessions;
  return json(await builder.get(`/api/sessions/${sessions.find((s: { publicId: string }) => s.publicId === publicId).id}/details`));
};

beforeAll(async () => {
  h = await createHarness();
  await resetDb(h.db);
  const b = await signupWithAccess(h, { studyCredits: 20 });
  builder = b.client;
  project = (await connectedProject(h.app, builder, { pages: ["/", "/pricing", "/blog", "/signup"], elements: [] })).project;
});
afterAll(async () => h.close());

describe("study config sent to the SDK", () => {
  it("generates one-tap answers after the launch response and serves them with the intended steps", async () => {
    useStubModel();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    onCall = async (req) => {
      expect(req.system).toBe(PROMPT_ANSWERS_SYSTEM);
      await gate;
      return {
        steps: [
          { step_index: 0, answers: ["Looking for pricing", "looking for pricing", "See https://example.com", "Looking for sign up", "Just exploring", "Comparing plans"] },
          { step_index: 1, answers: ["Comparing plans", "x".repeat(81)] },
        ],
      };
    };
    const study = await createStudy("Config");
    expect(study.promptsEnabled).toBe(true);
    // The launch answers while the model call is still waiting.
    await launch(study);
    const version = await h.db.studyVersion.findFirstOrThrow({ where: { studyId: study.id } });
    expect(version.promptAnswers).toBeNull();
    release();
    const stored = await until(async () => (await h.db.studyVersion.findUniqueOrThrow({ where: { id: version.id } })).promptAnswers);
    expect(stored).toEqual([
      { step_index: 0, answers: ["Looking for pricing", "Looking for sign up", "Just exploring", "Comparing plans"] },
      { step_index: 1, answers: ["Comparing plans"] },
      { step_index: 2, answers: [] },
    ]);

    const a = await liveAttempt(study);
    expect(a.exchange.study.intended_steps).toEqual([
      { step_index: 0, kind: "page", page_path: "/", label: "/" },
      { step_index: 1, kind: "page", page_path: "/pricing", label: "Pricing" },
      { step_index: 2, kind: "page", page_path: "/signup", label: "/signup" },
    ]);
    expect(a.exchange.study.prompts).toEqual({
      enabled: true,
      max_per_session: 2,
      cooldown_seconds: 60,
      stall_seconds: 20,
      rage_clicks: 3,
      rage_window_ms: 2000,
      back_and_forth_returns: 2,
      back_and_forth_window_seconds: 30,
      voice_enabled: false,
      one_tap_answers: stored,
    });
    const state = json(await h.app.inject({ url: "/api/sdk/session", headers: { origin: SITE, authorization: `Bearer ${a.exchange.credential}` } }));
    expect(state.study.prompts.one_tap_answers).toEqual(stored);
  });

  it("falls back to no one-tap answers when generation fails", async () => {
    useStubModel();
    onCall = async () => {
      throw new Error("model unavailable");
    };
    const study = await createStudy("Fallback");
    await launch(study);
    await until(async () => (await h.db.agentRun.findFirst({ where: { studyId: study.id, kind: "prompt_answers", status: "failed" } })) ?? null);
    expect((await h.db.studyVersion.findFirstOrThrow({ where: { studyId: study.id } })).promptAnswers).toBeNull();
    const a = await liveAttempt(study);
    expect(a.exchange.study.prompts).toMatchObject({ enabled: true, one_tap_answers: [] });
  });
});

describe("prompt events", () => {
  it("stores answers as evidence and shows them in the timeline and session detail", async () => {
    useStubModel();
    onCall = async () => ({ steps: [] });
    const study = await createStudy("Storage");
    await launch(study);
    const a = await liveAttempt(study);
    const p1 = randomUUID();
    const p2 = randomUUID();
    const res = await a.send([
      page("/"),
      page("/pricing"),
      page("/blog"),
      shown(p1, "off_path", 1, "/blog"),
      answered(p1, "off_path", 1, "/blog", "  Looking for pricing\u0000 "),
      shown(p2, "stuck", 1, "/blog"),
      answered(p2, "stuck", 1, "/blog", "hello", "voice"),
      dismissed(p2, "stuck", 1, "/blog"),
      { event_name: "ff_page_viewed", page_path: "/", prompt: { prompt_id: p1, trigger: "stall", step_index: 0 } },
    ]);
    expect(res.accepted).toHaveLength(7);
    expect(res.rejected.map((r: { code: string }) => r.code).sort()).toEqual(["invalid_schema", "voice_not_enabled"]);

    const stored = await h.db.eventRecord.findFirstOrThrow({ where: { eventName: "ff_prompt_answered" , studySession: { publicId: a.sessionPublicId } } });
    expect(stored.properties).toEqual({ prompt: { prompt_id: p1, trigger: "off_path", step_index: 1, answer_kind: "one_tap", answer: "Looking for pricing" } });

    const d = await sessionDetail(study, a.sessionPublicId);
    const prompts = d.timeline.filter((t: { prompt: unknown }) => t.prompt);
    expect(prompts.map((t: { name: string; prompt: { trigger: string; stepLabel: string } }) => [t.name, t.prompt.trigger, t.prompt.stepLabel])).toEqual([
      ["ff_prompt_shown", "off_path", "Pricing"],
      ["ff_prompt_answered", "off_path", "Pricing"],
      ["ff_prompt_shown", "stuck", "Pricing"],
      ["ff_prompt_dismissed", "stuck", "Pricing"],
    ]);
    expect(d.inTaskAnswers).toEqual([
      expect.objectContaining({ answer: "Looking for pricing", answerKind: "one_tap", trigger: "off_path", stepIndex: 1, stepLabel: "Pricing", pagePath: "/blog" }),
    ]);
    // Prompt events don't count as the last observed step.
    expect(d.lastEvent).toMatchObject({ name: "ff_page_viewed", pagePath: "/blog" });
  });

  it("stores a held-back trigger and shows it in the timeline, but not as an answer", async () => {
    const study = await createStudy("Suppressed");
    await launch(study);
    const a = await liveAttempt(study);
    const p = randomUUID();
    const res = await a.send([page("/"), page("/pricing"), page("/blog"), suppressed(p, "off_path", 1, "/blog", "typing")]);
    expect(res.accepted).toHaveLength(4);
    const stored = await h.db.eventRecord.findFirstOrThrow({ where: { eventName: "ff_prompt_suppressed", studySession: { publicId: a.sessionPublicId } } });
    expect(stored.properties).toEqual({ prompt: { prompt_id: p, trigger: "off_path", step_index: 1, suppressed_reason: "typing" } });
    const d = await sessionDetail(study, a.sessionPublicId);
    const held = d.timeline.find((t: { name: string }) => t.name === "ff_prompt_suppressed");
    expect(held.prompt).toMatchObject({ trigger: "off_path", stepLabel: "Pricing", suppressedReason: "typing", answer: null });
    expect(d.inTaskAnswers).toEqual([]);
  });

  it("rejects prompt events in setup mode", async () => {
    const setup = json(await builder.post(`/api/projects/${project.id}/setup-sessions`));
    const ex = json(await sdkExchange(h.app, project.publicId, setup.launchUrl));
    const res = json(await sdkEvents(h.app, ex.credential, [sdkEvent({ project_id: project.publicId, mode: "setup" }, 0, shown(randomUUID(), "stall", 0, "/"))]));
    expect(res.rejected.map((r: { code: string }) => r.code)).toEqual(["wrong_mode"]);
  });

  it("rejects prompt events for a study with the setting off, and tells the SDK it's off", async () => {
    useStubModel();
    onCall = async () => {
      throw new Error("must not be called for a study with prompts off");
    };
    const study = await createStudy("Off", { promptsEnabled: false });
    expect(study.promptsEnabled).toBe(false);
    await launch(study);
    const a = await liveAttempt(study);
    expect(a.exchange.study.prompts).toMatchObject({ enabled: false, one_tap_answers: [] });
    const p = randomUUID();
    const res = await a.send([page("/"), shown(p, "stall", 0, "/"), answered(p, "stall", 0, "/", "Looking for pricing"), suppressed(randomUUID(), "stall", 0, "/", "cooldown")]);
    expect(res.accepted).toHaveLength(1);
    expect(res.rejected.map((r: { code: string }) => r.code)).toEqual(["prompts_off", "prompts_off", "prompts_off"]);
    expect(await h.db.agentRun.count({ where: { studyId: study.id, kind: "prompt_answers" } })).toBe(0);

    // The builder can switch it back on for later attempts.
    const updated = json(await builder.patch(`/api/studies/${study.id}`, { promptsEnabled: true }));
    expect(updated.promptsEnabled).toBe(true);
    const b = await liveAttempt(study);
    expect(b.exchange.study.prompts.enabled).toBe(true);
    expect((await b.send([shown(randomUUID(), "stall", 0, "/")])).accepted).toHaveLength(1);
  });
});

describe("after-task question", () => {
  it("names the step of the first prompt the tester didn't answer", async () => {
    useStubModel();
    onCall = async () => ({ steps: [] });
    const study = await createStudy("Anchored");
    await launch(study);
    const a = await liveAttempt(study);
    const p1 = randomUUID();
    const p2 = randomUUID();
    await a.send([
      page("/"),
      page("/pricing"),
      page("/blog"),
      shown(p1, "off_path", 1, "/blog"),
      dismissed(p1, "off_path", 1, "/blog"),
      shown(p2, "stall", 1, "/pricing"),
    ]);
    const token = await a.end("gave_up");
    const qs = json(await new Client(h.app).get(`/api/public/studies/${study.publicId}/feedback`, { "x-ff-feedback": token }));
    expect(qs.questions[1]).toMatchObject({ key: "q2_context", source: "anchored", text: "On the Pricing page you went to /blog instead of /signup. What were you looking for?" });
  });

  it("names where the tester went after a stall they dismissed (spec scenario)", async () => {
    const study = await createStudy("Stall");
    await launch(study);
    const a = await liveAttempt(study);
    const p = randomUUID();
    await a.send([page("/"), page("/pricing"), shown(p, "stall", 1, "/pricing"), dismissed(p, "stall", 1, "/pricing"), page("/blog")]);
    const token = await a.end("gave_up");
    const qs = json(await new Client(h.app).get(`/api/public/studies/${study.publicId}/feedback`, { "x-ff-feedback": token }));
    expect(qs.questions[1]).toMatchObject({ source: "anchored", text: "On the Pricing page you went to /blog instead of /signup. What were you looking for?" });
  });

  it("anchors to the first detour off the path when no prompt events arrived, only with the setting on", async () => {
    const on = await createStudy("Derived");
    await launch(on);
    const a = await liveAttempt(on);
    await a.send([page("/"), page("/pricing"), page("/blog"), page("/pricing")]);
    const tokenA = await a.end("gave_up");
    const qa = json(await new Client(h.app).get(`/api/public/studies/${on.publicId}/feedback`, { "x-ff-feedback": tokenA }));
    expect(qa.questions[1]).toMatchObject({ source: "anchored", text: "On the Pricing page you went to /blog instead of /signup. What were you looking for?" });

    const off = await createStudy("Derived off", { promptsEnabled: false });
    await launch(off);
    const b = await liveAttempt(off);
    await b.send([page("/"), page("/pricing"), page("/blog")]);
    const tokenB = await b.end("gave_up");
    const qb = json(await new Client(h.app).get(`/api/public/studies/${off.publicId}/feedback`, { "x-ff-feedback": tokenB }));
    expect(qb.questions[1]).toMatchObject({ source: "fallback" });
  });

  it("anchors to a trigger a guardrail held back", async () => {
    const study = await createStudy("Held back");
    await launch(study);
    const a = await liveAttempt(study);
    const p = randomUUID();
    await a.send([
      page("/"),
      shown(p, "stall", 0, "/"),
      answered(p, "stall", 0, "/", "Looking for pricing"),
      page("/pricing"),
      page("/blog"),
      suppressed(randomUUID(), "off_path", 1, "/blog", "max_per_session"),
    ]);
    const token = await a.end("gave_up");
    const qs = json(await new Client(h.app).get(`/api/public/studies/${study.publicId}/feedback`, { "x-ff-feedback": token }));
    expect(qs.questions[1]).toMatchObject({ source: "anchored", text: "On the Pricing page you went to /blog instead of /signup. What were you looking for?" });
  });

  it("keeps the usual question when every prompt was answered", async () => {
    const study = await createStudy("Answered");
    await launch(study);
    const a = await liveAttempt(study);
    const p = randomUUID();
    await a.send([page("/"), page("/blog"), shown(p, "off_path", 0, "/blog"), answered(p, "off_path", 0, "/blog", "Looking for pricing")]);
    const token = await a.end("gave_up");
    const qs = json(await new Client(h.app).get(`/api/public/studies/${study.publicId}/feedback`, { "x-ff-feedback": token }));
    expect(qs.questions[1]).toMatchObject({ key: "q2_context", source: "fallback" });
  });
});

describe("report", () => {
  it("quotes in-task answers at the step where the problem happened", async () => {
    useStubModel();
    onCall = async () => ({ steps: [] });
    const study = await createStudy("Report");
    await launch(study);
    for (const answer of ["Looking for pricing", "Looking for pricing", null]) {
      const a = await liveAttempt(study);
      const p = randomUUID();
      await a.send([page("/"), page("/pricing"), page("/blog"), shown(p, "off_path", 1, "/blog"), answer ? answered(p, "off_path", 1, "/blog", answer) : dismissed(p, "off_path", 1, "/blog")]);
      await a.end("gave_up");
    }

    const judgment = (keys: string[]) => Object.fromEntries(keys.map((k) => [k, { score: "5", rationale: "Clear." }]));
    onCall = async (req) => {
      const blocks = evidenceBlocks(req.input);
      if (req.system === MAP_SYSTEM) {
        const s = blocks[0];
        const inTask = s.feedback.filter((f: { slot: string }) => f.slot === "in_task");
        return {
          observed: ["Went from /pricing to /blog."],
          reported: inTask.map((f: { answer_text: string }) => f.answer_text),
          hypotheses: ["May have expected the plan details on another page."],
          evidence_event_ids: [],
          feedback_response_ids: inTask.map((f: { response_id: string }) => f.response_id),
          limitations: [],
          deviation_tags: ["blog-detour"],
        };
      }
      if (req.system === REDUCE_SYSTEM) {
        const individual = blocks[1] as { session_id: string; feedback_response_ids: string[] }[];
        return {
          aggregate_findings: [
            {
              issue: "Testers left the Pricing step for /blog",
              affected_session_ids: individual.map((f) => f.session_id),
              counterexamples: [],
              expectation_gap: { intended: "Go from /pricing to /signup.", observed: "Went to /blog.", reported: "On /blog: Looking for pricing" },
              evidence_strength: "supported",
              strength_rationale: "Several attempts and their answers agree.",
              evidence_event_ids: [],
              feedback_response_ids: individual.flatMap((f) => f.feedback_response_ids),
              recommendation: "Put the plan details on /pricing next to the sign-up link.",
              success_measure: "More attempts reach /signup.",
              improvement_prompt: "On /pricing, show plan details beside the sign-up link.",
            },
          ],
          overall_limitations: [],
        };
      }
      if (req.system === FINDING_SCORER_SYSTEM) return judgment(["evidence_support", "statement_alignment", "counterexamples_handled", "specificity"]);
      if (req.system === RECOMMENDATION_SCORER_SYSTEM) return judgment(["grounded", "actionable", "testable", "stays_in_evidence"]);
      throw new Error("unexpected model call");
    };

    const started = await builder.post(`/api/studies/${study.id}/analyze`);
    expect(started.statusCode).toBe(200);
    const reportId = json(started).id;
    const report = await until(async () => {
      const r = json(await builder.get(`/api/reports/${reportId}`));
      if (r.status === "failed") throw new Error(`analysis failed: ${r.failureReason}`);
      return r.status === "ready" ? r : null;
    }, 20_000);
    expect(report.findings).toHaveLength(1);
    expect(report.findings[0].quotes).toEqual([
      expect.objectContaining({ text: "Looking for pricing", step: "/blog (intended step: Pricing)" }),
      expect.objectContaining({ text: "Looking for pricing", step: "/blog (intended step: Pricing)" }),
    ]);
  });
});
