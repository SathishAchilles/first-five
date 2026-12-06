/** Landing-page revenue calculator. Illustrative only: same traffic and AOV assumed. */

export interface RevenueInput {
  visitors: number;
  /** Current conversion rate in percent, e.g. 2 for 2%. */
  conversionPct: number;
  aov: number;
  /** Assumed relative improvement in percent, e.g. 10 for +10% relative. */
  relativeImprovementPct: number;
}

export interface RevenueProjection {
  currentOrders: number;
  currentRevenue: number;
  improvedConversionPct: number;
  /** Improved minus current rate, in percentage points. */
  changePp: number;
  additionalOrders: number;
  additionalRevenue: number;
  projectedRevenue: number;
}

export type RevenueResult = { ok: true; value: RevenueProjection } | { ok: false; errors: Partial<Record<keyof RevenueInput, string>> };

export function projectRevenue(input: RevenueInput): RevenueResult {
  const errors: Partial<Record<keyof RevenueInput, string>> = {};
  const finite = (n: number) => typeof n === "number" && Number.isFinite(n);
  if (!finite(input.visitors) || input.visitors < 0) errors.visitors = "Enter a number of visitors of 0 or more.";
  if (!finite(input.conversionPct) || input.conversionPct < 0 || input.conversionPct > 100) errors.conversionPct = "Enter a conversion rate between 0 and 100%.";
  if (!finite(input.aov) || input.aov < 0) errors.aov = "Enter an average order value of 0 or more.";
  if (!finite(input.relativeImprovementPct) || input.relativeImprovementPct < 0 || input.relativeImprovementPct > 500)
    errors.relativeImprovementPct = "Enter an improvement between 0 and 500%.";
  if (!errors.conversionPct && !errors.relativeImprovementPct && input.conversionPct * (1 + input.relativeImprovementPct / 100) > 100)
    errors.relativeImprovementPct = "That improvement would take conversion above 100%.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const rate = input.conversionPct / 100;
  const improvedRate = rate * (1 + input.relativeImprovementPct / 100);
  const currentOrders = input.visitors * rate;
  const improvedOrders = input.visitors * improvedRate;
  const currentRevenue = currentOrders * input.aov;
  const projectedRevenue = improvedOrders * input.aov;
  const r = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
  return {
    ok: true,
    value: {
      currentOrders: r(currentOrders),
      currentRevenue: r(currentRevenue),
      improvedConversionPct: r(improvedRate * 100, 4),
      changePp: r((improvedRate - rate) * 100, 4),
      additionalOrders: r(improvedOrders - currentOrders),
      additionalRevenue: r(projectedRevenue - currentRevenue),
      projectedRevenue: r(projectedRevenue),
    },
  };
}
