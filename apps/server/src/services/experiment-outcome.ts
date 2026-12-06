import type { Experiment, ExperimentVariant } from "@prisma/client";
import { compareProportions, type ExperimentMetric, type ExperimentResultDto } from "@firstfive/shared";

type Counts = { visitors: number; conversions: number };

function countsOf(v: ExperimentVariant | undefined, metric: string): Counts | null {
  const r = (v?.results as Record<string, Counts> | null | undefined)?.[metric];
  return r && Number.isInteger(r.visitors) && Number.isInteger(r.conversions) ? r : null;
}

/** Per-metric comparisons from recorded counts only; null comparison until both arms have counts. */
export function experimentResults(e: Experiment & { variants: ExperimentVariant[] }): ExperimentResultDto[] {
  const original = e.variants.find((v) => v.key === "original");
  const variant = e.variants.find((v) => v.key !== "original");
  const metrics = [...(e.primaryMetric ? [e.primaryMetric] : []), ...e.secondaryMetrics.filter((m) => m !== e.primaryMetric)];
  return metrics.map((metric) => {
    const o = countsOf(original, metric);
    const v = countsOf(variant, metric);
    const comparison = o && v && o.visitors > 0 && v.visitors > 0 ? compareProportions(o, v, e.minSamplePerVariant) : null;
    return {
      metric: metric as ExperimentMetric,
      primary: metric === e.primaryMetric,
      original: o,
      variant: v,
      comparison: comparison && {
        controlRate: comparison.controlRate,
        variantRate: comparison.variantRate,
        differencePp: comparison.differencePp,
        relativeChangePct: comparison.relativeChangePct,
        ciLowPp: comparison.ciLowPp,
        ciHighPp: comparison.ciHighPp,
        pValue: comparison.pValue,
        outcome: comparison.outcome,
        reason: comparison.reason,
      },
    };
  });
}

/** Outcome on the primary metric, or null until both arms have recorded counts. */
export function experimentOutcome(e: Experiment & { variants: ExperimentVariant[] }) {
  return experimentResults(e).find((r) => r.primary)?.comparison?.outcome ?? null;
}
