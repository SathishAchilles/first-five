/**
 * Drawn Skin & Co. storefront pieces (no photography): the serum bottle and a
 * miniature product page in its original and improved versions. Used by the
 * landing page, the tour and the experiment screens so they always match.
 */
import { SKIN_AND_CO } from "@firstfive/shared";
import clsx from "clsx";
import { Star } from "lucide-react";
import { useId, type ReactNode } from "react";

export function SerumBottle({ className, label = true }: { className?: string; label?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const glass = `ff-glass-${uid}`;
  const cap = `ff-cap-${uid}`;
  return (
    <svg viewBox="0 0 120 220" className={className} role="img" aria-label="Skin & Co. vitamin C serum bottle">
      <defs>
        <linearGradient id={glass} x1="0" x2="1">
          <stop offset="0" stopColor="#9A5A22" />
          <stop offset="0.45" stopColor="#C98A45" />
          <stop offset="1" stopColor="#7E4618" />
        </linearGradient>
        <linearGradient id={cap} x1="0" x2="1">
          <stop offset="0" stopColor="#1B1B1B" />
          <stop offset="0.5" stopColor="#3A3A3A" />
          <stop offset="1" stopColor="#141414" />
        </linearGradient>
      </defs>
      <rect x="47" y="8" width="26" height="34" rx="8" fill={`url(#${cap})`} />
      <rect x="44" y="40" width="32" height="16" rx="3" fill="#E9E1D3" />
      <path d="M30 70c0-8 6-14 14-14h32c8 0 14 6 14 14v128c0 7-6 13-13 13H43c-7 0-13-6-13-13z" fill={`url(#${glass})`} />
      <path d="M38 76c0-4 3-7 7-7h4v132h-4c-4 0-7-3-7-7z" fill="#fff" opacity=".18" />
      {label && (
        <g>
          <rect x="38" y="110" width="44" height="62" rx="3" fill="#F6F4EF" />
          <text x="60" y="128" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#102F25" fontFamily="Inter, sans-serif">
            SKIN &amp; CO.
          </text>
          <text x="60" y="142" textAnchor="middle" fontSize="6" fill="#102F25" fontFamily="Inter, sans-serif">
            Vitamin C
          </text>
          <text x="60" y="150" textAnchor="middle" fontSize="6" fill="#102F25" fontFamily="Inter, sans-serif">
            Serum
          </text>
          <text x="60" y="164" textAnchor="middle" fontSize="5" fill="#5E6F73" fontFamily="Inter, sans-serif">
            30 ml
          </text>
        </g>
      )}
    </svg>
  );
}

/** Highlight wrapper for the one thing that changed in an experiment variant. */
function Changed({ on, children }: { on: boolean; children: ReactNode }) {
  return <div className={clsx(on && "rounded-md outline outline-2 outline-offset-2 outline-growth")}>{children}</div>;
}

export function ProductPageMock({
  variant = "original",
  highlight = false,
  focus,
  className,
  improvement,
}: {
  /** What the improved version adds; defaults to the skin-type block from the headline experiment. */
  improvement?: { title: string; body: string };
  variant?: "original" | "improved";
  /** Outline the change in the improved version. */
  highlight?: boolean;
  /** Section the shopper is looking at, for the animated story. */
  focus?: "ingredients" | "reviews" | "details" | "add" | null;
  className?: string;
}) {
  const p = SKIN_AND_CO.heroProduct;
  const ring = (k: string) => (focus === k ? "bg-amber-soft ring-2 ring-amber" : "");
  return (
    <div className={clsx("overflow-hidden rounded-xl border border-line bg-surface text-left shadow-card", className)} aria-label={`Skin & Co. product page, ${variant} version`}>
      <div className="flex items-center justify-between border-b border-line bg-ivory px-3 py-2 text-[11px]">
        <span className="font-bold tracking-wide text-forest">SKIN &amp; CO.</span>
        <span className="text-ink-muted">Bag (0)</span>
      </div>
      <div className="grid grid-cols-[38%_1fr] gap-3 p-3">
        <div className="flex items-center justify-center rounded-lg bg-[#EFE6D8] py-2">
          <SerumBottle className="h-28 w-auto" />
        </div>
        <div className="min-w-0 space-y-1.5 text-[11px] leading-snug">
          <div className="text-[13px] font-semibold text-ink">{p.name}</div>
          <div className="flex items-center gap-1 text-ink-muted">
            <Star className="h-3 w-3 fill-amber text-amber" aria-hidden /> {p.rating} · {p.reviewCount} reviews
          </div>
          <div className="text-[13px] font-semibold text-ink">₹{p.priceInr}</div>
          <div className={clsx("rounded px-1 transition-colors", ring("ingredients"))}>
            <span className="font-medium text-ink">Ingredients:</span> {p.ingredients.slice(0, 2).join(", ")}…
          </div>
          {variant === "improved" && (
            <Changed on={highlight}>
              <div className="rounded-md bg-mint px-2 py-1">
                <div className="font-semibold text-forest">{improvement?.title ?? "Suits these skin types"}</div>
                <div className="text-ink-soft">{improvement?.body ?? p.skinTypes.join(" · ")}</div>
              </div>
            </Changed>
          )}
          <div className={clsx("rounded-md bg-forest px-2 py-1.5 text-center font-semibold text-white transition-shadow", focus === "add" && "ring-2 ring-amber ring-offset-1")}>Add to Bag</div>
          <div className="flex gap-2 pt-0.5 text-ink-muted">
            <span className={clsx("rounded px-1", ring("details"))}>Details</span>
            <span className={clsx("rounded px-1", ring("reviews"))}>Reviews</span>
          </div>
        </div>
      </div>
    </div>
  );
}
