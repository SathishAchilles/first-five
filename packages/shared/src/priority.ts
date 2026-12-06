/**
 * Opportunity priority. Deterministic: reach × impact × evidence ÷ effort.
 * Returns each term so the UI can explain the rank. No revenue estimates.
 */
import type { Rating } from "./demo/skinco";

export type EvidenceStrength = "inconclusive" | "limited" | "supported";

export const IMPACT_WEIGHT: Record<Rating, number> = { low: 1, medium: 2, high: 3 };
export const EFFORT_WEIGHT: Record<Rating, number> = { low: 1, medium: 2, high: 3 };
export const EVIDENCE_WEIGHT: Record<EvidenceStrength, number> = { inconclusive: 0.5, limited: 0.8, supported: 1 };

export interface PriorityInput {
  affected: number;
  total: number;
  impact: Rating;
  effort: Rating;
  evidence: EvidenceStrength;
}

export interface PriorityScore {
  /** 0 to 300. */
  score: number;
  reachPct: number;
  impactWeight: number;
  effortWeight: number;
  evidenceWeight: number;
}

export function scoreOpportunity(i: PriorityInput): PriorityScore {
  const reach = i.total > 0 ? Math.min(1, Math.max(0, i.affected / i.total)) : 0;
  const impactWeight = IMPACT_WEIGHT[i.impact];
  const effortWeight = EFFORT_WEIGHT[i.effort];
  const evidenceWeight = EVIDENCE_WEIGHT[i.evidence];
  const score = (reach * 100 * impactWeight * evidenceWeight) / effortWeight;
  return { score: Math.round(score * 10) / 10, reachPct: Math.round(reach * 1000) / 10, impactWeight, effortWeight, evidenceWeight };
}
