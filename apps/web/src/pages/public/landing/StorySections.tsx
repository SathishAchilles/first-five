import { SKIN_AND_CO } from "@firstfive/shared";
import clsx from "clsx";
import { ArrowRight, Check, Clock3, MousePointerClick, PackageSearch, ShoppingBag, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { ProductPageMock } from "../../../components/storefront";
import { buttonClass } from "../../../components/ui";
import { useStoryPlayer } from "../../../lib/story";
import { ChannelChip, MiniScreen, PersonIcon, ShopperScene } from "./art";
import { DEMO_VIDEO_URL, Section, StoryControls, Tag } from "./kit";

const D = SKIN_AND_CO;

// ───────────────────────────── Hero ─────────────────────────────

export function Hero() {
  const watchTo = DEMO_VIDEO_URL ? "/judges#video" : "/tour";
  return (
    <section className="overflow-hidden bg-ivory px-4 pb-20 pt-12 sm:px-8 sm:pb-28 sm:pt-20" aria-labelledby="hero-title">
      <div className="mx-auto grid max-w-[1180px] items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.14em] text-growth-ink">Built for ecommerce growth</p>
          <h1 id="hero-title" className="text-[40px] font-semibold leading-[1.05] tracking-tight text-forest sm:text-[56px]">
            Turn more visitors into paying customers.
          </h1>
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-ink-soft">
            First Five finds out why shoppers leave your online store without buying, helps you fix what's stopping them and measures what actually works.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/app" className={buttonClass("primary", "lg", "px-6")}>
              Explore First Five <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link to={watchTo} className={buttonClass("secondary", "lg", "px-6")}>
              Watch how it works
            </Link>
          </div>
          <p className="mt-4 text-[14px] text-ink-muted">No sign-up needed. Try it for yourself.</p>
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}

function HeroVisual() {
  const sources = ["meta_ads", "google_ads", "instagram_ads", "organic_search", "referral"] as const;
  return (
    <div className="relative" aria-label="Shoppers arrive from ads and search, browse the Skin & Co. store, and First Five shows what's stopping them" role="img">
      <div className="grid grid-cols-[auto_1fr] items-center gap-4 sm:grid-cols-[auto_1fr_1fr] sm:gap-6">
        <ul className="flex flex-col gap-2.5" aria-hidden>
          {sources.map((c, i) => (
            <li key={c} className="relative flex items-center">
              <ChannelChip channel={c} />
              <span className="hero-flow ml-2 hidden h-px w-8 bg-sage sm:block" style={{ animationDelay: `${i * 0.35}s` }} />
            </li>
          ))}
        </ul>
        <div aria-hidden>
          <ProductPageMock focus="details" />
          <p className="mt-2 text-center text-[12px] text-ink-muted">Your store</p>
        </div>
        <div className="col-span-2 space-y-3 sm:col-span-1" aria-hidden>
          <div className="rounded-xl border border-sage bg-surface p-4 shadow-soft">
            <div className="flex items-center justify-between text-[12px] font-semibold text-ink-muted">
              <span>Recurring problem</span>
              <span className="whitespace-nowrap rounded-full bg-amber-soft px-2 py-0.5 text-amber-ink">{D.mainProblem.affectedSessions} sessions</span>
            </div>
            <p className="mt-2 text-[14px] font-semibold leading-snug text-forest">{D.mainProblem.title}</p>
            <p className="mt-2 text-[13px] text-ink-soft">“{D.mainProblem.quotes[4]}”</p>
          </div>
          <div className="rounded-xl border border-sage bg-surface p-4 shadow-soft">
            <div className="text-[12px] font-semibold text-ink-muted">Fix first</div>
            <p className="mt-1 text-[14px] font-semibold text-forest">{D.opportunities[0]!.title}</p>
            <div className="mt-2 flex items-center gap-2 text-[12px] text-growth-ink">
              <Check className="h-3.5 w-3.5" aria-hidden /> Test it, then measure it
            </div>
          </div>
        </div>
      </div>
      <p className="mt-6 text-[12px] text-ink-muted">
        <Tag>Sample store</Tag> <span className="ml-1">Skin & Co. is a fictional store. Direct Meta and Google Ads connections are planned.</span>
      </p>
    </div>
  );
}

// ───────────────────────────── The problem ─────────────────────────────

export function Problem() {
  const p = useStoryPlayer(3, 1800);
  const concerns = ["Will this work for my skin?", "Why is delivery so expensive?", "Which product should I choose?"];
  return (
    <Section
      id="problem"
      tone="white"
      title="You're bringing customers to your store. Why are they leaving?"
      intro="Some shoppers have questions. Some can't find what they're looking for. Others simply aren't convinced enough to buy. Knowing where they leave doesn't always tell you why."
    >
      <div ref={p.ref} className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1.5 sm:gap-2" role="img" aria-label="100 visitors: 2 buy and 98 leave">
            {Array.from({ length: 100 }, (_, i) => {
              const buyer = i === 37 || i === 81;
              return (
                <PersonIcon
                  key={i}
                  className={clsx(
                    "h-auto w-full transition-all duration-700 motion-reduce:transition-none",
                    buyer ? "text-growth" : "text-forest",
                    p.step >= 1 && !buyer && "opacity-15",
                    p.step >= 1 && buyer && "scale-125",
                  )}
                />
              );
            })}
          </div>
          <div className="mt-6 space-y-1 text-[18px]" aria-live="polite">
            <p className="font-semibold text-forest">100 people visit your store.</p>
            <p className={clsx("transition-opacity duration-500", p.step >= 1 ? "opacity-100" : "opacity-0")}>
              Only <span className="font-semibold text-growth-ink">2</span> make a purchase.
            </p>
            <p className={clsx("transition-opacity duration-500", p.step >= 2 ? "opacity-100" : "opacity-0")}>What happened to the other 98?</p>
          </div>
          <p className="mt-3 text-[13px] text-ink-muted">
            <Tag>Illustrative</Tag> <span className="ml-1">An example store with a 2% conversion rate.</span>
          </p>
          <StoryControls label="Visitors example" className="mt-5" {...p} />
        </div>
        <div className="relative">
          <ShopperScene className="w-full" />
          <ul className="mt-4 space-y-2">
            {concerns.map((c, i) => (
              <li
                key={c}
                className={clsx(
                  "w-fit rounded-2xl rounded-bl-sm border border-sage bg-ivory px-4 py-2 text-[15px] text-forest shadow-card transition-all duration-500",
                  p.step >= 2 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
                )}
                style={{ transitionDelay: `${i * 180}ms`, marginLeft: `${i * 18}px` }}
              >
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-14 text-center text-[22px] font-semibold text-forest sm:text-[26px]">Knowing where customers leave isn't the same as knowing why.</p>
    </Section>
  );
}

// ───────────────────────────── Meet First Five ─────────────────────────────

export function MeetFirstFive() {
  const top = D.opportunities[0]!;
  const exp = D.headlineExperiment;
  const o = exp.variants[0]!.results.purchase_conversion!;
  const v = exp.variants[1]!.results.purchase_conversion!;
  const stages = [
    {
      title: "Find the problem",
      text: "See where customers struggle and understand what might be stopping them from buying.",
      preview: (
        <div className="space-y-2 text-[12px]">
          <div className="flex items-center gap-2 text-ink-soft">
            <MousePointerClick className="h-3.5 w-3.5" aria-hidden /> Checked reviews 3 times
          </div>
          <div className="flex items-center gap-2 text-ink-soft">
            <Clock3 className="h-3.5 w-3.5" aria-hidden /> 2 min on the product page
          </div>
          <div className="rounded-md bg-amber-soft px-2 py-1.5 text-amber-ink">“{D.mainProblem.quotes[4]}”</div>
        </div>
      ),
    },
    {
      title: "Find a solution",
      text: "Know which changes are worth making first.",
      preview: (
        <ol className="space-y-1.5 text-[12px]">
          {D.opportunities.slice(0, 3).map((x, i) => (
            <li key={x.key} className={clsx("flex items-center gap-2 rounded-md px-2 py-1", i === 0 ? "bg-mint font-semibold text-forest" : "text-ink-soft")}>
              <span className="tabular-nums">{i + 1}</span> {x.title}
            </li>
          ))}
        </ol>
      ),
    },
    {
      title: "See what works",
      text: "Test your changes and measure the results.",
      preview: (
        <div className="space-y-2 text-[12px]">
          {[
            ["Original", o, "bg-sage"],
            ["With skin types", v, "bg-growth"],
          ].map(([label, c, tone]) => {
            const r = (c as typeof o).conversions / (c as typeof o).visitors;
            return (
              <div key={label as string}>
                <div className="flex justify-between text-ink-soft">
                  <span>{label as string}</span>
                  <span className="font-semibold tabular-nums text-forest">{(r * 100).toFixed(1)}%</span>
                </div>
                <div className="mt-0.5 h-2 rounded-full bg-sage-soft">
                  <div className={clsx("h-2 rounded-full", tone as string)} style={{ width: `${(r / 0.025) * 100}%` }} />
                </div>
              </div>
            );
          })}
          <div className="text-ink-muted">Simulated result</div>
        </div>
      ),
    },
  ];
  return (
    <Section id="how" eyebrow="How it works" title="Meet First Five." intro="One place to understand your customers, find out what's stopping them from buying and improve your online store.">
      <ol className="grid gap-6 md:grid-cols-3">
        {stages.map((s, i) => (
          <li key={s.title} className="flex flex-col rounded-2xl border border-sage bg-surface p-6">
            <span className="text-[13px] font-semibold text-growth-ink">Step {i + 1}</span>
            <h3 className="mt-1 text-[20px] font-semibold text-forest">{s.title}</h3>
            <p className="mt-2 text-[15px] text-ink-soft">{s.text}</p>
            <div className="mt-5 rounded-xl border border-sage-soft bg-ivory p-4" aria-hidden>
              {s.preview}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[13px] text-ink-muted">Previews use the fictional Skin & Co. store. {top.title} is its top opportunity.</p>
    </Section>
  );
}

// ───────────────────────────── Journey ─────────────────────────────

export function Journey() {
  const steps = [
    { label: "Where they come from", captured: "Where customers come from", screen: null, icon: Users },
    { label: "Landing page", captured: "What customers click on", screen: "landing" as const, icon: MousePointerClick },
    { label: "Product page", captured: "Which products they explore", screen: "product" as const, icon: PackageSearch },
    { label: "Cart", captured: "Where they struggle", screen: "cart" as const, icon: ShoppingBag },
    { label: "Checkout", captured: "What they tell us", screen: "checkout" as const, icon: Clock3 },
    { label: "Purchase or exit", captured: "Whether they buy", screen: "done" as const, icon: Check },
  ];
  const p = useStoryPlayer(steps.length, 1300);
  return (
    <Section
      id="product"
      eyebrow="Product"
      tone="white"
      title="From their first click to their final purchase."
      intro="Whether someone finds your store through an ad, a Google search or an Instagram post, First Five brings their journey together so you can understand what happens after they arrive."
    >
      <div ref={p.ref}>
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {steps.map((s, i) => (
            <li key={s.label} className={clsx("rounded-xl border p-3 transition-colors duration-500", i <= p.step ? "border-growth bg-ivory" : "border-sage-soft bg-surface")}>
              <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-forest">
                <span className={clsx("flex h-5 w-5 items-center justify-center rounded-full text-[11px] text-white transition-colors", i <= p.step ? "bg-growth-ink" : "bg-sage")}>{i + 1}</span>
                {s.label}
              </div>
              {s.screen ? (
                <MiniScreen kind={s.screen} />
              ) : (
                <div className="flex h-[96px] flex-wrap content-center gap-1.5" aria-hidden>
                  {["instagram_ads", "google_ads", "organic_search"].map((c) => (
                    <ChannelChip key={c} channel={c} className="px-2 py-1 text-[11px]" />
                  ))}
                </div>
              )}
              <p className={clsx("mt-2 text-[13px] transition-colors", i <= p.step ? "font-semibold text-growth-ink" : "text-ink-muted")}>
                <s.icon className="mr-1 inline h-3.5 w-3.5" aria-hidden />
                {s.captured}
              </p>
            </li>
          ))}
        </ol>
        <StoryControls label="Customer journey" className="mt-6" {...p} />
      </div>
      <div className="mt-8 grid gap-3 rounded-xl border border-sage-soft bg-ivory p-5 text-[14px] sm:grid-cols-2">
        <p>
          <Tag tone="live">Works today</Tag>
          <span className="ml-2 text-ink-soft">Tagged links (UTM), ad click IDs and referring sites on your study links, plus channel numbers you import as a CSV.</span>
        </p>
        <p>
          <Tag tone="planned">Planned</Tag>
          <span className="ml-2 text-ink-soft">Direct connections to Meta Ads and Google Ads. They aren't connected yet.</span>
        </p>
      </div>
    </Section>
  );
}
