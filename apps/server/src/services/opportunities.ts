/**
 * Opportunities: problems worth fixing, ranked by a deterministic score
 * (reach × impact × evidence ÷ effort). Created from findings with a
 * suggestion when a report is approved, scored ready or published; owners can
 * add their own. No revenue estimates are ever produced here.
 */
import { Prisma, type Opportunity } from "@prisma/client";
import { scoreOpportunity, type OpportunityDto } from "@firstfive/shared";
import { z } from "zod";
import type { AppContext } from "../context";
import { AppError } from "../lib/errors";
import { experimentOutcome } from "./experiment-outcome";
import { getOwnedProject } from "./projects";

type Tx = Prisma.TransactionClient | AppContext["db"];

const RATING = z.enum(["low", "medium", "high"]);
const STATUS = z.enum(["open", "planned", "testing", "fixed", "dismissed"]);
const ACTION = z.enum(["review_ads", "improve_page", "review_offer", "keep_investigating"]);

export const CreateOpportunitySchema = z.object({
  title: z.string().trim().min(3).max(160),
  problem: z.string().trim().min(3).max(500),
  suggestion: z.string().trim().max(1000).optional(),
  impact: RATING.optional(),
  effort: RATING.optional(),
  action: ACTION.optional(),
});

export const UpdateOpportunitySchema = z
  .object({ title: z.string().trim().min(3).max(160), impact: RATING, effort: RATING, status: STATUS, action: ACTION, suggestion: z.string().trim().max(1000).nullable() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update.");

/** Checkout and cart problems stop a purchase outright; product-page problems usually delay it. */
export function defaultImpact(text: string): "low" | "medium" | "high" {
  const t = text.toLowerCase();
  if (/(checkout|cart|bag|payment|pay |delivery|shipping|order)/.test(t)) return "high";
  if (/(product|price|review|skin|size|ingredient|detail)/.test(t)) return "medium";
  return "low";
}

function titleFrom(suggestion: string, fallback: string) {
  const first = suggestion.split(/(?<=[.!?])\s/)[0]!.replace(/[.!?]$/, "").trim();
  const t = first.length >= 3 ? first : fallback;
  return t.length > 160 ? `${t.slice(0, 157)}…` : t;
}

/** Creates or refreshes one opportunity per finding with a suggestion; keeps owner-edited impact and effort. */
export async function syncOpportunitiesFromReport(db: Tx, reportId: string) {
  const report = await db.report.findUnique({ where: { id: reportId }, include: { findings: true, study: true } });
  if (!report) return { created: 0, updated: 0 };
  const totalSessions = await db.studySession.count({ where: { studyId: report.studyId, isRepeat: false, status: { in: ["completed", "dropped"] } } });
  let created = 0;
  let updated = 0;
  for (const f of report.findings) {
    if (!f.suggestion) continue;
    const affectedCount = new Set(f.supportingSessionIds).size;
    const base = {
      problem: f.title,
      suggestion: f.suggestion,
      quotes: f.quotes as Prisma.InputJsonValue,
      supportingSessionIds: [...new Set(f.supportingSessionIds)],
      affectedCount,
      totalSessions,
      evidenceStrength: f.evidenceStrength,
    };
    const existing = await db.opportunity.findUnique({ where: { findingId: f.id } });
    if (existing) {
      await db.opportunity.update({
        where: { id: existing.id },
        data: { ...base, ...(existing.impactEdited ? {} : { impact: defaultImpact(`${f.title} ${f.observed}`) }) },
      });
      updated++;
    } else {
      await db.opportunity.create({
        data: {
          ...base,
          projectId: report.study.projectId,
          studyId: report.studyId,
          findingId: f.id,
          title: titleFrom(f.suggestion, f.title),
          impact: defaultImpact(`${f.title} ${f.observed}`),
          effort: "medium",
          // One or two answers are a clue, not a pattern: investigate before changing the page.
          action: f.evidenceStrength === "inconclusive" ? "keep_investigating" : "improve_page",
        },
      });
      created++;
    }
  }
  return { created, updated };
}

async function getOwnedOpportunity(ctx: AppContext, userId: string, id: string) {
  const o = await ctx.db.opportunity.findFirst({ where: { id, project: { ownerId: userId } } });
  if (!o) throw new AppError(404, "not_found", "Opportunity not found.");
  return o;
}

export async function listOpportunities(ctx: AppContext, userId: string, projectId: string): Promise<OpportunityDto[]> {
  const project = await getOwnedProject(ctx, userId, projectId);
  const rows = await ctx.db.opportunity.findMany({
    where: { projectId: project.id },
    include: { experiments: { include: { variants: true }, orderBy: { createdAt: "desc" } } },
  });
  const sessionIds = [...new Set(rows.flatMap((r) => r.supportingSessionIds))];
  const sessions = sessionIds.length
    ? await ctx.db.studySession.findMany({ where: { id: { in: sessionIds }, study: { projectId: project.id } }, select: { id: true, status: true, invite: { select: { label: true } } } })
    : [];
  const byId = new Map(sessions.map((s) => [s.id, s]));
  const dtos = rows.map((r) => toDto(r, byId));
  // Fixed and dismissed work sinks below anything still open, planned or testing, whatever its score.
  const closed = (d: OpportunityDto) => (d.status === "fixed" || d.status === "dismissed" ? 1 : 0);
  dtos.sort((a, b) => closed(a) - closed(b) || b.priority.score - a.priority.score || b.affectedCount - a.affectedCount || a.title.localeCompare(b.title));
  return dtos.map((d, i) => ({ ...d, rank: i + 1 }));
}

function toDto(
  r: Opportunity & { experiments: (Prisma.ExperimentGetPayload<{ include: { variants: true } }>)[] },
  sessions: Map<string, { id: string; status: OpportunityDto["supportingSessions"][number]["status"]; invite: { label: string } }>,
): OpportunityDto {
  const evidence = (["inconclusive", "limited", "supported"].includes(r.evidenceStrength) ? r.evidenceStrength : "inconclusive") as OpportunityDto["evidenceStrength"];
  return {
    id: r.id,
    projectId: r.projectId,
    studyId: r.studyId,
    findingId: r.findingId,
    title: r.title,
    problem: r.problem,
    suggestion: r.suggestion,
    step: r.step,
    quotes: (r.quotes as OpportunityDto["quotes"]) ?? [],
    supportingSessions: r.supportingSessionIds
      .map((id) => sessions.get(id))
      .filter((s): s is NonNullable<typeof s> => s != null)
      .map((s) => ({ id: s.id, label: s.invite.label, status: s.status })),
    affectedCount: r.affectedCount,
    totalSessions: r.totalSessions,
    evidenceStrength: evidence,
    action: (["review_ads", "improve_page", "review_offer", "keep_investigating"].includes(r.action) ? r.action : "improve_page") as OpportunityDto["action"],
    impact: r.impact,
    effort: r.effort,
    status: r.status,
    learning: r.learning,
    ownerAdded: r.ownerAdded,
    rank: 0,
    priority: scoreOpportunity({ affected: r.affectedCount, total: r.totalSessions, impact: r.impact, effort: r.effort, evidence }),
    experiments: r.experiments.map((e) => ({ id: e.id, name: e.name, status: e.status, outcome: experimentOutcome(e) })),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function createOpportunity(ctx: AppContext, userId: string, projectId: string, raw: unknown) {
  const project = await getOwnedProject(ctx, userId, projectId);
  const input = CreateOpportunitySchema.parse(raw);
  const o = await ctx.db.opportunity.create({
    data: {
      projectId: project.id,
      title: input.title,
      problem: input.problem,
      suggestion: input.suggestion || null,
      impact: input.impact ?? defaultImpact(`${input.title} ${input.problem}`),
      effort: input.effort ?? "medium",
      impactEdited: Boolean(input.impact),
      effortEdited: Boolean(input.effort),
      action: input.action ?? "improve_page",
      ownerAdded: true,
      evidenceStrength: "inconclusive",
    },
  });
  return (await listOpportunities(ctx, userId, project.id)).find((d) => d.id === o.id)!;
}

export async function updateOpportunity(ctx: AppContext, userId: string, id: string, raw: unknown) {
  const o = await getOwnedOpportunity(ctx, userId, id);
  const input = UpdateOpportunitySchema.parse(raw);
  await ctx.db.opportunity.update({
    where: { id: o.id },
    data: {
      ...input,
      ...(input.impact ? { impactEdited: true } : {}),
      ...(input.effort ? { effortEdited: true } : {}),
    },
  });
  return (await listOpportunities(ctx, userId, o.projectId)).find((d) => d.id === o.id)!;
}

export async function deleteOpportunity(ctx: AppContext, userId: string, id: string) {
  const o = await getOwnedOpportunity(ctx, userId, id);
  if (!o.ownerAdded) throw new AppError(409, "from_evidence", "Opportunities that come from a report can be dismissed, not deleted.");
  await ctx.db.opportunity.delete({ where: { id: o.id } });
}
