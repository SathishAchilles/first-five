import { describe, expect, it } from "vitest";
import { compareProportions, SKIN_AND_CO } from "@firstfive/shared";

describe("compareProportions", () => {
  it("calls the headline skin-type experiment positive (1.8% vs 2.3%, +27.8%)", () => {
    const r = compareProportions({ visitors: 12_000, conversions: 216 }, { visitors: 12_000, conversions: 276 }, 5_000);
    expect(r.controlRate).toBe(1.8);
    expect(r.variantRate).toBe(2.3);
    expect(r.differencePp).toBeCloseTo(0.5, 6);
    expect(r.relativeChangePct).toBeCloseTo(27.78, 2);
    expect(r.ciLowPp).toBeGreaterThan(0);
    expect(r.z).toBeCloseTo(2.73, 1);
    expect(r.pValue!).toBeLessThan(0.01);
    expect(r.outcome).toBe("positive");
  });

  it("calls a small difference inconclusive", () => {
    const r = compareProportions({ visitors: 8_000, conversions: 144 }, { visitors: 8_000, conversions: 152 }, 5_000);
    expect(r.ciLowPp).toBeLessThan(0);
    expect(r.ciHighPp).toBeGreaterThan(0);
    expect(r.outcome).toBe("inconclusive");
  });

  it("calls a clearly worse variant negative", () => {
    const r = compareProportions({ visitors: 10_000, conversions: 180 }, { visitors: 10_000, conversions: 130 }, 5_000);
    expect(r.z).toBeCloseTo(-2.86, 1);
    expect(r.ciHighPp).toBeLessThan(0);
    expect(r.outcome).toBe("negative");
  });

  it("is inconclusive below the minimum sample whatever the rates", () => {
    const r = compareProportions({ visitors: 400, conversions: 4 }, { visitors: 400, conversions: 40 }, 1_000);
    expect(r.outcome).toBe("inconclusive");
    expect(r.reason).toBe("Not enough visitors yet.");
  });

  it("handles zero visitors without NaN", () => {
    const r = compareProportions({ visitors: 0, conversions: 0 }, { visitors: 0, conversions: 0 });
    expect(r.outcome).toBe("inconclusive");
    expect(Number.isNaN(r.controlRate)).toBe(false);
    expect(r.relativeChangePct).toBeNull();
  });

  it("rejects conversions above visitors", () => {
    expect(() => compareProportions({ visitors: 200, conversions: 300 }, { visitors: 200, conversions: 10 })).toThrow();
  });

  it("matches the seeded experiments' stated decisions", () => {
    const expected = { exp_ingredients: "inconclusive", exp_delivery: "positive", exp_popup: "negative" } as const;
    for (const e of SKIN_AND_CO.experiments) {
      const [o, v] = e.variants;
      const r = compareProportions(o.results[e.primaryMetric]!, v.results[e.primaryMetric]!, e.minSamplePerVariant);
      expect(r.outcome).toBe(expected[e.key as keyof typeof expected]);
    }
  });
});
