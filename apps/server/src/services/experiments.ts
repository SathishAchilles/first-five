/**
 * Experiments: design → approve → run in the builder's own tools → record counts
 * → decide. First Five never changes the builder's website. Outcomes come only
 * from recorded counts through compareProportions; the model may draft a
 * hypothesis but never touches a number.
 */
import { Prisma, type Experiment, type ExperimentVariant } from "@prisma/client";
import { SKIN_AND_CO, type ExperimentDto, type ExperimentMetric } from "@firstfive/shared";
import { z } from "zod";
import { z as z4 } from "zod/v4";
import type { AppContext } from "../context";
import { audit } from "../lib/audit";
import { AppError } from "../lib/errors";
import { experimentOutcome, experimentResults } from "./experiment-outcome";
import { aiAvailable, BUILDER_AI_TIMEOUT_MS, evidenceJson, GUEST_AI_TIMEOUT_MS, guestMayUseAi, noDashes, onlyKnownNumbers, type OpportunityEvidence } from "./ai-evidence";
import { getOwnedProject } from "./projects";

export const METRICS = ["add_to_cart_rate", "purchase_conversion", "checkout_completion", "task_completion"] as const;
export const METRIC_LABELS: Record<ExperimentMetric, string> = {
  add_to_cart_rate: "Add-to-cart rate",
  purchase_conversion: "Purchase conversion",
  checkout_completion: "Checkout completion",
  task_completion: "Task completion",
};

const Metric = z.enum(METRICS);
const VariantInput = z.object({ name: z.string().trim().min(1).max(80), description: z.string().trim().max(500).default("") });

export const CreateExperimentSchema = z.object({
  opportunityId: z.string().uuid().optional(),
  name: z.string().trim().min(3).max(120).optional(),
  hypothesis: z.string().trim().max(1000).optional(),
  changeDescription: z.string().trim().max(1000).optional(),
  primaryMetric: Metric.optional(),
  secondaryMetrics: z.array(Metric).max(3).optional(),
  minSamplePerVariant: z.number().int().min(100).max(10_000_000).optional(),
});

export const UpdateExperimentSchema = z
  .object({
    name: z.string().trim().min(3).max(120),
    hypothesis: z.string().trim().min(10).max(1000),
    changeDescription: z.string().trim().max(1000),
    primaryMetric: Metric.nullable(),
    secondaryMetrics: z.array(Metric).max(3),
    minSamplePerVariant: z.number().int().min(100).max(10_000_000),
    original: VariantInput,
    variant: VariantInput,
  })
  .partial();

const Counts = z.object({ visitors: z.number().int().min(0).max(1_000_000_000), conversions: z.number().int().min(0).max(1_000_000_000) });
export const RecordResultsSchema = z.object({
  metric: Metric,
  original: Counts,
  variant: Counts,
});

export const CompleteSchema = z.object({
  decision: z.enum(["ship", "do_not_ship", "retest"]),
  learning: z.string().trim().min(3, "Write one line about what you learned").max(500),
});

type Loaded = Experiment & { variants: ExperimentVariant[]; project: { id: string; name: string; isSample: boolean; websiteUrl: string }; opportunity: { id: string; title: string; problem: string; affectedCount: number; totalSessions: number; suggestion: string | null; findingId: string | null } | null; approvedBy: { name: string | null; email: string } | null };

const INCLUDE = {
  variants: { orderBy: { position: "asc" as const } },
  project: { select: { id: true, name: true, isSample: true, websiteUrl: true } },
  opportunity: { select: { id: true, title: true, problem: true, affectedCount: true, totalSessions: true, suggestion: true, findingId: true } },
  approvedBy: { select: { name: true, email: true } },
};

async function getOwned(ctx: AppContext, userId: string, id: string): Promise<Loaded> {
  const e = await ctx.db.experiment.findFirst({ where: { id, project: { ownerId: userId } }, include: INCLUDE });
  if (!e) throw new AppError(404, "not_found", "Experiment not found.");
  return e as Loaded;
}

/** "If we <change>, then <metric> will <direction> because <evidence>." */
export function templateHypothesis(change: string, metric: ExperimentMetric, evidence: string) {
  const c = change.replace(/[.!?]\s*$/, "");
  const lower = c.charAt(0).toLowerCase() + c.slice(1);
  return `If we ${lower}, then ${METRIC_LABELS[metric].toLowerCase()} will go up because ${evidence.replace(/[.!?]\s*$/, "")}.`;
}

const HypothesisOutput = z4.object({ hypothesis: z4.string().min(10).max(600) });

/** The seeded VELORA experiment for a sample-store opportunity, matched by title. */
export function seededExperimentFor(oppTitle: string) {
  const key = SKIN_AND_CO.opportunities.find((o) => o.title === oppTitle)?.key;
  return key ? SKIN_AND_CO.experiments.find((e) => e.opportunity === key) : undefined;
}

const HYPOTHESIS_SYSTEM = [
  'You draft one A/B test hypothesis for an online store, in plain spoken English, in exactly this form: "If we <change>, then <metric> will <go up|go down> because <evidence>."',
  "Use only the evidence given: the problem, how many shoppers showed it, what they said in their own words, the suggested change and the recommended action.",
  "Never invent numbers, percentages, prices, revenue, product claims or shopper details. Only use numbers that appear in the evidence. No em dashes.",
].join(" ");

async function draftHypothesis(
  ctx: AppContext,
  userId: string,
  isGuest: boolean,
  opp: OpportunityEvidence,
  metric: ExperimentMetric,
): Promise<{ text: string; source: ExperimentDto["hypothesisSource"] }> {
  const change = opp.suggestion || opp.title;
  const evidenceText = opp.totalSessions ? `${opp.affectedCount} of ${opp.totalSessions} sessions showed that ${opp.problem.charAt(0).toLowerCase()}${opp.problem.slice(1)}` : opp.problem;
  const seeded = isGuest ? seededExperimentFor(opp.title) : undefined;
  const fallback = seeded ? { text: seeded.hypothesis, source: "demo" as const } : { text: templateHypothesis(change, metric, evidenceText), source: "template" as const };
  const model = ctx.providers.uxDirector.model;
  if (!model || !aiAvailable(ctx, isGuest)) return fallback;
  if (isGuest && !(await guestMayUseAi(ctx, userId, "drafts"))) return fallback;
  const evidence = `<evidence>${JSON.stringify({ ...JSON.parse(evidenceJson(opp)), change, metric: METRIC_LABELS[metric] })}</evidence>`;
  try {
    const r = await model.call({
      model: ctx.config.UX_DIRECTOR_MODEL_Q2,
      effort: "low",
      maxTokens: 1500,
      system: HYPOTHESIS_SYSTEM,
      input: evidence,
      schema: HypothesisOutput,
      timeoutMs: isGuest ? GUEST_AI_TIMEOUT_MS : BUILDER_AI_TIMEOUT_MS,
      maxRetries: 0,
    });
    const text = noDashes(r.output.hypothesis.trim());
    if (/^If we .+, then .+ because .+/i.test(text) && onlyKnownNumbers(text, evidence)) return { text, source: "ux_director" };
    ctx.log.warn("hypothesis draft was off-format or used numbers not in the evidence; using the fallback");
  } catch (err) {
    ctx.log.warn({ err: (err as Error).message }, "hypothesis draft failed; using the fallback");
  }
  return fallback;
}

function checklist(e: Loaded): ExperimentDto["handoff"] {
  if (e.status === "draft") return null;
  const metric = e.primaryMetric ? METRIC_LABELS[e.primaryMetric as ExperimentMetric] : "your primary metric";
  const variant = e.variants.find((v) => v.key !== "original");
  const steps = [
    `Make the change on ${e.project.websiteUrl} in your own store tools: ${lowerFirst((e.changeDescription || variant?.description || "the change described above").replace(/[.\s]+$/, ""))}. First Five doesn't edit your website.`,
    "Split visitors evenly between the original and the change, using your A/B testing tool, your theme's split feature, or by alternating weeks if you have neither.",
    `Keep the test running until each version has at least ${e.minSamplePerVariant.toLocaleString("en-IN")} visitors.`,
    `Record, for each version, how many visitors saw it and how many of them converted on ${metric.toLowerCase()}.`,
    "Come back here, enter the counts and record your decision.",
  ];
  const prompt = [
    `You are editing the store at ${e.project.websiteUrl}.`,
    `Make this change for an A/B test: ${e.changeDescription || variant?.description || e.name}.`,
    `Hypothesis: ${e.hypothesis}`,
    "Keep the original version available so traffic can be split between both versions. Don't change anything else.",
  ].join("\n");
  return { checklist: steps, assistantPrompt: prompt };
}

export function toDto(e: Loaded): ExperimentDto {
  return {
    id: e.id,
    projectId: e.projectId,
    projectName: e.project.name,
    isSample: e.project.isSample,
    opportunity: e.opportunity ? { id: e.opportunity.id, title: e.opportunity.title, problem: e.opportunity.problem, affectedCount: e.opportunity.affectedCount, totalSessions: e.opportunity.totalSessions } : null,
    name: e.name,
    hypothesis: e.hypothesis,
    hypothesisSource: e.hypothesisSource as ExperimentDto["hypothesisSource"],
    changeDescription: e.changeDescription,
    primaryMetric: (e.primaryMetric as ExperimentMetric | null) ?? null,
    secondaryMetrics: e.secondaryMetrics as ExperimentMetric[],
    minSamplePerVariant: e.minSamplePerVariant,
    status: e.status,
    approvedBy: e.approvedBy ? e.approvedBy.name || e.approvedBy.email : null,
    approvedAt: e.approvedAt?.toISOString() ?? null,
    startedAt: e.startedAt?.toISOString() ?? null,
    completedAt: e.completedAt?.toISOString() ?? null,
    decision: e.decision,
    learning: e.learning,
    isSimulated: e.isSimulated,
    variants: e.variants.map((v) => ({ key: v.key, name: v.name, description: v.description })),
    results: experimentResults(e),
    outcome: experimentOutcome(e),
    handoff: checklist(e),
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  };
}

export async function listExperiments(ctx: AppContext, userId: string, projectId: string) {
  const project = await getOwnedProject(ctx, userId, projectId);
  const rows = await ctx.db.experiment.findMany({ where: { projectId: project.id }, include: INCLUDE, orderBy: { createdAt: "desc" } });
  return (rows as Loaded[]).map(toDto);
}

export async function getExperiment(ctx: AppContext, userId: string, id: string) {
  return toDto(await getOwned(ctx, userId, id));
}

export async function createExperiment(ctx: AppContext, userId: string, isGuest: boolean, projectId: string, raw: unknown) {
  const project = await getOwnedProject(ctx, userId, projectId);
  const input = CreateExperimentSchema.parse(raw);
  const opp = input.opportunityId ? await ctx.db.opportunity.findFirst({ where: { id: input.opportunityId, projectId: project.id } }) : null;
  if (input.opportunityId && !opp) throw new AppError(404, "not_found", "Opportunity not found.");
  // Sample-store plans default to the seeded experiment's metrics and sample size, so they match the walkthrough.
  const seeded = opp && (isGuest || project.isSample) ? seededExperimentFor(opp.title) : undefined;
  const primary: ExperimentMetric = input.primaryMetric ?? seeded?.primaryMetric ?? (opp && /checkout|delivery|cart/i.test(`${opp.title} ${opp.problem}`) ? "purchase_conversion" : "add_to_cart_rate");
  const drafted = input.hypothesis
    ? { text: input.hypothesis, source: "owner" as const }
    : opp
      ? await draftHypothesis(ctx, userId, isGuest, opp, primary)
      : { text: "", source: "owner" as const };
  const change = input.changeDescription ?? opp?.suggestion ?? opp?.title ?? "";
  const e = await ctx.db.$transaction(async (tx) => {
    const created = await tx.experiment.create({
      data: {
        projectId: project.id,
        opportunityId: opp?.id ?? null,
        name: input.name ?? opp?.title ?? "New experiment",
        hypothesis: drafted.text,
        hypothesisSource: drafted.source,
        changeDescription: change,
        primaryMetric: primary,
        secondaryMetrics: input.secondaryMetrics ?? (seeded && primary === seeded.primaryMetric ? [...seeded.secondaryMetrics] : undefined) ?? (primary === "purchase_conversion" ? [] : ["purchase_conversion"]),
        minSamplePerVariant: input.minSamplePerVariant ?? seeded?.minSamplePerVariant ?? 1000,
        variants: {
          create: [
            { key: "original", name: "Original", description: "What shoppers see today.", position: 0 },
            { key: "variant", name: "With the change", description: change, position: 1 },
          ],
        },
      },
    });
    if (opp && (opp.status === "open" || opp.status === "planned")) await tx.opportunity.update({ where: { id: opp.id }, data: { status: "planned" } });
    return created;
  });
  return getExperiment(ctx, userId, e.id);
}

export async function updateExperiment(ctx: AppContext, userId: string, id: string, raw: unknown) {
  const e = await getOwned(ctx, userId, id);
  const input = UpdateExperimentSchema.parse(raw);
  if (e.status !== "draft") throw new AppError(409, "locked", "This experiment has been approved, so its design is locked. Create a new experiment to change it.");
  await ctx.db.$transaction(async (tx) => {
    const { original, variant, hypothesis, ...rest } = input;
    await tx.experiment.update({
      where: { id: e.id },
      data: {
        ...rest,
        ...(hypothesis !== undefined && hypothesis !== e.hypothesis ? { hypothesis, hypothesisSource: "owner" } : {}),
      },
    });
    if (original) await tx.experimentVariant.update({ where: { experimentId_key: { experimentId: e.id, key: "original" } }, data: original });
    if (variant) await tx.experimentVariant.update({ where: { experimentId_key: { experimentId: e.id, key: "variant" } }, data: variant });
  });
  return getExperiment(ctx, userId, e.id);
}

export async function approveExperiment(ctx: AppContext, userId: string, id: string) {
  const e = await getOwned(ctx, userId, id);
  if (e.status !== "draft") throw new AppError(409, "invalid_transition", "Only draft experiments can be approved.");
  const missing: Record<string, string> = {};
  if (!e.primaryMetric) missing.primaryMetric = "Choose a primary success metric.";
  if (e.hypothesis.trim().length < 10) missing.hypothesis = "Write the hypothesis.";
  if (!e.changeDescription.trim() && !e.variants.find((v) => v.key !== "original")?.description.trim()) missing.changeDescription = "Describe the change you'll test.";
  if (Object.keys(missing).length) throw new AppError(422, "incomplete", Object.values(missing)[0]!, missing);
  await ctx.db.$transaction(async (tx) => {
    const res = await tx.experiment.updateMany({ where: { id: e.id, status: "draft" }, data: { status: "approved", approvedById: userId, approvedAt: new Date() } });
    if (res.count !== 1) throw new AppError(409, "state_changed", "This experiment changed. Refresh and try again.");
    await audit(tx, { actorUserId: userId, actorType: "user", action: "experiment.approved", resourceType: "experiment", resourceId: e.id });
  });
  return getExperiment(ctx, userId, e.id);
}

export async function startExperiment(ctx: AppContext, userId: string, id: string) {
  const e = await getOwned(ctx, userId, id);
  if (e.status !== "approved") throw new AppError(409, "invalid_transition", "Approve the experiment before you start it.");
  await ctx.db.$transaction(async (tx) => {
    await tx.experiment.update({ where: { id: e.id }, data: { status: "running", startedAt: new Date() } });
    if (e.opportunityId) await tx.opportunity.update({ where: { id: e.opportunityId }, data: { status: "testing" } });
  });
  return getExperiment(ctx, userId, e.id);
}

export async function recordResults(ctx: AppContext, userId: string, id: string, raw: unknown) {
  const e = await getOwned(ctx, userId, id);
  const input = RecordResultsSchema.parse(raw);
  if (e.status !== "running" && e.status !== "approved") throw new AppError(409, "invalid_transition", "Results can be recorded while an experiment is running.");
  for (const [arm, c] of [["original", input.original], ["variant", input.variant]] as const) {
    if (c.conversions > c.visitors) throw new AppError(400, "invalid_counts", `Conversions can't be more than visitors for the ${arm === "original" ? "original" : "changed"} version.`, { [`${arm}.conversions`]: "Must be no more than visitors." });
  }
  const metrics = [e.primaryMetric, ...e.secondaryMetrics];
  if (!metrics.includes(input.metric)) throw new AppError(400, "unknown_metric", "That metric isn't part of this experiment.");
  await ctx.db.$transaction(async (tx) => {
    if (e.status === "approved") {
      await tx.experiment.update({ where: { id: e.id }, data: { status: "running", startedAt: new Date() } });
      if (e.opportunityId) await tx.opportunity.update({ where: { id: e.opportunityId }, data: { status: "testing" } });
    }
    for (const v of e.variants) {
      const counts = v.key === "original" ? input.original : input.variant;
      const results = { ...((v.results as Record<string, unknown>) ?? {}), [input.metric]: counts };
      await tx.experimentVariant.update({ where: { id: v.id }, data: { results: results as Prisma.InputJsonValue } });
    }
  });
  return getExperiment(ctx, userId, e.id);
}

export async function completeExperiment(ctx: AppContext, userId: string, id: string, raw: unknown) {
  const e = await getOwned(ctx, userId, id);
  const input = CompleteSchema.parse(raw);
  if (e.status !== "running") throw new AppError(409, "invalid_transition", "Only a running experiment can be completed.");
  const outcome = experimentOutcome(e);
  if (!outcome) throw new AppError(422, "no_results", "Record visitors and conversions for both versions on the primary metric first.");
  await ctx.db.$transaction(async (tx) => {
    await tx.experiment.update({ where: { id: e.id }, data: { status: "completed", completedAt: new Date(), decision: input.decision, learning: input.learning } });
    if (e.opportunityId) {
      const shipped = input.decision === "ship" && outcome === "positive";
      await tx.opportunity.update({ where: { id: e.opportunityId }, data: { status: shipped ? "fixed" : "open", learning: input.learning } });
    }
    await audit(tx, { actorUserId: userId, actorType: "user", action: "experiment.completed", resourceType: "experiment", resourceId: e.id, metadata: { decision: input.decision, outcome } });
  });
  return getExperiment(ctx, userId, e.id);
}

export async function deleteExperiment(ctx: AppContext, userId: string, id: string) {
  const e = await getOwned(ctx, userId, id);
  if (e.status !== "draft") throw new AppError(409, "locked", "Only draft experiments can be deleted.");
  await ctx.db.experiment.delete({ where: { id: e.id } });
}

const lowerFirst = (t: string) => (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
