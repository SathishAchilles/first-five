import { describe, expect, it } from "vitest";
import { scoreOpportunity } from "@firstfive/shared";

describe("scoreOpportunity", () => {
  it("ranks wider reach above narrower reach at equal ratings", () => {
    const a = scoreOpportunity({ affected: 142, total: 320, impact: "high", effort: "low", evidence: "supported" });
    const b = scoreOpportunity({ affected: 61, total: 320, impact: "high", effort: "low", evidence: "supported" });
    expect(a.score).toBeGreaterThan(b.score);
    expect(a.reachPct).toBeCloseTo(44.4, 1);
  });

  it("re-ranks when effort changes", () => {
    const a = scoreOpportunity({ affected: 142, total: 320, impact: "high", effort: "high", evidence: "supported" });
    const b = scoreOpportunity({ affected: 61, total: 320, impact: "high", effort: "low", evidence: "supported" });
    expect(b.score).toBeGreaterThan(a.score);
  });

  it("returns zero reach with no sessions", () => {
    expect(scoreOpportunity({ affected: 3, total: 0, impact: "high", effort: "low", evidence: "limited" }).score).toBe(0);
  });
});
