import { describe, expect, it } from "vitest";
import { compareProportions, SKIN_AND_CO, STORE_METRICS } from "@firstfive/shared";

describe("VELORA dataset", () => {
  it("channel totals add up to the store metrics", () => {
    expect(SKIN_AND_CO.channels.reduce((n, c) => n + c.visitors, 0)).toBe(STORE_METRICS.visitors);
    expect(SKIN_AND_CO.channels.reduce((n, c) => n + c.orders, 0)).toBe(STORE_METRICS.orders);
    expect(STORE_METRICS.conversionPct).toBe(2.4);
  });

  it("daily channel rows sum to each channel's totals", () => {
    for (const c of SKIN_AND_CO.channels) {
      const days = SKIN_AND_CO.channelDays.filter((d) => d.channel === c.key);
      expect(days).toHaveLength(STORE_METRICS.periodDays);
      expect(days.reduce((n, d) => n + d.visitors, 0)).toBe(c.visitors);
      expect(days.reduce((n, d) => n + d.orders, 0)).toBe(c.orders);
      expect(days.every((d) => d.orders <= d.visitors && d.visitors >= 0)).toBe(true);
    }
  });

  it("store conversion equals the headline experiment's original rate (2.4% vs 3.0%)", () => {
    const [o, v] = SKIN_AND_CO.headlineExperiment.variants;
    const c = compareProportions(o.results.purchase_conversion!, v.results.purchase_conversion!, SKIN_AND_CO.headlineExperiment.minSamplePerVariant);
    expect(c.controlRate).toBe(STORE_METRICS.conversionPct);
    expect(c.variantRate).toBe(3);
    expect(c.outcome).toBe("inconclusive");
  });

  it("every opportunity has one of the four actions, and all four appear", () => {
    expect(new Set(SKIN_AND_CO.opportunities.map((o) => o.action))).toEqual(new Set(["review_ads", "improve_page", "review_offer", "keep_investigating"]));
  });

  it("sessions match the problem counts and channel session counts", () => {
    expect(SKIN_AND_CO.sessions).toHaveLength(SKIN_AND_CO.channels.reduce((n, c) => n + c.sessions, 0));
    for (const p of SKIN_AND_CO.problems) {
      expect(SKIN_AND_CO.sessions.filter((s) => s.problem === p.key)).toHaveLength(p.affectedSessions);
    }
    expect(SKIN_AND_CO.mainProblem.affectedSessions).toBe(9);
    expect(SKIN_AND_CO.mainProblem.outOf).toBe(SKIN_AND_CO.sessions.filter((s) => s.channel === "organic_search").length);
    for (const c of SKIN_AND_CO.channels) expect(SKIN_AND_CO.sessions.filter((s) => s.channel === c.key)).toHaveLength(c.sessions);
  });

  it("every main-problem quote appears in recorded feedback", () => {
    const said = new Set(SKIN_AND_CO.sessions.map((s) => s.feedback));
    for (const q of ["I couldn't find whether it's fragrance-free.", "Is there any fragrance in this?", "Where's the full ingredient list?"]) {
      expect(said.has(q)).toBe(true);
    }
  });

  it("completed sessions reach the goal and dropped ones don't", () => {
    for (const s of SKIN_AND_CO.sessions) {
      expect(s.events.some((e) => e.name === "ff_goal_reached")).toBe(s.completed);
      expect(s.events.every((e, i, a) => i === 0 || e.offsetSec >= a[i - 1]!.offsetSec)).toBe(true);
    }
  });

  it("labels sessions in order", () => {
    expect(SKIN_AND_CO.sessions[0]!.label).toBe("Shopper 001");
    expect(SKIN_AND_CO.sessions[119]!.label).toBe("Shopper 120");
    const featured = SKIN_AND_CO.sessions[0]!;
    expect(featured).toMatchObject({ channel: "organic_search", problem: "missing_info", completed: false, feedback: "I couldn't find whether it's fragrance-free." });
  });
});
