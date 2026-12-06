import { describe, expect, it } from "vitest";
import { projectRevenuePoints, projectRevenue } from "@firstfive/shared";

describe("projectRevenuePoints", () => {
  it("treats the improvement as percentage points, not a relative lift", () => {
    const r = projectRevenuePoints({ visitors: 18_000, ratePct: 2.4, pointsPp: 0.6, aov: 34, marginPct: 40 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.currentOrders).toBe(432);
    expect(r.value.potentialOrders).toBe(540);
    expect(r.value.additionalOrders).toBe(108);
    expect(r.value.newRatePct).toBe(3);
    expect(r.value.relativePct).toBe(25);
    expect(r.value.additionalRevenue).toBe(3672);
    expect(r.value.additionalContribution).toBe(1468.8);
  });

  it("leaves contribution empty without a margin", () => {
    const r = projectRevenuePoints({ visitors: 10_000, ratePct: 2, pointsPp: 0.5, aov: 50 });
    expect(r.ok && r.value.additionalContribution).toBe(null);
    expect(r.ok && r.value.additionalRevenue).toBe(2500);
    expect(r.ok && r.value.relativePct).toBe(25);
  });

  it("reports no relative change from a zero base", () => {
    const r = projectRevenuePoints({ visitors: 1000, ratePct: 0, pointsPp: 1, aov: 10 });
    expect(r.ok && r.value.relativePct).toBe(null);
    expect(r.ok && r.value.additionalOrders).toBe(10);
  });

  it("rejects impossible input", () => {
    const bad = projectRevenuePoints({ visitors: -1, ratePct: 120, pointsPp: 1, aov: Number.NaN, marginPct: 140 });
    expect(bad.ok).toBe(false);
    if (bad.ok) return;
    expect(Object.keys(bad.errors).sort()).toEqual(["aov", "marginPct", "ratePct", "visitors"]);
    const over = projectRevenuePoints({ visitors: 100, ratePct: 99.5, pointsPp: 1, aov: 10 });
    expect(over.ok ? null : over.errors.pointsPp).toMatch(/above 100%/);
  });

  it("agrees with the relative calculator on the same change", () => {
    const pts = projectRevenuePoints({ visitors: 50_000, ratePct: 2, pointsPp: 0.2, aov: 1200 });
    const rel = projectRevenue({ visitors: 50_000, conversionPct: 2, aov: 1200, relativeImprovementPct: 10 });
    expect(pts.ok && rel.ok && pts.value.additionalRevenue).toBe(rel.ok ? rel.value.additionalRevenue : -1);
  });
});
