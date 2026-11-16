import { describe, expect, it } from "vitest";
import { codingAssistantPrompt } from "../../apps/server/src/services/reports";
import { FINDING_SCORER_SYSTEM, MAP_SYSTEM, Q2_SYSTEM, platformClause, q2PlatformClause } from "../../apps/server/src/ux-director/prompts";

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

describe("participant-facing wording on app studies", () => {
  it("keeps the Q2 prompt byte-identical for websites and asks for screens in apps", () => {
    expect(Q2_SYSTEM + q2PlatformClause("web")).toBe(Q2_SYSTEM);
    expect(q2PlatformClause(undefined)).toBe("");
    const android = q2PlatformClause("android");
    expect(android).toContain("Android app, not on a website");
    expect(android).toContain('say "screen" instead of "page"');
    expect(q2PlatformClause("ios")).toContain("iOS app");
  });
  it("names the app instead of the website in the coding-assistant fallback", () => {
    const finding = { title: "Not now does nothing", observed: "Three testers tapped it twice.", suggestion: null, retestMetric: null };
    const web = codingAssistantPrompt({ websiteUrl: "https://acme.app/", task: "Sign up.", finding });
    expect(web.split("\n")[0]).toBe('I\'m improving my website (https://acme.app/). In a usability test, participants were asked to: "Sign up.".');
    expect(codingAssistantPrompt({ websiteUrl: "https://acme.app/", app: null, task: "Sign up.", finding })).toBe(web);
    const app = codingAssistantPrompt({ websiteUrl: "https://acme.example/ff", app: { platform: "android", appId: "com.acme.shop" }, task: "Sign up.", finding });
    expect(app.split("\n")[0]).toBe('I\'m improving my Android app (com.acme.shop). In a usability test, participants were asked to: "Sign up.".');
    expect(app).not.toContain("website");
  });
});
