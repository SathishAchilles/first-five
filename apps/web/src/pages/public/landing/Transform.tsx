import { compareProportions, VELORA } from "@firstfive/shared";
import clsx from "clsx";
import { Check } from "lucide-react";
import { useState } from "react";
import { PAGE_VARIANTS, ProductPageMock, type ProductPageVariant } from "../../../components/storefront";
import { Section, useInView } from "./kit";

// ───────────────────────────── 8. Different shoppers, different pages ─────────────────────────────

const OPTIONS: { v: ProductPageVariant; tab: string; who: string }[] = [
  { v: "original", tab: "Original", who: "Every shopper sees the same page today." },
  { v: "ingredients", tab: "Sensitive skin", who: "Shoppers from sensitive-skin searches who couldn't find the ingredients." },
  { v: "delivery", tab: "Creator video", who: "Shoppers from the creator video who were surprised by delivery." },
  { v: "browsing", tab: "Just browsing", who: "Instagram shoppers who said they were just looking." },
];

export function Variations() {
  const [v, setV] = useState<ProductPageVariant>("ingredients");
  const [compare, setCompare] = useState(false);
  const shown = compare ? "original" : v;
  const o = OPTIONS.find((x) => x.v === v)!;
  return (
    <Section
      id="variations"
      title="Different shoppers. More relevant shopping experiences."
      intro="The same VELORA product page, changed for what each group of shoppers needed. Choose a shopper and watch the page change."
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-12">
        <div>
          <div role="tablist" aria-label="Page changes" className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl border border-sage bg-surface p-1.5 sm:flex sm:flex-wrap">
            {OPTIONS.map((x) => (
              <button
                key={x.v}
                role="tab"
                aria-selected={v === x.v}
                onClick={() => {
                  setV(x.v);
                  setCompare(false);
                }}
                className={clsx(
                  "flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  v === x.v ? "bg-obsidian text-ivory" : "text-ink-soft hover:bg-ivory",
                )}
              >
                {x.tab}
              </button>
            ))}
          </div>
          {/* Fixed-height stage so switching versions never shifts the page */}
          <div className="min-h-[600px] sm:min-h-[500px]">
            <ProductPageMock size="lg" variant={shown} highlight={shown !== "original"} className="transition-shadow duration-500" />
          </div>
        </div>
        <div className="lg:pt-16">
          <p className="text-[13px] font-medium text-slate-ink">{PAGE_VARIANTS[v].label}</p>
          <p key={v + "who"} className="ff-in mt-1 text-[22px] font-semibold leading-snug text-obsidian">
            {o.who}
          </p>
          <p key={v + "chg"} className="ff-in mt-4 text-[16px] leading-relaxed text-ink-soft">
            {PAGE_VARIANTS[v].change}
          </p>
          {v !== "original" && (
            <>
              <button
                type="button"
                onClick={() => setCompare((c) => !c)}
                aria-pressed={compare}
                className="mt-6 inline-flex h-11 items-center gap-3 rounded-lg border border-sage bg-surface px-4 text-[14px] font-medium text-obsidian hover:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className={clsx("relative h-5 w-9 rounded-full transition-colors", compare ? "bg-slate" : "bg-forest")} aria-hidden>
                  <span className={clsx("absolute top-0.5 h-4 w-4 rounded-full bg-surface transition-[left]", compare ? "left-0.5" : "left-[18px]")} />
                </span>
                {compare ? "Showing the original" : "Showing the proposed page"}
              </button>
              <ul className="mt-6 space-y-2 border-t border-line pt-5 text-[14px] text-ink-soft">
                <li>Same product, same photo, same price.</li>
                <li>Uses only facts the store already has: no new claims, reviews or certifications.</li>
                <li className="font-medium text-obsidian">Proposed. It goes live only after you approve it.</li>
              </ul>
            </>
          )}
        </div>
      </div>
    </Section>
  );
}

// ───────────────────────────── 9. Test it ─────────────────────────────

export function TestIt() {
  const e = VELORA.headlineExperiment;
  const a = e.variants[0]!.results.purchase_conversion!;
  const b = e.variants[1]!.results.purchase_conversion!;
  const cmp = compareProportions(a, b, e.minSamplePerVariant);
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  const max = Math.max(cmp.controlRate, cmp.variantRate) * 1.25;
  const fmt = (n: number) => `${n.toFixed(1)}%`;
  const pp = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}`;
  const rows = [
    { name: "Original page", r: cmp.controlRate, n: a, bar: "bg-slate" },
    { name: "New version", r: cmp.variantRate, n: b, bar: "bg-forest" },
  ];
  return (
    <Section
      id="test"
      tone="white"
      title="A better-looking page doesn't always mean better results."
      intro="Test your changes against the original page and use the results to decide what to do next."
    >
      <div ref={ref} className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
          <figure>
            <figcaption className="mb-2 text-[13px] font-medium text-slate-ink">Original</figcaption>
            <ProductPageMock variant="original" className="pointer-events-none" />
          </figure>
          <figure>
            <figcaption className="mb-2 text-[13px] font-medium text-forest">New version</figcaption>
            <ProductPageMock variant="ingredients" highlight className="pointer-events-none" />
          </figure>
          <div className="mt-2 sm:col-span-2">
            <div className="flex h-2 overflow-hidden rounded-full">
              <span className="w-1/2 bg-slate" />
              <span className="w-1/2 bg-forest" />
            </div>
            <p className="mt-2 text-[13px] text-ink-muted">Shoppers split evenly at random. {a.visitors.toLocaleString("en-US")} of {e.minSamplePerVariant.toLocaleString("en-US")} shoppers per version so far, after {e.startedDaysAgo} days.</p>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[18px] font-semibold text-obsidian">Purchase conversion</p>
            <span className="rounded-full bg-coral-soft px-2.5 py-0.5 text-[12px] font-semibold text-coral-ink">Simulated</span>
          </div>
          <div className="mt-5 space-y-5">
            {rows.map((r) => (
              <div key={r.name}>
                <div className="flex items-baseline justify-between text-[14px]">
                  <span className="text-ink-soft">{r.name}</span>
                  <span className="text-[28px] font-semibold tabular-nums text-obsidian">{fmt(r.r)}</span>
                </div>
                <div className="mt-1 h-3 rounded-full bg-sage-soft">
                  <div className={clsx("h-3 rounded-full transition-[width] duration-1000 ease-out", r.bar)} style={{ width: inView ? `${(r.r / max) * 100}%` : "0%" }} />
                </div>
                <p className="mt-1 text-[12px] tabular-nums text-ink-muted">
                  {r.n.conversions} of {r.n.visitors.toLocaleString("en-US")} shoppers
                </p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-[14px] leading-relaxed text-ink-soft">
            Difference {pp(cmp.differencePp)} percentage points. The likely range runs from {pp(cmp.ciLowPp)} to {pp(cmp.ciHighPp)}, which includes no change at all.
          </p>
          <div className="mt-5 rounded-xl bg-obsidian p-5">
            <p className="text-[12px] font-semibold text-growth">Recommendation</p>
            <p className="mt-1 text-[22px] font-semibold text-ivory">{e.recommendation}</p>
          </div>
          <ol className="mt-6 grid gap-3 text-[14px] sm:grid-cols-3">
            {[
              { t: "You reviewed the change", d: "and approved it before any shopper saw it.", done: true },
              { t: "Test runs", d: `until ${e.minSamplePerVariant.toLocaleString("en-US")} shoppers have seen each version.`, done: false },
              { t: "Result feeds back", d: "into the next investigation, win or lose.", done: false },
            ].map((x) => (
              <li key={x.t} className="border-t border-line pt-3">
                <span className="flex items-center gap-1.5 font-semibold text-obsidian">
                  {x.done && <Check className="h-4 w-4 text-forest" aria-hidden />}
                  {x.t}
                </span>
                <span className="text-ink-soft">{x.d}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Section>
  );
}
