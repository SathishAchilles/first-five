import { describe, expect, it } from "vitest";
import { classifyChannel, referrerDomainOf } from "@firstfive/shared";

describe("classifyChannel", () => {
  it.each([
    [{ utmSource: "instagram", utmMedium: "paid_social" }, "instagram_ads"],
    [{ utmSource: "facebook", utmMedium: "cpc" }, "meta_ads"],
    [{ utmSource: "google", utmMedium: "cpc" }, "google_ads"],
    [{ utmSource: "instagram", utmMedium: "social" }, "social"],
    [{ utmSource: "newsletter", utmMedium: "email" }, "email"],
    [{ utmSource: "glowjournal", utmMedium: "referral" }, "referral"],
    [{ utmSource: "partner", utmMedium: "banner" }, "other"],
    [{ hasGclid: true }, "google_ads"],
    [{ hasFbclid: true }, "meta_ads"],
    [{ referrerDomain: "google.com" }, "organic_search"],
    [{ referrerDomain: "google.co.in" }, "organic_search"],
    [{ referrerDomain: "instagram.com" }, "social"],
    [{ referrerDomain: "glowjournal.in" }, "referral"],
    [{}, "direct"],
  ])("classifies %o as %s", (signals, channel) => {
    expect(classifyChannel(signals)).toBe(channel);
  });

  it("lets UTM win over click IDs and click IDs win over the referrer", () => {
    expect(classifyChannel({ utmSource: "instagram", utmMedium: "paid_social", hasGclid: true })).toBe("instagram_ads");
    expect(classifyChannel({ hasGclid: true, referrerDomain: "instagram.com" })).toBe("google_ads");
  });
});

describe("referrerDomainOf", () => {
  it("keeps only the bare domain", () => {
    expect(referrerDomainOf("https://www.google.com/search?q=vitamin+c+serum")).toBe("google.com");
    expect(referrerDomainOf("not a url")).toBeNull();
    expect(referrerDomainOf("")).toBeNull();
  });
});
