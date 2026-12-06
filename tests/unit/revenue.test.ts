import { describe, expect, it } from "vitest";
import { projectRevenue } from "@firstfive/shared";

describe("projectRevenue", () => {
  it("matches the spec's worked example", () => {
    const r = projectRevenue({ visitors: 50_000, conversionPct: 2, aov: 1_200, relativeImprovementPct: 10 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.currentOrders).toBe(1_000);
    expect(r.value.currentRevenue).toBe(1_200_000);
    expect(r.value.improvedConversionPct).toBeCloseTo(2.2, 6);
    expect(r.value.changePp).toBeCloseTo(0.2, 6);
    expect(r.value.additionalOrders).toBe(100);
    expect(r.value.additionalRevenue).toBe(120_000);
    expect(r.value.projectedRevenue).toBe(1_320_000);
  });

  it("treats the improvement as relative, not percentage points", () => {
    const r = projectRevenue({ visitors: 10_000, conversionPct: 1.8, aov: 1_050, relativeImprovementPct: 27.8 });
    expect(r.ok && r.value.improvedConversionPct).toBeCloseTo(2.3004, 3);
  });

  it.each([
    [{ visitors: -1, conversionPct: 2, aov: 100, relativeImprovementPct: 10 }, "visitors"],
    [{ visitors: 100, conversionPct: 120, aov: 100, relativeImprovementPct: 10 }, "conversionPct"],
    [{ visitors: 100, conversionPct: 2, aov: Number.NaN, relativeImprovementPct: 10 }, "aov"],
    [{ visitors: 100, conversionPct: 60, aov: 100, relativeImprovementPct: 100 }, "relativeImprovementPct"],
  ])("rejects invalid input %#", (input, field) => {
    const r = projectRevenue(input);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[field as keyof typeof r.errors]).toBeTruthy();
  });
});
