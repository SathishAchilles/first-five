/**
 * Drawn illustrations for the landing page (no photography, no external files).
 * Channel marks are simple monochrome glyphs used only to label a traffic
 * source; they imply no partnership or endorsement.
 */
import type { ChannelKey } from "@firstfive/shared";
import clsx from "clsx";
import { Globe2, Link2, Search, type LucideIcon } from "lucide-react";

function InstagramGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
function MetaGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M3 15.5c0-4.5 2.2-8 4.6-8 3.6 0 5.6 9 8.6 9 2 0 3-1.8 3-4.2 0-3.4-1.6-4.8-3.1-4.8-2.6 0-4.4 4.8-6.6 8.2-1.2 1.8-2.4 2.8-3.8 2.8C4.1 18.5 3 17.4 3 15.5z" />
    </svg>
  );
}
function GoogleAdsGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M20 12.2h-7.5" />
      <path d="M20 12.2A8 8 0 1 1 17.6 6.4" />
    </svg>
  );
}

export const CHANNEL_MARKS: Record<string, { label: string; Icon: LucideIcon | ((p: { className?: string }) => JSX.Element) }> = {
  instagram_ads: { label: "Instagram", Icon: InstagramGlyph },
  meta_ads: { label: "Meta", Icon: MetaGlyph },
  google_ads: { label: "Google Ads", Icon: GoogleAdsGlyph },
  organic_search: { label: "Organic search", Icon: Search },
  referral: { label: "Referrals", Icon: Link2 },
  direct: { label: "Direct", Icon: Globe2 },
};

export function ChannelChip({ channel, className, active }: { channel: ChannelKey | string; className?: string; active?: boolean }) {
  const m = CHANNEL_MARKS[channel] ?? CHANNEL_MARKS.direct!;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-2 rounded-full border bg-surface px-3 py-1.5 text-[13px] font-medium text-forest shadow-card transition-colors",
        active ? "border-growth" : "border-sage",
        className,
      )}
    >
      <m.Icon className="h-4 w-4" />
      {m.label}
    </span>
  );
}
