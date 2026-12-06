/**
 * Small, bounded model calls over one opportunity's stored evidence: the
 * hypothesis draft and the plain-English explanation. Guests (the no-login
 * demo) get real model output too, within a per-guest budget and a short
 * timeout; anything that fails, times out or is over budget falls back to a
 * deterministic template built from the same data. The model never invents a
 * number: output that mentions a number not present in the evidence is dropped.
 */
import { ACTION_LABELS, type OpportunityAction, type OpportunityExplanationDto } from "@firstfive/shared";
import { z as z4 } from "zod/v4";
import type { AppContext } from "../context";
import { AppError } from "../lib/errors";
import { audit } from "../lib/audit";

export const GUEST_AI_TIMEOUT_MS = 25_000;
export const BUILDER_AI_TIMEOUT_MS = 25_000;
export const EXPLAIN_AUDIT_ACTION = "opportunity.explained_ai";

/** Whether this viewer can get real model output right now (ignores the per-guest budget). */
export function aiAvailable(ctx: AppContext, isGuest: boolean) {
  if (!ctx.providers.uxDirector.model) return false;
  return isGuest ? ctx.config.DEMO_AI_ENABLED : true;
}

/** Real model calls this guest has used, per kind. Drafts are counted from experiments, explanations from the audit log. */
export async function guestAiUsage(ctx: AppContext, userId: string) {
  const [drafts, explanations] = await Promise.all([
    ctx.db.experiment.count({ where: { hypothesisSource: "ux_director", project: { ownerId: userId } } }),
    ctx.db.auditLog.count({ where: { actorUserId: userId, action: EXPLAIN_AUDIT_ACTION } }),
  ]);
  return { drafts, explanations };
}

export async function guestMayUseAi(ctx: AppContext, userId: string, kind: "drafts" | "explanations") {
  if (!aiAvailable(ctx, true)) return false;
  const used = await guestAiUsage(ctx, userId);
  return used[kind] < ctx.config.DEMO_AI_CALLS_PER_GUEST;
}

/** Every number written in the text (digits only, commas and $ ignored). */
function numbersIn(text: string) {
  return (text.replace(/(\d),(\d{3})/g, "$1$2").match(/\d+(?:\.\d+)?/g) ?? []).map((n) => String(Number(n)));
}

/** True when the output only uses numbers that appear in the evidence. */
export function onlyKnownNumbers(output: string, evidence: string) {
  const known = new Set(numbersIn(evidence));
  return numbersIn(output).every((n) => known.has(n));
}

export const noDashes = (t: string) => t.replace(/\s*[—–]\s*/g, ", ").trim();

export interface OpportunityEvidence {
  title: string;
  problem: string;
  suggestion: string | null;
  step: string | null;
  affectedCount: number;
  totalSessions: number;
  action: string;
  evidenceStrength: string;
  quotes: unknown;
}

export function quoteTexts(quotes: unknown, max = 5): string[] {
  if (!Array.isArray(quotes)) return [];
  const out: string[] = [];
  for (const q of quotes) {
    const t = typeof q === "string" ? q : q && typeof q === "object" && typeof (q as { text?: unknown }).text === "string" ? (q as { text: string }).text : null;
    if (t && t.trim() && !out.includes(t.trim())) out.push(t.trim());
    if (out.length >= max) break;
  }
  return out;
}

const actionOf = (a: string): OpportunityAction => (a in ACTION_LABELS ? (a as OpportunityAction) : "improve_page");

/** The evidence block the model sees; nothing else about the store is sent. */
export function evidenceJson(opp: OpportunityEvidence) {
  const action = actionOf(opp.action);
  return JSON.stringify({
    problem: opp.problem,
    step: opp.step,
    affected_shoppers: opp.affectedCount,
    out_of_shoppers: opp.totalSessions,
    evidence_strength: opp.evidenceStrength,
    verbatim_quotes: quoteTexts(opp.quotes),
    suggested_change: opp.suggestion,
    recommended_action: ACTION_LABELS[action].action,
    recommended_action_meaning: ACTION_LABELS[action].detail,
  });
}

const lowerFirst = (t: string) => (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
const stripEnd = (t: string) => t.replace(/[.!?\s]+$/, "");

/** Deterministic explanation built only from the stored evidence. */
export function templateExplanation(opp: OpportunityEvidence): string {
  const action = ACTION_LABELS[actionOf(opp.action)];
  const quotes = quoteTexts(opp.quotes, 3);
  const where = opp.step ? ` at the ${opp.step.toLowerCase()} step` : "";
  const observed = opp.totalSessions
    ? `What we saw: ${opp.affectedCount} of ${opp.totalSessions} shoppers we followed showed this pattern${where}. ${stripEnd(opp.problem)}.`
    : `What we saw: ${stripEnd(opp.problem)}.`;
  const said = quotes.length ? `What shoppers said: ${quotes.map((q) => `"${stripEnd(q)}"`).join(", ")}.` : "What shoppers said: no shopper put this into words yet.";
  const reason = `Possible reason: ${lowerFirst(stripEnd(action.finding))}. This is a likely explanation, not a proven one.`;
  const fit = `Why this action fits: ${action.action}. ${action.detail}${opp.suggestion ? ` The suggested change is: ${lowerFirst(stripEnd(opp.suggestion))}.` : ""}`;
  const certain =
    opp.evidenceStrength === "supported"
      ? "What would make it more certain: test the change against the original and compare purchases with enough shoppers in each version."
      : opp.evidenceStrength === "limited"
        ? "What would make it more certain: hear from more shoppers on this step, then test the change against the original."
        : "What would make it more certain: this rests on very few answers, so ask more shoppers before changing anything.";
  return noDashes([observed, said, reason, fit, certain].join("\n\n"));
}

const ExplanationOutput = z4.object({
  what_we_saw: z4.string().min(5).max(400),
  what_shoppers_said: z4.string().min(5).max(400),
  possible_reason: z4.string().min(5).max(400),
  why_this_action_fits: z4.string().min(5).max(400),
  what_would_make_it_more_certain: z4.string().min(5).max(400),
});

const EXPLAIN_SYSTEM = [
  "You explain one finding from a shopper study to a small online store owner, in short, plain, spoken English.",
  "Use only the evidence given. Quote shoppers only with the exact words in verbatim_quotes.",
  "Never invent numbers, percentages, revenue, prices, product claims or shopper details. Only use numbers that appear in the evidence.",
  "Say the possible reason is likely, not proven. One or two sentences per field. No em dashes. No marketing language.",
].join(" ");

async function getOwnedOpportunityRow(ctx: AppContext, userId: string, id: string) {
  const o = await ctx.db.opportunity.findFirst({ where: { id, project: { ownerId: userId } } });
  if (!o) throw new AppError(404, "not_found", "Opportunity not found.");
  return o;
}

export async function explainOpportunity(ctx: AppContext, userId: string, isGuest: boolean, id: string): Promise<OpportunityExplanationDto> {
  const opp = await getOwnedOpportunityRow(ctx, userId, id);
  const fallback: OpportunityExplanationDto = { text: templateExplanation(opp), source: "template" };
  const model = ctx.providers.uxDirector.model;
  if (!model || !aiAvailable(ctx, isGuest)) return fallback;
  if (isGuest && !(await guestMayUseAi(ctx, userId, "explanations"))) return fallback;
  const evidence = evidenceJson(opp);
  try {
    if (isGuest) await audit(ctx.db, { actorUserId: userId, actorType: "user", action: EXPLAIN_AUDIT_ACTION, resourceType: "opportunity", resourceId: opp.id });
    const r = await model.call({
      model: ctx.config.UX_DIRECTOR_MODEL_Q2,
      effort: "low",
      maxTokens: 1500,
      system: EXPLAIN_SYSTEM,
      input: `<evidence>${evidence}</evidence>`,
      schema: ExplanationOutput,
      timeoutMs: isGuest ? GUEST_AI_TIMEOUT_MS : BUILDER_AI_TIMEOUT_MS,
      maxRetries: 0,
    });
    const o = r.output;
    const parts = [
      `What we saw: ${o.what_we_saw}`,
      `What shoppers said: ${o.what_shoppers_said}`,
      `Possible reason: ${o.possible_reason}`,
      `Why this action fits: ${o.why_this_action_fits}`,
      `What would make it more certain: ${o.what_would_make_it_more_certain}`,
    ].map((p) => noDashes(p.trim()));
    const text = parts.join("\n\n");
    if (!onlyKnownNumbers(text, evidence)) {
      ctx.log.warn("opportunity explanation used numbers not in the evidence; using the template");
      return fallback;
    }
    return { text, source: "ai", model: r.model };
  } catch (err) {
    ctx.log.warn({ err: (err as Error).message }, "opportunity explanation failed; using the template");
    return fallback;
  }
}
