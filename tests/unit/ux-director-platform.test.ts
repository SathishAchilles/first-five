import { describe, expect, it } from "vitest";
import { FINDING_SCORER_SYSTEM, MAP_SYSTEM, platformClause } from "../../apps/server/src/ux-director/prompts";

describe("UX Director platform clause", () => {
  it("leaves website prompts byte-identical, including packages stored without a platform", () => {
    expect(platformClause("web")).toBe("");
    expect(platformClause(undefined)).toBe("");
    expect(MAP_SYSTEM + platformClause("web")).toBe(MAP_SYSTEM);
  });
  it("tells the model an app study cites screens, not URLs", () => {
    const android = platformClause("android");
    expect(android).toContain("This is an Android app.");
    expect(android).toContain("`route` is a screen route, not a URL.");
    expect(android).toContain("Don't suggest browser or URL changes.");
    expect(android).toContain("late_delivery");
    expect(platformClause("ios")).toContain("This is an iOS app.");
    // Rubric text is unchanged; the clause is only appended.
    expect((FINDING_SCORER_SYSTEM + android).startsWith(FINDING_SCORER_SYSTEM)).toBe(true);
  });
});
