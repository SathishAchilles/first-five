/**
 * Drawn VELORA storefront pieces (no photography): the Daily Barrier
 * Moisturiser tube and a product page that can show the original and each
 * proposed version. Used by the landing page, the walkthrough and the
 * experiment screens so the product always looks the same.
 */
import { VELORA } from "@firstfive/shared";
import clsx from "clsx";
import { Star } from "lucide-react";
import { useId, type ReactNode } from "react";
import { useFlip } from "../lib/flip";

/** The VELORA Daily Barrier Moisturiser: a tall cream tube standing on its cap. */
export function VeloraProduct({ className, label = true }: { className?: string; label?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const body = `vl-body-${uid}`;
  const cap = `vl-cap-${uid}`;
  const shine = `vl-shine-${uid}`;
  return (
    <svg viewBox="0 0 120 260" className={className} role="img" aria-label="VELORA Daily Barrier Moisturiser, 50 ml tube">
      <defs>
        <linearGradient id={body} x1="0" x2="1">
          <stop offset="0" stopColor="#DCD8CA" />
          <stop offset="0.18" stopColor="#F7F5EE" />
          <stop offset="0.55" stopColor="#F2F0E7" />
          <stop offset="1" stopColor="#D3CFC0" />
        </linearGradient>
        <linearGradient id={cap} x1="0" x2="1">
          <stop offset="0" stopColor="#1B3A2C" />
          <stop offset="0.45" stopColor="#30604A" />
          <stop offset="1" stopColor="#173226" />
        </linearGradient>
        <linearGradient id={shine} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="252" rx="34" ry="4" fill="#101713" opacity="0.12" />
      {/* crimped seal */}
      <rect x="22" y="10" width="76" height="12" rx="2" fill="#E4E0D3" />
      <path d="M26 13v6M32 13v6M38 13v6M44 13v6M50 13v6M56 13v6M62 13v6M68 13v6M74 13v6M80 13v6M86 13v6M92 13v6" stroke="#CFCABB" strokeWidth="1.4" />
      {/* tube body tapering to the cap */}
      <path d="M22 22h76l-6 186c-.3 6-4 10-10 10H38c-6 0-9.7-4-10-10z" fill={`url(#${body})`} />
      <path d="M34 26h8l-3 186h-3z" fill={`url(#${shine})`} opacity="0.7" />
      {/* cap */}
      <rect x="34" y="216" width="52" height="34" rx="5" fill={`url(#${cap})`} />
      <rect x="34" y="216" width="52" height="4" fill="#0F241A" opacity="0.35" />
      {label && (
        <g fontFamily="Inter, ui-sans-serif, sans-serif" textAnchor="middle" fill="#101713">
          <text x="60" y="78" fontSize="13" fontWeight="600" letterSpacing="3.2">
            VELORA
          </text>
          <line x1="44" x2="76" y1="88" y2="88" stroke="#28523E" strokeWidth="0.8" />
          <text x="60" y="104" fontSize="6.2" fontWeight="600" letterSpacing="1.4" fill="#28523E">
            DAILY BARRIER
          </text>
          <text x="60" y="113" fontSize="6.2" fontWeight="600" letterSpacing="1.4" fill="#28523E">
            MOISTURISER
          </text>
          <text x="60" y="190" fontSize="6" letterSpacing="0.8" fill="#56645C">
            · 50 ml ·
          </text>
        </g>
      )}
    </svg>
  );
}

/** @deprecated Old name kept so existing imports keep working. Draws the VELORA tube. */
export const SerumBottle = VeloraProduct;

export type ProductPageVariant = "original" | "ingredients" | "delivery" | "browsing";

/** What each proposed version changes, in the store's own words. Proposed, not live. */
export const PAGE_VARIANTS: Record<ProductPageVariant, { label: string; headline: string | null; change: string }> = {
  original: { label: "Original page", headline: null, change: "Ingredients, reviews and how to use sit in closed sections below Add to cart." },
  ingredients: {
    label: "For sensitive-skin shoppers",
    headline: "See every ingredient before you buy",
    change: "The full ingredient list and the fragrance-free note move up, next to Add to cart.",
  },
  delivery: {
    label: "For creator-video shoppers",
    headline: "The cream from the winter routine",
    change: "Delivery cost and the free-delivery threshold appear under the price, before checkout.",
  },
  browsing: {
    label: "For shoppers just looking",
    headline: "Take your time with it",
    change: "A save-for-later option sits next to Add to cart instead of a discount pop-up.",
  },
};

function Row({ id, children, changed, className }: { id: string; children: ReactNode; changed?: boolean; className?: string }) {
  return (
    <li data-flip-id={id} className={clsx("list-none", changed && "ff-in", className)}>
      {children}
    </li>
  );
}

function Accordion({ title, focused, children, open }: { title: string; focused?: boolean; open?: boolean; children?: ReactNode }) {
  return (
    <div className={clsx("border-t border-line py-[0.55em] transition-colors duration-300", focused && "-mx-[0.4em] rounded-md bg-coral-soft px-[0.4em] ring-2 ring-coral")}>
      <div className="flex items-center justify-between font-medium text-ink">
        <span>{title}</span>
        <span aria-hidden className="text-ink-muted">
          {open ? "−" : "+"}
        </span>
      </div>
      {open && children}
    </div>
  );
}

/**
 * A VELORA product page. `variant` picks the original or a proposed version;
 * rows keep their identity across variants so changes animate in place (FLIP).
 */
export function ProductPageMock({
  variant = "original",
  highlight = false,
  focus = null,
  improvement,
  size = "md",
  className,
}: {
  /** "improved" is the old name: it renders `improvement` when given, else the ingredients version. */
  variant?: ProductPageVariant | "improved";
  /** Outline what changed in a proposed version. */
  highlight?: boolean;
  /** The part of the page the shopper is looking at, for scripted stories. */
  focus?: "ingredients" | "reviews" | "add" | null;
  /** Custom change block for an experiment preview (used with variant "improved"). */
  improvement?: { title: string; body: string };
  /** "lg" scales the page up for hero-sized displays. */
  size?: "md" | "lg";
  className?: string;
}) {
  const p = VELORA.heroProduct;
  const custom = variant === "improved" && improvement ? improvement : null;
  const v: ProductPageVariant = variant === "improved" ? (custom ? "original" : "ingredients") : variant;
  const list = useFlip(`${variant}-${custom?.title ?? ""}`);
  const mark = (on: boolean) => clsx(on && highlight && "rounded-md outline outline-2 outline-offset-2 outline-growth");
  const headline = PAGE_VARIANTS[v].headline;
  const ingredientsUp = v === "ingredients";

  const ingredientsBlock = (
    <div className={clsx("rounded-lg bg-growth/25 p-[0.7em]", mark(true))}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="font-semibold text-forest">Full ingredient list</span>
        <span className="whitespace-nowrap rounded-full bg-surface px-[0.6em] py-[0.1em] text-[0.85em] font-semibold text-forest">Fragrance-free</span>
      </div>
      <p className={clsx("mt-[0.35em] text-[0.88em] leading-snug text-ink-soft", size === "md" && "line-clamp-4")}>{p.fullIngredients.replace(" Fragrance-free.", "")}</p>
    </div>
  );

  return (
    <div
      className={clsx(
        "overflow-hidden rounded-xl border border-line bg-surface text-left shadow-card",
        size === "lg" ? "text-[12px] sm:text-[14px]" : "text-[11px]",
        className,
      )}
      aria-label={`VELORA product page, ${variant === "original" ? "original" : "proposed"} version`}
    >
      <div className="flex items-center justify-between border-b border-line px-[1em] py-[0.6em]">
        <span className="text-[1.05em] font-semibold tracking-[0.28em] text-obsidian">VELORA</span>
        <span className="hidden gap-[1.4em] text-ink-muted sm:flex">
          <span>Shop</span>
          <span>About</span>
          <span>Cart (0)</span>
        </span>
        <span className="text-ink-muted sm:hidden">Cart (0)</span>
      </div>
      <div className={clsx("grid gap-[1em] p-[1em]", size === "lg" ? "grid-cols-[38%_1fr]" : "grid-cols-[30%_1fr]")}>
        <div className="flex items-start justify-center rounded-lg bg-[#E9E6DA] px-[0.5em] py-[1.2em]">
          <VeloraProduct className="h-auto w-[78%] max-w-[150px]" />
        </div>
        <ol ref={list} className="m-0 min-w-0 space-y-[0.55em] p-0 leading-snug">
          {headline && (
            <Row id="headline" changed>
              <p className={clsx("text-[0.92em] font-semibold text-forest", mark(true))}>{headline}</p>
            </Row>
          )}
          <Row id="title">
            <div className="text-[1.35em] font-semibold leading-tight text-obsidian">{p.name}</div>
            <div className="mt-[0.25em] flex items-center gap-[0.3em] text-ink-muted">
              <Star className="h-[1em] w-[1em] fill-coral text-coral" aria-hidden /> {p.rating} · {p.reviewCount} reviews
            </div>
          </Row>
          <Row id="price">
            <div className="text-[1.15em] font-semibold text-obsidian">
              ${p.price} · {p.size}
            </div>
          </Row>
          {v === "delivery" && (
            <Row id="delivery" changed>
              <div className={clsx("rounded-md bg-growth/25 px-[0.6em] py-[0.4em] text-forest", mark(true))}>
                Delivery ${VELORA.delivery.charge}. Free on orders over ${VELORA.delivery.freeAbove}.
              </div>
            </Row>
          )}
          {v === "original" && !custom && (
            <Row id="desc">
              <p className="text-ink-soft">{p.description}</p>
            </Row>
          )}
          {ingredientsUp && (
            <Row id="ingredients-up" changed>
              {ingredientsBlock}
            </Row>
          )}
          {custom && (
            <Row id="custom" changed>
              <div className={clsx("rounded-md bg-growth/25 px-[0.6em] py-[0.4em]", mark(true))}>
                <div className="font-semibold text-forest">{custom.title}</div>
                <div className="text-ink-soft">{custom.body}</div>
              </div>
            </Row>
          )}
          <Row id="add">
            <div className="flex gap-[0.5em]">
              <div
                className={clsx(
                  "flex-1 rounded-md bg-obsidian px-[0.6em] py-[0.6em] text-center font-semibold text-ivory transition-shadow",
                  focus === "add" && "ring-2 ring-coral ring-offset-2",
                )}
              >
                Add to cart
              </div>
              {v === "browsing" && (
                <div className={clsx("ff-in rounded-md border border-forest px-[0.7em] py-[0.6em] text-center font-semibold text-forest", mark(true))}>Save for later</div>
              )}
            </div>
          </Row>
          <Row id="sections">
            <Accordion title="How to use" />
            <Accordion title="Reviews" focused={focus === "reviews"} open={focus === "reviews"}>
              <p className="mt-[0.3em] text-ink-soft">
                “{p.reviews[0]!.text}” <span className="text-ink-muted">{p.reviews[0]!.author}</span>
              </p>
            </Accordion>
            {!ingredientsUp && (
              <Accordion title="Ingredients" focused={focus === "ingredients"} open={focus === "ingredients"}>
                <p className="mt-[0.3em] text-ink-soft">{p.ingredients.join(", ")} and more.</p>
              </Accordion>
            )}
          </Row>
        </ol>
      </div>
    </div>
  );
}
