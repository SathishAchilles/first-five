import { referrerDomainOf, type AcquisitionInput } from "@firstfive/shared";

/** Reads where the participant came from: UTM parameters, ad click-ID presence and the referrer's bare domain. */
export function readAcquisition(search = window.location.search, referrer = document.referrer): AcquisitionInput {
  const params = new URLSearchParams(search);
  const pick = (k: string) => {
    const v = params.get(k)?.trim();
    return v ? v.slice(0, 100) : undefined;
  };
  const domain = referrerDomainOf(referrer);
  const ownHost = window.location.hostname.replace(/^www\./, "");
  const out: AcquisitionInput = {
    utmSource: pick("utm_source"),
    utmMedium: pick("utm_medium"),
    utmCampaign: pick("utm_campaign"),
    utmContent: pick("utm_content"),
    utmTerm: pick("utm_term"),
    hasGclid: params.has("gclid") || undefined,
    hasFbclid: params.has("fbclid") || undefined,
    referrerDomain: domain && domain !== ownHost && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain) ? domain : undefined,
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined)) as AcquisitionInput;
}
