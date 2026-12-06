/**
 * Experiment outcome maths. Deterministic and shared by the server and the web
 * app; no model ever computes or changes these figures.
 */

export interface ProportionInput {
  visitors: number;
  conversions: number;
}

export type ExperimentOutcome = "positive" | "negative" | "inconclusive";

export interface ProportionComparison {
  controlRate: number;
  variantRate: number;
  /** Variant minus control, in percentage points. */
  differencePp: number;
  /** Observed relative change in percent; null when the control rate is 0. */
  relativeChangePct: number | null;
  /** 95% interval for the difference, in percentage points. */
  ciLowPp: number;
  ciHighPp: number;
  /** Two-sided p-value from a pooled two-proportion z-test; null when undefined. */
  pValue: number | null;
  z: number | null;
  outcome: ExperimentOutcome;
  /** Plain reason when the outcome is inconclusive. */
  reason: string | null;
}

const Z_95 = 1.959963984540054;

/** Standard normal CDF (Abramowitz and Stegun 7.1.26 via erf). */
function normalCdf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

function valid(p: ProportionInput) {
  return Number.isInteger(p.visitors) && Number.isInteger(p.conversions) && p.visitors >= 0 && p.conversions >= 0 && p.conversions <= p.visitors;
}

const round = (n: number, d = 4) => Math.round(n * 10 ** d) / 10 ** d;

export function compareProportions(control: ProportionInput, variant: ProportionInput, minSamplePerVariant = 0): ProportionComparison {
  if (!valid(control) || !valid(variant)) throw new Error("Counts must be whole numbers with conversions between 0 and visitors.");
  const p1 = control.visitors ? control.conversions / control.visitors : 0;
  const p2 = variant.visitors ? variant.conversions / variant.visitors : 0;
  const diff = p2 - p1;
  const base = {
    controlRate: round(p1 * 100),
    variantRate: round(p2 * 100),
    differencePp: round(diff * 100),
    relativeChangePct: p1 > 0 ? round((diff / p1) * 100, 2) : null,
  };
  if (control.visitors === 0 || variant.visitors === 0) {
    return { ...base, ciLowPp: 0, ciHighPp: 0, pValue: null, z: null, outcome: "inconclusive", reason: "No visitors recorded yet." };
  }
  const seDiff = Math.sqrt((p1 * (1 - p1)) / control.visitors + (p2 * (1 - p2)) / variant.visitors);
  const ciLow = diff - Z_95 * seDiff;
  const ciHigh = diff + Z_95 * seDiff;
  const pooled = (control.conversions + variant.conversions) / (control.visitors + variant.visitors);
  const sePooled = Math.sqrt(pooled * (1 - pooled) * (1 / control.visitors + 1 / variant.visitors));
  const z = sePooled > 0 ? diff / sePooled : null;
  const pValue = z === null ? null : round(2 * (1 - normalCdf(Math.abs(z))), 6);
  let outcome: ExperimentOutcome;
  let reason: string | null = null;
  if (control.visitors < minSamplePerVariant || variant.visitors < minSamplePerVariant) {
    outcome = "inconclusive";
    reason = "Not enough visitors yet.";
  } else if (seDiff === 0 || (ciLow <= 0 && ciHigh >= 0)) {
    outcome = "inconclusive";
    reason = "The difference could be chance: the 95% range includes no change.";
  } else {
    outcome = diff > 0 ? "positive" : "negative";
  }
  return { ...base, ciLowPp: round(ciLow * 100), ciHighPp: round(ciHigh * 100), pValue, z: z === null ? null : round(z, 3), outcome, reason };
}
