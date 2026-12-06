/**
 * In-task questions: the intended steps and prompt settings sent to the SDK,
 * the one-tap answers generated at launch, and reading prompt events back for
 * the timeline, the after-task question and the evidence package.
 */
import { CONTEXTUAL_QUESTION } from "@firstfive/shared";
import { PROMPT_DEFAULTS, PROMPT_LIMITS, type IntendedStep, type PromptsConfig } from "@firstfive/sdk-contract";
import type { Prisma, Study, StudyVersion } from "@prisma/client";
import type { AppContext } from "../context";
import { pathsEqual, sanitizeParticipantText } from "../lib/url";
import { PROMPT_ANSWERS_SYSTEM } from "../ux-director/prompts";
import { PromptAnswersOutputSchema } from "../ux-director/schemas";
import { eventMatches, orderEvents, promptOf, type StoredEvent, type StoredPrompt } from "./timeline";

/**
 * The question the SDK card asks. The SDK renders this text itself (the prompts
 * config carries no question text), so this label must match the SDK.
 */
export const IN_TASK_QUESTION = "What were you expecting here?";

/**
 * The question to show next to stored in-task answers. The VELORA sample store's
 * fictional sessions were written against the landing page's question.
 */
export function inTaskQuestionFor(project: { isSample: boolean }): string {
  return project.isSample ? CONTEXTUAL_QUESTION : IN_TASK_QUESTION;
}

const MAX_ONE_TAP_LENGTH = 80;

type VersionDef = Pick<StudyVersion, "startPath" | "goalType" | "goalTarget" | "goalPagePath" | "milestones">;

/** Start page, then milestones, then the goal; repeated consecutive pages are collapsed. */
export function intendedSteps(v: VersionDef): IntendedStep[] {
  const raw: Omit<IntendedStep, "step_index">[] = [{ kind: "page", page_path: v.startPath, label: v.startPath }];
  const milestones = Array.isArray(v.milestones) ? (v.milestones as { label?: string; type?: string; target?: string }[]) : [];
  for (const m of milestones) {
    if (!m.target) continue;
    const label = m.label?.trim() || m.target;
    if (m.type === "page_reached") raw.push({ kind: "page", page_path: m.target, label });
    else if (m.type === "element_clicked") raw.push({ kind: "element", element_id: m.target, label });
    else if (m.type === "custom_event") raw.push({ kind: "custom_event", custom_event_name: m.target, label });
  }
  if (v.goalType === "page_reached") raw.push({ kind: "page", page_path: v.goalTarget, label: v.goalTarget });
  else if (v.goalType === "element_clicked") {
    raw.push({ kind: "element", element_id: v.goalTarget, ...(v.goalPagePath ? { page_path: v.goalPagePath } : {}), label: v.goalTarget });
  } else raw.push({ kind: "custom_event", custom_event_name: v.goalTarget, label: v.goalTarget });

  const steps = raw.filter((s, i) => {
    const prev = raw[i - 1];
    return !(prev && s.kind === "page" && prev.kind === "page" && pathsEqual(s.page_path, prev.page_path));
  });
  return steps.map((s, step_index) => ({ step_index, ...s }));
}

/** Stored one-tap answers, tolerant of anything malformed. */
export function storedOneTapAnswers(json: Prisma.JsonValue | null | undefined): PromptsConfig["one_tap_answers"] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((entry) => {
    const e = entry as { step_index?: unknown; answers?: unknown } | null;
    if (!e || typeof e.step_index !== "number" || !Array.isArray(e.answers)) return [];
    const answers = e.answers.filter((a): a is string => typeof a === "string").slice(0, PROMPT_LIMITS.maxOneTapAnswers);
    return [{ step_index: e.step_index, answers }];
  });
}

/** Voice notes need the flag, storage, transcription and the study's own prompt switch; any one missing keeps them off. */
export function voiceEnabled(ctx: AppContext, study: Pick<Study, "promptsEnabled">): boolean {
  return ctx.config.VOICE_NOTES_ENABLED && study.promptsEnabled && ctx.providers.voiceStorage.configured && ctx.providers.voiceTranscriber.configured;
}

export function promptsConfig(ctx: AppContext, study: Pick<Study, "promptsEnabled">, version: Pick<StudyVersion, "promptAnswers">): PromptsConfig {
  return {
    enabled: study.promptsEnabled,
    ...PROMPT_DEFAULTS,
    voice_enabled: voiceEnabled(ctx, study),
    one_tap_answers: study.promptsEnabled ? storedOneTapAnswers(version.promptAnswers) : [],
  };
}

// ───────────────────────── One-tap answers at launch ─────────────────────────

function cleanAnswers(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const a = sanitizeParticipantText(raw, 200);
    if (!a || a.length > MAX_ONE_TAP_LENGTH || /https?:\/\/|www\./i.test(a)) continue;
    const key = a.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(a);
    if (out.length === PROMPT_LIMITS.maxOneTapAnswers) break;
  }
  return out;
}

/**
 * Asks the UX Director model for up to four likely expectations per intended
 * step and stores them with the study version. Runs after the launch response;
 * on any failure the version keeps no one-tap answers and testers type instead.
 */
export async function generatePromptAnswers(ctx: AppContext, studyVersionId: string): Promise<void> {
  const model = ctx.providers.uxDirector.configured ? ctx.providers.uxDirector.model : null;
  if (!model) return;
  const version = await ctx.db.studyVersion.findUnique({ where: { id: studyVersionId } });
  if (!version || version.promptAnswers != null) return;
  const steps = intendedSteps(version);
  const run = await ctx.db.agentRun.create({ data: { provider: "ux_director", kind: "prompt_answers", studyId: version.studyId, status: "running" } });
  const started = Date.now();
  try {
    const result = await model.call({
      model: ctx.config.UX_DIRECTOR_MODEL_Q2,
      effort: "low",
      maxTokens: 4000,
      system: PROMPT_ANSWERS_SYSTEM,
      input: `Write the one-tap answers for this study:\n<evidence>\n${JSON.stringify({
        task: version.task,
        goal: { type: version.goalType, target: version.goalTarget },
        intended_steps: steps.map((s) => ({ step_index: s.step_index, kind: s.kind, label: s.label, page_path: s.page_path ?? null })),
      })}\n</evidence>`,
      schema: PromptAnswersOutputSchema,
      timeoutMs: 60_000,
    });
    const byStep = new Map(result.output.steps.map((s) => [s.step_index, s.answers]));
    const answers = steps.map((s) => ({ step_index: s.step_index, answers: cleanAnswers(byStep.get(s.step_index) ?? []) }));
    await ctx.db.studyVersion.update({ where: { id: version.id }, data: { promptAnswers: answers as Prisma.InputJsonValue } });
    await ctx.db.agentRun.update({
      where: { id: run.id },
      data: { status: "completed", finishedAt: new Date(), details: { model: result.model, usage: result.usage, latencyMs: Date.now() - started } as unknown as Prisma.InputJsonValue },
    });
  } catch (err) {
    const message = (err as Error).message.slice(0, 500);
    ctx.log.warn({ err: message, studyVersionId }, "one-tap answers unavailable; testers will type their answers");
    await ctx.db.agentRun.update({ where: { id: run.id }, data: { status: "failed", error: message, finishedAt: new Date(), details: { latencyMs: Date.now() - started } } });
  }
}

// ───────────────────────── Reading prompt events back ─────────────────────────

export function stepLabel(steps: IntendedStep[], index: number | null): string | null {
  return index == null ? null : (steps[index]?.label ?? null);
}

/** Answers the tester gave on the in-task card, in order. */
export function inTaskAnswers<T extends StoredEvent>(events: T[]): (T & { prompt: StoredPrompt & { answer: string } })[] {
  return orderEvents(events).flatMap((e) => {
    if (e.eventName !== "ff_prompt_answered") return [];
    const prompt = promptOf(e);
    return prompt?.answer ? [{ ...e, prompt: { ...prompt, answer: prompt.answer } }] : [];
  });
}

const where = (s: IntendedStep) => (s.kind === "page" ? `the ${s.label} page` : `the ${s.label} step`);
const target = (s: IntendedStep) => (s.kind === "page" ? s.label : `"${s.label}"`);
const isStepPage = (s: IntendedStep | undefined, path: string | null) => s?.kind === "page" && pathsEqual(path, s.page_path);

function matchesStep(e: StoredEvent, s: IntendedStep): boolean {
  if (s.kind === "page") return eventMatches(e, { label: s.label, type: "page_reached", target: s.page_path! });
  if (s.kind === "element") return eventMatches(e, { label: s.label, type: "element_clicked", target: s.element_id! });
  return eventMatches(e, { label: s.label, type: "custom_event", target: s.custom_event_name! });
}

function questionText(steps: IntendedStep[], stepIndex: number | null, wentTo: string | null, at: string | null): string | null {
  const step = stepIndex == null ? undefined : steps[stepIndex];
  const next = stepIndex == null ? undefined : steps[stepIndex + 1];
  let text: string;
  if (step && next && wentTo) text = `On ${where(step)} you went to ${wentTo} instead of ${target(next)}. What were you looking for?`;
  else if (step && next) text = `On ${where(step)} you didn't go on to ${target(next)} right away. What were you looking for?`;
  else if (step) text = `On ${where(step)}, what were you looking for?`;
  else if (at) text = `When you were on ${at}, what were you looking for?`;
  else return null;
  return sanitizeParticipantText(text, 300);
}

/**
 * The first page the tester visited off the intended path once they had
 * started it, with the step they had reached. Lets the server anchor the
 * after-task question when no prompt events arrived.
 */
export function firstOffPath(events: StoredEvent[], steps: IntendedStep[]): { stepIndex: number; path: string; eventId: string } | null {
  let reached = -1;
  for (const e of orderEvents(events)) {
    const hit = steps.findIndex((s, i) => i > reached && matchesStep(e, s));
    if (hit !== -1) {
      reached = hit;
      continue;
    }
    if (reached < 0 || e.eventName !== "ff_page_viewed" || !e.pagePath) continue;
    if (steps.some((s) => isStepPage(s, e.pagePath))) continue;
    return { stepIndex: reached, path: e.pagePath, eventId: e.eventId };
  }
  return null;
}

/**
 * The after-task question anchored to the first trigger the tester didn't
 * answer: a card dismissed or ignored, or a trigger held back by a guardrail
 * (ff_prompt_suppressed), earliest by time. Names that step and what they did
 * there instead of the next intended step. When no prompt events arrived and
 * `deriveOffPath` is set, the first detour off the intended path is used.
 * Null when every prompt was answered or there is nothing to anchor to.
 */
export function anchoredQuestion(events: StoredEvent[], steps: IntendedStep[], opts: { deriveOffPath: boolean }): { text: string; eventId: string } | null {
  const ordered = orderEvents(events);
  const prompts = ordered.filter((e) => promptOf(e));
  if (prompts.length === 0) {
    if (!opts.deriveOffPath) return null;
    const off = firstOffPath(ordered, steps);
    const text = off && questionText(steps, off.stepIndex, off.path, off.path);
    return text ? { text, eventId: off.eventId } : null;
  }
  const answered = new Set(prompts.filter((e) => e.eventName === "ff_prompt_answered").map((e) => promptOf(e)!.promptId));
  const unanswered = ordered
    .filter((e) => e.eventName === "ff_prompt_suppressed" || (e.eventName === "ff_prompt_shown" && !answered.has(promptOf(e)!.promptId)))
    .sort((a, b) => a.clientTimestamp.getTime() - b.clientTimestamp.getTime());
  if (unanswered.length === 0) return null;
  const shown = unanswered[0]!;
  const shownAt = ordered.indexOf(shown);
  const prompt = promptOf(shown)!;
  const step = prompt.stepIndex == null ? undefined : steps[prompt.stepIndex];
  const next = prompt.stepIndex == null ? undefined : steps[prompt.stepIndex + 1];
  // Where they went instead: the card's own page when it's off the step, otherwise the next page they opened, unless that was the next intended step.
  let wentTo: string | null = null;
  if (shown.pagePath && step && !isStepPage(step, shown.pagePath)) wentTo = shown.pagePath;
  else if (step) {
    const later = ordered.slice(shownAt + 1).find((e) => e.eventName === "ff_page_viewed" && e.pagePath && !isStepPage(step, e.pagePath));
    if (later && !(next && matchesStep(later, next))) wentTo = later.pagePath;
  }
  const text = questionText(steps, prompt.stepIndex, wentTo, shown.pagePath);
  return text ? { text, eventId: shown.eventId } : null;
}
