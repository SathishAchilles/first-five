import { describe, expect, it } from "vitest";
import { compareProportions, SKIN_AND_CO, STORE_METRICS } from "@firstfive/shared";

describe("Skin & Co. dataset", () => {
  it("channel totals add up to the store metrics", () => {
    expect(SKIN_AND_CO.channels.reduce((n, c) => n + c.visitors, 0)).toBe(STORE_METRICS.visitors);
    expect(SKIN_AND_CO.channels.reduce((n, c) => n + c.orders, 0)).toBe(STORE_METRICS.orders);
    expect(STORE_METRICS.conversionPct).toBe(1.8);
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

  it("store conversion equals the headline experiment's control rate", () => {
    const control = SKIN_AND_CO.headlineExperiment.variants[0].results.purchase_conversion!;
    expect(compareProportions(control, control).controlRate).toBe(STORE_METRICS.conversionPct);
  });

  it("sessions match the problem counts and channel session counts", () => {
    expect(SKIN_AND_CO.sessions).toHaveLength(SKIN_AND_CO.channels.reduce((n, c) => n + c.sessions, 0));
    for (const p of SKIN_AND_CO.problems) {
      expect(SKIN_AND_CO.sessions.filter((s) => s.problem === p.key)).toHaveLength(p.affectedSessions);
    }
    expect(SKIN_AND_CO.mainProblem.affectedSessions).toBe(142);
    for (const c of SKIN_AND_CO.channels) expect(SKIN_AND_CO.sessions.filter((s) => s.channel === c.key)).toHaveLength(c.sessions);
  });

  it("every main-problem quote appears in recorded feedback", () => {
    const said = new Set(SKIN_AND_CO.sessions.map((s) => s.feedback));
    for (const q of ["Is it safe for sensitive skin?", "Can I use this on dry skin?", "I can't find my skin type.", "Will this cause irritation?"]) {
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
    expect(SKIN_AND_CO.sessions[319]!.label).toBe("Shopper 320");
  });
});
