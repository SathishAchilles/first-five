/**
 * Acquisition channel rules. Fixed and documented: explicit UTM values win,
 * then ad click IDs, then the referring domain. Only a referrer's domain is
 * ever stored, never its path or query.
 */
import type { ChannelKey } from "./demo/skinco";

export const ACQUISITION_CHANNELS: { key: ChannelKey; label: string }[] = [
  { key: "instagram_ads", label: "Instagram ads" },
  { key: "meta_ads", label: "Meta ads" },
  { key: "google_ads", label: "Google Ads" },
  { key: "organic_search", label: "Organic search" },
  { key: "social", label: "Social (organic)" },
  { key: "referral", label: "Referrals" },
  { key: "email", label: "Email" },
  { key: "direct", label: "Direct" },
  { key: "other", label: "Other" },
];

export const CHANNEL_LABELS: Record<ChannelKey, string> = Object.fromEntries(ACQUISITION_CHANNELS.map((c) => [c.key, c.label])) as Record<ChannelKey, string>;

export interface AcquisitionSignals {
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  hasGclid?: boolean;
  hasFbclid?: boolean;
  referrerDomain?: string | null;
}

const SEARCH_DOMAINS = ["google.", "bing.com", "duckduckgo.com", "yahoo.com", "ecosia.org", "yandex."];
const SOCIAL_DOMAINS = ["instagram.com", "facebook.com", "fb.com", "t.co", "twitter.com", "x.com", "linkedin.com", "youtube.com", "pinterest.", "reddit.com", "whatsapp.com"];
const PAID_MEDIUMS = ["cpc", "ppc", "paid", "paid_social", "paidsocial", "paid-social", "cpm", "display", "ads", "ad"];

const lc = (s?: string | null) => (s ?? "").trim().toLowerCase();
const matches = (domain: string, list: string[]) => list.some((d) => (d.endsWith(".") ? domain.includes(d) : domain === d || domain.endsWith(`.${d}`)));

export function classifyChannel(s: AcquisitionSignals): ChannelKey {
  const source = lc(s.utmSource);
  const medium = lc(s.utmMedium);
  if (source || medium) {
    const paid = PAID_MEDIUMS.includes(medium);
    if (["instagram", "ig"].includes(source)) return paid ? "instagram_ads" : "social";
    if (["facebook", "fb", "meta"].includes(source)) return paid ? "meta_ads" : "social";
    if (["google", "adwords", "googleads"].includes(source) && paid) return "google_ads";
    if (medium === "email" || source === "newsletter") return "email";
    if (medium === "organic" || (["google", "bing"].includes(source) && !paid)) return "organic_search";
    if (medium === "social" || ["twitter", "x", "linkedin", "youtube", "pinterest", "reddit", "whatsapp"].includes(source)) return "social";
    if (medium === "referral" || medium === "affiliate") return "referral";
    return "other";
  }
  if (s.hasGclid) return "google_ads";
  if (s.hasFbclid) return "meta_ads";
  const domain = lc(s.referrerDomain);
  if (!domain) return "direct";
  if (matches(domain, SEARCH_DOMAINS)) return "organic_search";
  if (matches(domain, SOCIAL_DOMAINS)) return "social";
  return "referral";
}

/** Bare hostname of a referrer URL, without "www.", or null. Never returns a path or query. */
export function referrerDomainOf(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = /^[a-z][a-z0-9+.-]*:\/\/(?:[^@/?#]*@)?([^/?#:]+)/i.exec(url.trim());
  if (!m) return null;
  const host = m[1]!.toLowerCase().replace(/^www\./, "");
  return /^[a-z0-9.-]+$/.test(host) && host.includes(".") ? host : null;
}
