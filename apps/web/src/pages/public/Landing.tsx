import { MERCHANT_QUOTES } from "@firstfive/shared";
import clsx from "clsx";
import { ArrowRight, Eye, MessageCircle, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ProductPageMock } from "../../components/storefront";
import { usePrefersReducedMotion } from "../../lib/motion";
import { Section } from "./landing/kit";

/** Every primary call to action on the public pages opens the same guided demo. */
export const DEMO_PATH = "/tour";

function DemoCta({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <Link
      to={DEMO_PATH}
      className={clsx(
        "inline-flex h-12 items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
        tone === "dark" ? "bg-obsidian text-ivory hover:bg-forest" : "bg-ivory text-obsidian hover:bg-surface",
        className,
      )}
    >
      See it in action <ArrowRight className="h-4 w-4" aria-hidden />
    </Link>
  );
}

/** Landing page: four sections that create interest. The guided demo and the product do the explaining. */
export function LandingPage() {
  useEffect(() => {
    document.title = "First Five: more sales, less guesswork";
  }, []);
  return (
    <>
      <Hero />
      <MerchantProblem />
      <HowItWorks />
      <ClosingCta />
    </>
  );
}

// ───────────────────────────── 1. Hero ─────────────────────────────

function Hero() {
  return (
    <section className="overflow-hidden bg-ivory px-4 pb-16 pt-10 sm:px-8 sm:pb-20 sm:pt-14" aria-labelledby="hero-title">
      <div className="mx-auto grid max-w-[1180px] items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
        <div>
          <h1 id="hero-title" className="text-[46px] font-semibold leading-[1] tracking-[-0.04em] text-obsidian sm:text-[60px] xl:text-[66px]">
            More sales.
            <span className="block whitespace-nowrap text-forest">Less guesswork.</span>
          </h1>
          <p className="mt-6 max-w-md text-[18px] leading-relaxed text-ink-soft sm:text-[20px]">
            First Five finds out why shoppers aren't buying, creates the right improvements and tests what works.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <DemoCta />
            <span className="text-[14px] text-ink-muted">No signup needed to explore.</span>
          </div>
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}

/**
 * One composition: a VELORA shopper looks for ingredient details, First Five
 * links what they did with what they said, and the page change it recommends.
 * It plays once; with reduced motion it shows the final state straight away.
 */
function HeroVisual() {
  const reduced = usePrefersReducedMotion();
  const [stage, setStage] = useState(reduced ? 3 : 0);
  useEffect(() => {
    if (reduced) return setStage(3);
    const timers = [700, 1700, 2900].map((ms, i) => window.setTimeout(() => setStage(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [reduced]);
  const step = (n: number) => clsx("transition-all duration-500 motion-reduce:transition-none", stage >= n ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0");
  return (
    <div className="relative" data-testid="hero-visual" role="img" aria-label="A VELORA shopper checks the ingredients twice and asks if the cream is fragrance-free. First Five links this and recommends showing the full ingredient list next to Add to cart.">
      <div className="grid items-start gap-4 sm:grid-cols-[1fr_0.9fr]" aria-hidden>
        <div>
          <ProductPageMock variant={stage >= 3 ? "ingredients" : "original"} highlight={stage >= 3} focus={stage >= 3 ? null : "ingredients"} />
          <p className="mt-2 text-[12px] text-ink-muted">VELORA, a sample store</p>
        </div>
        <div className="space-y-3">
          <div className={clsx("rounded-xl border border-line bg-surface p-4", step(1))}>
            <div className="flex items-center gap-2 text-[12px] font-semibold text-ink-muted">
              <Eye className="h-3.5 w-3.5" aria-hidden /> What the shopper did
            </div>
            <p className="mt-1.5 text-[14px] text-obsidian">Opened the ingredients, read the reviews, then checked the ingredients again.</p>
          </div>
          <div className={clsx("rounded-xl border border-coral bg-coral-soft p-4", step(2))}>
            <div className="flex items-center gap-2 text-[12px] font-semibold text-coral-ink">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden /> What they said
            </div>
            <p className="mt-1.5 text-[14px] text-obsidian">“I couldn't find whether it's fragrance-free.”</p>
          </div>
          <div className={clsx("rounded-xl bg-obsidian p-4 text-ivory", step(3))}>
            <div className="flex items-center gap-2 text-[12px] font-semibold text-growth">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> First Five recommends
            </div>
            <p className="mt-1.5 text-[14px]">Show the full ingredient list next to Add to cart, then test it.</p>
            <p className="mt-2 text-[12px] text-slate">9 of 40 sensitive-skin shoppers showed the same pattern.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────── 2. Real merchant problem ─────────────────────────────

function MerchantProblem() {
  const lead = MERCHANT_QUOTES.find((q) => q.date === "May 2021") ?? MERCHANT_QUOTES[0]!;
  const second = MERCHANT_QUOTES.find((q) => q.date === "December 2025" || q.date === "Dec 2025") ?? MERCHANT_QUOTES.find((q) => q !== lead);
  return (
    <Section id="problem" tone="white" title="Getting traffic is hard enough." intro="Store owners shouldn't have to guess what's stopping people from buying.">
      <div className="grid gap-10 border-t border-obsidian pt-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
        <figure>
          <blockquote className="relative text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-obsidian sm:text-[40px]">
            <span aria-hidden className="absolute -left-1 -top-8 font-serif text-[88px] leading-none text-growth sm:-left-2 sm:-top-12 sm:text-[120px]">
              “
            </span>
            <p className="relative">{lead.quote}”</p>
          </blockquote>
          <figcaption className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-soft">
            A Shopify merchant getting 200 to 300 visitors a day from advertising, with almost no sales.{" "}
            <a href={lead.url} target="_blank" rel="noreferrer" className="font-medium text-forest underline decoration-sage underline-offset-4 hover:decoration-forest">
              {lead.source}, {lead.date}
            </a>
          </figcaption>
        </figure>
        {second && (
          <figure className="border-t border-line pt-8 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-2">
            <blockquote className="text-[19px] leading-snug text-obsidian">
              <span aria-hidden className="mr-0.5 font-serif text-growth-ink">“</span>
              {second.quote}
              <span aria-hidden className="font-serif text-growth-ink">”</span>
            </blockquote>
            <figcaption className="mt-3 text-[13px] text-ink-muted">
              <a href={second.url} target="_blank" rel="noreferrer" className="underline decoration-sage underline-offset-4 hover:text-forest">
                {second.source}, {second.date}
              </a>
            </figcaption>
          </figure>
        )}
      </div>
      <p className="mt-10 text-[13px] text-ink-muted">Public posts from store owners. They describe the problem; they are not First Five customers.</p>
    </Section>
  );
}

// ───────────────────────────── 3. How it works ─────────────────────────────

const STAGES = [
  { n: "01", title: "Find out why", body: "Understand what's stopping shoppers." },
  { n: "02", title: "Make the change", body: "Improve what actually matters." },
  { n: "03", title: "Test what works", body: "Measure before deciding." },
];

function HowItWorks() {
  return (
    <Section id="how" title="From guesswork to better decisions.">
      <ol className="relative grid gap-4 md:grid-cols-3 md:gap-0">
        <span aria-hidden className="absolute left-[16.6%] right-[16.6%] top-6 hidden h-px bg-forest/40 md:block" />
        {STAGES.map((s) => (
          <li key={s.n} className="relative md:px-6 md:text-center">
            <span className="relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-obsidian text-[14px] font-semibold text-ivory">{s.n}</span>
            <h3 className="mt-4 text-[22px] font-semibold text-obsidian">{s.title}</h3>
            <p className="mt-1.5 text-[16px] text-ink-soft">{s.body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-12 text-center text-[15px] text-ink-soft md:mx-auto md:max-w-xl">
        You approve every change before any shopper sees it. First Five's AI explains the evidence; it doesn't edit your store on its own.
      </p>
    </Section>
  );
}

// ───────────────────────────── 4. Closing ─────────────────────────────

function ClosingCta() {
  return (
    <section className="bg-obsidian px-4 py-20 text-center sm:px-8 sm:py-24" aria-labelledby="closing-title">
      <h2 id="closing-title" className="mx-auto max-w-3xl text-[34px] font-semibold leading-tight tracking-[-0.03em] text-ivory [text-wrap:balance] sm:text-[52px]">
        See the difference for yourself.
      </h2>
      <div className="mt-8 flex flex-col items-center gap-3">
        <DemoCta tone="light" />
        <span className="text-[14px] text-slate">No signup needed. It takes about a minute.</span>
      </div>
    </section>
  );
}
