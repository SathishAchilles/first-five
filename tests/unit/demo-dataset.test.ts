import { describe, expect, it } from "vitest";
import { compareProportions, NEUTRAL_AFTER_VISIT, SKIN_AND_CO, STORE_METRICS } from "@firstfive/shared";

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

  it("after-visit answers are never a copy of the in-page answer", () => {
    for (const p of SKIN_AND_CO.problems) {
      expect(p.afterVisit.length).toBeGreaterThan(0);
      for (const a of p.afterVisit) {
        expect(p.quotes).not.toContain(a);
        expect(a).not.toMatch(/[—–]/);
      }
    }
    for (const s of SKIN_AND_CO.sessions) {
      if (s.afterVisit) expect(s.afterVisit).not.toBe(s.feedback);
      if (s.problem) expect(SKIN_AND_CO.problems.find((p) => p.key === s.problem)!.afterVisit).toContain(s.afterVisit);
      else if (s.afterVisit) expect(NEUTRAL_AFTER_VISIT).toContain(s.afterVisit);
      if (!s.completed && !s.problem) expect(s.afterVisit).toBeNull();
    }
    expect(SKIN_AND_CO.sessions.some((s) => !s.problem && s.afterVisit)).toBe(true);
  });

  it("the featured shopper's events match the story timeline", () => {
    const toSec = (at: string) => Number(at.slice(0, 2)) * 60 + Number(at.slice(3));
    const featured = SKIN_AND_CO.sessions[0]!;
    const at = (name: string, n = 0) => featured.events.filter((e) => e.name === name)[n]!.offsetSec;
    const clicks = featured.events.filter((e) => e.name === "ff_element_clicked");
    expect(clicks.map((c) => [c.elementKey, c.offsetSec])).toEqual([
      ["tab-ingredients", toSec("00:31")],
      ["tab-reviews", toSec("01:24")],
      ["tab-ingredients", toSec("01:58")],
    ]);
    expect(featured.events[0]).toMatchObject({ name: "ff_page_viewed", offsetSec: 0 });
    expect(at("ff_prompt_shown")).toBe(toSec(SKIN_AND_CO.storyJourney.find((s) => s.kind === "asked")!.at));
    expect(at("ff_prompt_answered")).toBe(toSec(SKIN_AND_CO.storyJourney.find((s) => s.kind === "confirmed")!.at));
    expect(featured.events.find((e) => e.name === "ff_prompt_answered")!.prompt!.answer).toBe(SKIN_AND_CO.storyJourney.find((s) => s.kind === "confirmed")!.text);
  });
});
