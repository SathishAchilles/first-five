/**
 * Drawn illustrations for the landing page (no photography, no external files).
 * Channel marks are simple monochrome glyphs used only to label a traffic
 * source; they imply no partnership or endorsement.
 */
import type { ChannelKey } from "@firstfive/shared";
import clsx from "clsx";
import { Globe2, Link2, Search, type LucideIcon } from "lucide-react";
import { SerumBottle } from "../../../components/storefront";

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

/** A shopper on their phone, drawn flat in the brand palette. */
export function ShopperScene({ className, variant = "phone" }: { className?: string; variant?: "phone" | "laptop" }) {
  return (
    <svg viewBox="0 0 240 200" className={className} role="img" aria-label={variant === "phone" ? "A shopper browsing skincare on a phone" : "A shopper browsing skincare on a laptop"}>
      <rect x="0" y="0" width="240" height="200" rx="18" fill="#EFE6D8" />
      <circle cx="196" cy="42" r="20" fill="#F7E9DA" />
      {/* sofa */}
      <rect x="18" y="128" width="204" height="54" rx="16" fill="#B7C8BE" />
      {/* person */}
      <circle cx="104" cy="62" r="20" fill="#8A5A2B" />
      <path d="M84 60c0-14 10-22 22-22s20 8 20 18c-6-6-16-8-24-4-6 3-12 6-18 8z" fill="#1C1917" />
      <path d="M70 140c0-26 15-46 34-46s34 20 34 46z" fill="#438369" />
      {variant === "phone" ? (
        <g>
          <path d="M120 112c10-4 18 0 22 8" stroke="#8A5A2B" strokeWidth="9" strokeLinecap="round" fill="none" />
          <rect x="136" y="96" width="26" height="44" rx="5" fill="#102F25" />
          <rect x="139" y="100" width="20" height="34" rx="2" fill="#F6F4EF" />
          <rect x="145" y="104" width="8" height="14" rx="2" fill="#C98A45" />
          <rect x="142" y="122" width="14" height="3" rx="1" fill="#102F25" />
          <rect x="142" y="128" width="9" height="3" rx="1" fill="#438369" />
        </g>
      ) : (
        <g>
          <rect x="112" y="108" width="70" height="44" rx="4" fill="#102F25" />
          <rect x="116" y="112" width="62" height="36" rx="2" fill="#F6F4EF" />
          <rect x="122" y="116" width="12" height="26" rx="2" fill="#C98A45" />
          <rect x="140" y="118" width="32" height="4" rx="1" fill="#102F25" />
          <rect x="140" y="126" width="22" height="3" rx="1" fill="#5E6F73" />
          <rect x="140" y="134" width="18" height="6" rx="2" fill="#438369" />
          <rect x="104" y="152" width="86" height="6" rx="3" fill="#1B4536" />
        </g>
      )}
    </svg>
  );
}

/** Tiny storefront screens for the journey strip. */
export function MiniScreen({ kind, className }: { kind: "landing" | "product" | "cart" | "checkout" | "done" | "exit"; className?: string }) {
  return (
    <div className={clsx("overflow-hidden rounded-lg border border-sage bg-surface shadow-card", className)} aria-hidden>
      <div className="flex items-center justify-between border-b border-sage-soft bg-ivory px-2 py-1 text-[8px] font-bold text-forest">
        SKIN &amp; CO.<span className="font-normal text-ink-muted">{kind === "cart" || kind === "checkout" ? "Bag (1)" : "Bag (0)"}</span>
      </div>
      <div className="h-[78px] p-2 text-[8px] leading-tight text-ink-soft">
        {kind === "landing" && (
          <div className="flex h-full items-center gap-2">
            <SerumBottle className="h-14 w-auto" label={false} />
            <div>
              <div className="text-[9px] font-semibold text-forest">Glow, gently.</div>
              <div>New vitamin C serum</div>
              <div className="mt-1 inline-block rounded bg-forest px-1.5 py-0.5 text-[7px] text-white">Shop now</div>
            </div>
          </div>
        )}
        {kind === "product" && (
          <div className="flex h-full items-center gap-2">
            <SerumBottle className="h-14 w-auto" />
            <div className="space-y-0.5">
              <div className="font-semibold text-forest">Vitamin C Serum</div>
              <div>₹899 · ★ 4.3</div>
              <div className="rounded bg-forest px-1.5 py-0.5 text-center text-[7px] text-white">Add to Bag</div>
            </div>
          </div>
        )}
        {kind === "cart" && (
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Vitamin C Serum</span>
              <span>₹899</span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Delivery</span>
              <span>at checkout</span>
            </div>
            <div className="mt-2 rounded bg-forest px-1.5 py-0.5 text-center text-[7px] text-white">Checkout</div>
          </div>
        )}
        {kind === "checkout" && (
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹899</span>
            </div>
            <div className="flex justify-between font-semibold text-amber-ink">
              <span>Delivery</span>
              <span>₹79</span>
            </div>
            <div className="flex justify-between font-semibold text-forest">
              <span>Total</span>
              <span>₹978</span>
            </div>
            <div className="rounded bg-forest px-1.5 py-0.5 text-center text-[7px] text-white">Pay</div>
          </div>
        )}
        {kind === "done" && <div className="flex h-full items-center justify-center text-center text-[9px] font-semibold text-growth-ink">Order placed. Thank you!</div>}
        {kind === "exit" && <div className="flex h-full items-center justify-center text-center text-[9px] text-ink-muted">Left the store</div>}
      </div>
    </div>
  );
}

export function PersonIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 16" className={className} aria-hidden fill="currentColor">
      <circle cx="6" cy="3.5" r="3" />
      <path d="M0.5 16c0-4.2 2.4-7.5 5.5-7.5s5.5 3.3 5.5 7.5z" />
    </svg>
  );
}
