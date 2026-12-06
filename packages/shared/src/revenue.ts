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

/**
 * Landing-page calculator in percentage points: "from 2.4% to 3.0%" is +0.6
 * points, which is a 25% relative change. Same traffic and order value assumed.
 */
export interface RevenuePointsInput {
  visitors: number;
  /** Current purchase rate in percent, e.g. 2.4. */
  ratePct: number;
  /** Hypothetical improvement in percentage points, e.g. 0.6. */
  pointsPp: number;
  aov: number;
  /** Optional contribution margin in percent, e.g. 40. */
  marginPct?: number | null;
}

export interface RevenuePointsProjection {
  currentOrders: number;
  potentialOrders: number;
  additionalOrders: number;
  newRatePct: number;
  /** The same change as a relative improvement, in percent; null when the current rate is 0. */
  relativePct: number | null;
  additionalRevenue: number;
  /** Only when a margin is given. */
  additionalContribution: number | null;
}

export type RevenuePointsResult = { ok: true; value: RevenuePointsProjection } | { ok: false; errors: Partial<Record<keyof RevenuePointsInput, string>> };

export function projectRevenuePoints(input: RevenuePointsInput): RevenuePointsResult {
  const errors: Partial<Record<keyof RevenuePointsInput, string>> = {};
  const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
  if (!finite(input.visitors) || input.visitors < 0) errors.visitors = "Enter a number of visitors of 0 or more.";
  if (!finite(input.ratePct) || input.ratePct < 0 || input.ratePct > 100) errors.ratePct = "Enter a purchase rate between 0 and 100%.";
  if (!finite(input.pointsPp) || input.pointsPp < 0 || input.pointsPp > 100) errors.pointsPp = "Enter an improvement between 0 and 100 points.";
  else if (!errors.ratePct && input.ratePct + input.pointsPp > 100) errors.pointsPp = "That improvement would take the purchase rate above 100%.";
  if (!finite(input.aov) || input.aov < 0) errors.aov = "Enter an average order value of 0 or more.";
  const hasMargin = input.marginPct !== undefined && input.marginPct !== null;
  if (hasMargin && (!finite(input.marginPct) || input.marginPct! < 0 || input.marginPct! > 100)) errors.marginPct = "Enter a margin between 0 and 100%.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const r = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
  const currentOrders = (input.visitors * input.ratePct) / 100;
  const potentialOrders = (input.visitors * (input.ratePct + input.pointsPp)) / 100;
  const additionalOrders = potentialOrders - currentOrders;
  const additionalRevenue = additionalOrders * input.aov;
  return {
    ok: true,
    value: {
      currentOrders: r(currentOrders),
      potentialOrders: r(potentialOrders),
      additionalOrders: r(additionalOrders),
      newRatePct: r(input.ratePct + input.pointsPp, 4),
      relativePct: input.ratePct > 0 ? r((input.pointsPp / input.ratePct) * 100, 2) : null,
      additionalRevenue: r(additionalRevenue),
      additionalContribution: hasMargin ? r((additionalRevenue * input.marginPct!) / 100) : null,
    },
  };
}
