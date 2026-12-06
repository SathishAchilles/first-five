import { VELORA, type DemoJourney } from "@firstfive/shared";
import clsx from "clsx";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ProductPageMock, type ProductPageVariant } from "../../../components/storefront";
import { useStoryPlayer } from "../../../lib/story";
import { CHANNEL_MARKS } from "./art";

export const VARIANT_FOR: Record<DemoJourney["key"], ProductPageVariant> = { instagram: "browsing", google: "ingredients", creator: "delivery" };
export const TAB_LABEL: Record<DemoJourney["key"], string> = { instagram: "Instagram ad", google: "Google search", creator: "Creator video" };

const STAGES = ["Shopper arrives", "First Five follows the visit", "A page change is proposed", "You approve, then test"];

/** The hero: channels flow into the VELORA store, First Five reads the visit, and the page changes for that shopper. */
export function Hero() {
  const story = useStoryPlayer(STAGES.length, 1700);
  const [key, setKey] = useState<DemoJourney["key"]>("google");
  // The hero shows its finished state on load; it only animates after the visitor interacts.
  const [touched, setTouched] = useState(false);
  const j = VELORA.journeys.find((x) => x.key === key)!;
  const s = touched ? story.step : STAGES.length - 1;
  const pick = (k: DemoJourney["key"]) => {
    setKey(k);
    setTouched(true);
    if (story.reduced) story.goto(STAGES.length - 1);
    else story.replay();
  };
  const gotoStage = (i: number) => {
    setTouched(true);
    story.goto(i);
  };

  return (
    <section aria-labelledby="hero-title" className="overflow-hidden bg-ivory px-4 pb-16 pt-8 sm:px-8 sm:pb-24 sm:pt-10">
      <div className="mx-auto max-w-[1180px]">
        <div className="max-w-[1100px]">
          <h1 id="hero-title" className="text-[40px] font-semibold leading-[1.02] tracking-[-0.035em] text-obsidian [text-wrap:balance] sm:text-[52px] lg:text-[60px]">
            <span className="block">Find out why shoppers don't buy.</span>{" "}
            <span className="block text-forest">Fix what gets in their way.</span>
          </h1>
          <p className="mt-4 max-w-[860px] text-[17px] leading-relaxed text-ink-soft sm:text-[19px]">
            First Five connects where shoppers came from, what they did and what they told you, so you can create better shopping experiences and test what works.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to="/app"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-obsidian px-6 text-[15px] font-semibold text-ivory transition-colors hover:bg-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Explore First Five <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a
              href="#how"
              className="inline-flex h-12 items-center justify-center rounded-lg border border-sage bg-surface px-6 text-[15px] font-semibold text-obsidian transition-colors hover:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              See how it works
            </a>
          </div>
          <p className="mt-3 text-[14px] text-ink-muted">Built for established online stores that advertise every month, starting with Shopify.</p>
        </div>

        {/* The product visual */}
        <div data-testid="hero-visual" className="mt-8 rounded-2xl border border-sage/70 bg-surface p-3 shadow-float sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-1 pb-3">
            <div role="tablist" aria-label="Choose a shopper" className="flex flex-wrap gap-1.5">
              {VELORA.journeys.map((x) => {
                const M = CHANNEL_MARKS[x.channel] ?? CHANNEL_MARKS.direct!;
                return (
                  <button
                    key={x.key}
                    role="tab"
                    aria-selected={key === x.key}
                    onClick={() => pick(x.key)}
                    className={clsx(
                      "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      key === x.key ? "border-obsidian bg-obsidian text-ivory" : "border-sage bg-surface text-ink-soft hover:border-forest",
                    )}
                  >
                    <M.Icon className="h-3.5 w-3.5" />
                    {TAB_LABEL[x.key]}
                  </button>
                );
              })}
            </div>
            <ol className="hidden items-center gap-1 lg:flex" aria-label="What happens">
              {STAGES.map((label, i) => (
                <li key={label}>
                  <button
                    onClick={() => gotoStage(i)}
                    aria-current={s === i ? "step" : undefined}
                    className={clsx(
                      "rounded-md px-2 py-1 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      i <= s ? "text-obsidian" : "text-slate-ink/70",
                      s === i && "bg-sage-soft",
                    )}
                  >
                    <span className="tabular-nums text-slate-ink">0{i + 1}</span> {label}
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className="grid gap-4 pt-4 lg:grid-cols-[0.85fr_1.5fr_1.05fr] lg:gap-0">
            {/* Where they came from */}
            <div className="lg:pr-5">
              <p className="mb-2 text-[12px] font-medium text-slate-ink">Where they came from</p>
              <SourceCard j={j} />
              <div className="mt-3 hidden space-y-1.5 lg:block" aria-hidden>
                {VELORA.channels.slice(0, 3).map((c) => (
                  <div key={c.key} className="flex items-center justify-between text-[12px] text-ink-muted">
                    <span>{c.label}</span>
                    <span className="tabular-nums">{c.visitors.toLocaleString("en-US")} visitors</span>
                  </div>
                ))}
                <p className="pt-1 text-[11px] text-slate-ink">Last 30 days · sample store</p>
              </div>
            </div>

            {/* The store page */}
            <div className="relative lg:border-x lg:border-line lg:px-5">
              <Connector on={s >= 0} className="left-[-10px]" />
              <p className="mb-2 text-[12px] font-medium text-slate-ink">{s >= 2 ? "Proposed page for this shopper" : "The page they landed on"}</p>
              <ProductPageMock variant={s >= 2 ? VARIANT_FOR[key] : "original"} highlight={s >= 2} focus={s === 1 && key === "google" ? "ingredients" : s === 1 && key === "creator" ? "add" : null} />
              <Connector on={s >= 1} className="right-[-10px]" />
            </div>

            {/* First Five */}
            <div className="rounded-xl bg-obsidian p-4 text-ivory lg:ml-5">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-extrabold tracking-[-0.05em]">
                  firstfive<span className="text-growth">.</span>
                </span>
                <span className="text-[11px] text-slate">{j.source}</span>
              </div>
              <ul className="mt-4 space-y-2 text-[13px]">
                {j.did.map((d, i) => (
                  <li key={d + key} className={clsx("flex gap-2 transition-opacity duration-500", s >= 1 ? "opacity-100" : "opacity-30")} style={{ transitionDelay: `${i * 120}ms` }}>
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-slate" aria-hidden />
                    <span className="text-sage">{d}</span>
                  </li>
                ))}
                <li className={clsx("flex gap-2 transition-opacity duration-500", s >= 1 ? "opacity-100" : "opacity-30")}>
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-coral" aria-hidden />
                  <span className="text-ivory">“{j.leftBecause}.”</span>
                </li>
              </ul>
              <div className={clsx("mt-4 rounded-lg border p-3 transition-all duration-500", s >= 2 ? "border-growth/60 bg-forest/40 opacity-100" : "border-obsidian-soft opacity-30")}>
                <p className="text-[11px] text-growth">Possible change</p>
                <p className="mt-1 text-[13px] leading-snug text-ivory">{j.recommendation}</p>
              </div>
              <div className={clsx("mt-3 flex items-center gap-2 text-[12px] transition-opacity duration-500", s >= 3 ? "opacity-100" : "opacity-30")}>
                <RotateCcw className="h-3.5 w-3.5 text-growth" aria-hidden />
                <span className="text-sage">You approve it, test it against the original, and learn for the next visit.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Connector({ on, className }: { on: boolean; className?: string }) {
  return (
    <span aria-hidden className={clsx("absolute top-1/2 hidden h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border bg-surface transition-colors duration-500 lg:flex", on ? "border-forest" : "border-sage", className)}>
      <span className={clsx("h-1.5 w-1.5 rounded-full transition-colors duration-500", on ? "bg-forest" : "bg-sage")} />
    </span>
  );
}

/** A believable preview of where the shopper came from: an ad, a search result or a creator video. */
export function SourceCard({ j }: { j: DemoJourney }) {
  if (j.key === "google")
    return (
      <div key={j.key} className="ff-in rounded-lg border border-line bg-surface p-3 text-[12px]">
        <div className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-ink-soft">
          <span aria-hidden className="text-slate-ink">⌕</span> moisturiser for sensitive skin
        </div>
        <p className="mt-3 text-[11px] text-ink-muted">velora-skin.example › products</p>
        <p className="text-[14px] font-medium text-forest">Daily Barrier Moisturiser | VELORA Skin</p>
        <p className="mt-0.5 leading-snug text-ink-soft">A light daily cream for dry, tight skin. $28 · 50 ml.</p>
      </div>
    );
  if (j.key === "instagram")
    return (
      <div key={j.key} className="ff-in overflow-hidden rounded-lg border border-line bg-surface text-[12px]">
        <div className="flex items-center gap-2 px-3 py-2">
          <span className="h-5 w-5 rounded-full bg-forest" aria-hidden />
          <span className="font-semibold text-obsidian">velora.skin</span>
          <span className="ml-auto text-[11px] text-ink-muted">Sponsored</span>
        </div>
        <div className="flex h-20 items-center justify-center bg-[#E9E6DA] px-3 text-center text-[14px] font-semibold leading-tight text-obsidian">{j.adMessage}</div>
        <div className="flex items-center justify-between px-3 py-2 text-forest">
          <span className="font-semibold">Shop now</span>
          <span aria-hidden>›</span>
        </div>
      </div>
    );
  return (
    <div key={j.key} className="ff-in overflow-hidden rounded-lg border border-line bg-surface text-[12px]">
      <div className="relative flex h-24 items-end bg-obsidian p-3">
        <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/90 text-obsidian" aria-hidden>
          ▶
        </span>
        <span className="text-[11px] text-sage">My winter routine · 4:12</span>
      </div>
      <p className="px-3 py-2 leading-snug text-ink-soft">{j.adMessage}</p>
    </div>
  );
}
