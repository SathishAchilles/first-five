import { MERCHANT_QUOTES, SHOPPER_STATS, VELORA, type DemoJourney } from "@firstfive/shared";
import clsx from "clsx";
import { useState, type KeyboardEvent } from "react";
import { useStoryPlayer } from "../../../lib/story";
import { CHANNEL_MARKS } from "./art";
import { SourceCard, TAB_LABEL } from "./Hero";
import { Section, useInView } from "./kit";

const ACTION_TEXT: Record<string, string> = {
  review_ads: "Review the advertising",
  improve_page: "Improve the page",
  review_offer: "Review the offer",
  keep_investigating: "Keep investigating",
};

// ───────────────────────────── 2. The problem ─────────────────────────────

export function Problem() {
  const lead = MERCHANT_QUOTES.find((q) => q.date === "May 2021") ?? MERCHANT_QUOTES[0]!;
  const others = MERCHANT_QUOTES.filter((q) => q !== lead).slice(0, 2);
  const stat = SHOPPER_STATS.headline;
  return (
    <Section
      id="problem"
      tone="white"
      title="Getting visitors is hard enough. Figuring out why they don't buy shouldn't be."
      intro="Store owners are already spending money, changing their websites and trying new offers. But many still struggle to understand what is actually stopping shoppers from buying."
    >
      <div className="grid gap-12 border-t border-obsidian pt-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
        <figure>
          <blockquote className="relative text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-obsidian sm:text-[40px]">
            <span aria-hidden className="absolute -left-1 -top-8 font-serif text-[88px] leading-none text-growth sm:-left-2 sm:-top-12 sm:text-[120px]">
              “
            </span>
            <p className="relative">{lead.quote}”</p>
          </blockquote>
          <figcaption className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-soft">
            {lead.context}{" "}
            <a href={lead.url} target="_blank" rel="noreferrer" className="font-medium text-forest underline decoration-sage underline-offset-4 hover:decoration-forest">
              {lead.source}, {lead.date}
            </a>
          </figcaption>
          <div className="mt-10 grid gap-8 border-t border-line pt-8 sm:grid-cols-2">
            {others.map((q) => (
              <figure key={q.url}>
                <blockquote className="text-[18px] leading-snug text-obsidian">
                  <span aria-hidden className="mr-0.5 font-serif text-growth-ink">“</span>
                  {q.quote}
                  <span aria-hidden className="font-serif text-growth-ink">”</span>
                </blockquote>
                <figcaption className="mt-3 text-[13px] text-ink-muted">
                  <a href={q.url} target="_blank" rel="noreferrer" className="underline decoration-sage underline-offset-4 hover:text-forest">
                    {q.source}, {q.date}
                  </a>
                </figcaption>
              </figure>
            ))}
          </div>
        </figure>
        <aside className="border-t border-line pt-8 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
          <p className="text-[88px] font-semibold leading-none tracking-[-0.05em] text-forest sm:text-[112px]">{stat.value}</p>
          <p className="mt-4 text-[20px] leading-snug text-obsidian">{stat.label}.</p>
          <p className="mt-4 text-[14px] leading-relaxed text-ink-soft">
            Not every shopper who leaves has a problem to fix. Some are just looking. The job is telling them apart from the ones who were stopped.
          </p>
          <p className="mt-6 text-[13px] text-ink-muted">
            <a href={stat.url} target="_blank" rel="noreferrer" className="underline decoration-sage underline-offset-4 hover:text-forest">
              {stat.source}, page updated {stat.year}
            </a>
          </p>
        </aside>
      </div>
    </Section>
  );
}

// ───────────────────────────── 3. Three shoppers ─────────────────────────────

const JOURNEY_TAB: Record<DemoJourney["key"], string> = TAB_LABEL;

export function Journeys() {
  const [key, setKey] = useState<DemoJourney["key"]>("instagram");
  const j = VELORA.journeys.find((x) => x.key === key)!;
  const idx = VELORA.journeys.indexOf(j);
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const n = VELORA.journeys.length;
    const next = VELORA.journeys[(idx + (e.key === "ArrowRight" ? 1 : n - 1)) % n]!;
    setKey(next.key);
    document.getElementById(`journey-tab-${next.key}`)?.focus();
  };
  return (
    <Section
      id="shoppers"
      title="Three shoppers. Same store. Different reasons for leaving."
      intro="People visit your website for different reasons. When they leave without buying, their website activity doesn't always tell you why."
    >
      <div role="tablist" aria-label="Example shoppers" className="flex gap-1 border-b border-sage" onKeyDown={onKey}>
        {VELORA.journeys.map((x) => {
          const M = CHANNEL_MARKS[x.channel] ?? CHANNEL_MARKS.direct!;
          const on = x.key === key;
          return (
            <button
              key={x.key}
              id={`journey-tab-${x.key}`}
              role="tab"
              aria-selected={on}
              aria-controls="journey-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => setKey(x.key)}
              className={clsx(
                "-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-3 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-5",
                on ? "border-obsidian text-obsidian" : "border-transparent text-ink-muted hover:text-obsidian",
              )}
            >
              <M.Icon className="h-4 w-4" />
              {JOURNEY_TAB[x.key]}
            </button>
          );
        })}
      </div>
      <div id="journey-panel" role="tabpanel" aria-labelledby={`journey-tab-${key}`} className="grid gap-8 pt-8 lg:grid-cols-[300px_1fr] lg:gap-12">
        <div>
          <p className="mb-2 text-[13px] font-medium text-slate-ink">What brought them in</p>
          <SourceCard j={j} />
        </div>
        <dl key={key} className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
          <div className="ff-in">
            <dt className="text-[13px] font-medium text-slate-ink">What they wanted</dt>
            <dd className="mt-1.5 text-[20px] leading-snug text-obsidian">{j.wanted}</dd>
          </div>
          <div className="ff-in [animation-delay:80ms]">
            <dt className="text-[13px] font-medium text-slate-ink">What they did on the website</dt>
            <dd className="mt-2">
              <ol className="space-y-1.5 border-l border-sage pl-4 text-[15px] text-ink-soft">
                {j.did.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ol>
            </dd>
          </div>
          <div className="ff-in border-t border-line pt-6 [animation-delay:160ms]">
            <dt className="text-[13px] font-medium text-coral-ink">Possible reason for leaving</dt>
            <dd className="mt-1.5 text-[20px] leading-snug text-obsidian">{j.leftBecause}</dd>
          </div>
          <div className="ff-in border-t border-line pt-6 [animation-delay:240ms]">
            <dt className="text-[13px] font-medium text-growth-ink">First Five's possible recommendation</dt>
            <dd className="mt-1.5 text-[17px] leading-snug text-obsidian">{j.recommendation}</dd>
          </div>
        </dl>
      </div>
      <p className="mt-10 border-t border-line pt-4 text-[14px] text-ink-muted">
        Example journeys from VELORA Skin, a sample store. Where a shopper came from is a clue to what they wanted, not proof.
      </p>
    </Section>
  );
}

// ───────────────────────────── 4. Scattered tools ─────────────────────────────

const TOOLS = [
  { name: "Advertising platforms", q: "Where shoppers came from", sample: "Instagram ads · 7,200 visitors · $5,400 spent" },
  { name: "Website analytics", q: "What they did", sample: "Opened the ingredients twice, then left" },
  { name: "Customer feedback", q: "What they told you", sample: "“I couldn't find whether it's fragrance-free.”" },
  { name: "Testing tools", q: "Whether a change worked", sample: "Original page against a new page" },
];

export function Scattered() {
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  return (
    <Section id="data" tone="white" title="You have the data. But what should you change?" intro="Seeing what happened is useful. The hard part is deciding what to do next.">
      <div ref={ref}>
        <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((t) => (
            <div key={t.name} className="bg-surface p-5">
              <p className="text-[15px] font-semibold text-obsidian">{t.name}</p>
              <p className="mt-0.5 text-[14px] text-ink-muted">{t.q}</p>
              <p className="mt-5 rounded-md bg-ivory px-3 py-2 text-[13px] text-ink-soft">{t.sample}</p>
            </div>
          ))}
        </div>
        {/* The connecting work, drawn as lines converging on one decision */}
        <svg viewBox="0 0 1000 120" preserveAspectRatio="none" className="hidden h-[120px] w-full lg:block" aria-hidden>
          {[125, 375, 625, 875].map((x, i) => (
            <path
              key={x}
              d={`M${x} 0 C ${x} 70, 500 50, 500 120`}
              fill="none"
              stroke="#8E9B94"
              strokeWidth="1.5"
              strokeDasharray="4 5"
              vectorEffect="non-scaling-stroke"
              className={clsx("transition-opacity duration-700", inView ? "opacity-100" : "opacity-0")}
              style={{ transitionDelay: `${i * 120}ms` }}
            />
          ))}
        </svg>
        <div className="mx-auto mt-6 max-w-3xl rounded-xl border border-obsidian bg-ivory p-6 text-center lg:mt-0">
          <p className="text-[15px] text-ink-soft">Today you connect these by hand, then decide on a hunch.</p>
          <p className="mt-2 text-[22px] font-semibold text-obsidian">What should change?</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {Object.values(ACTION_TEXT).map((a) => (
              <span key={a} className="rounded-full border border-sage bg-surface px-3 py-1 text-[13px] text-ink-soft">
                {a}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

// ───────────────────────────── 5. One system ─────────────────────────────

const STEPS = [
  { n: "01", title: "Understand", body: "See where shoppers come from and what they do.", ai: null },
  {
    n: "02",
    title: "Investigate",
    body: "Find out what is stopping them from buying.",
    ai: "When a shopper seems stuck, it asks one optional question on the page and links the answer with what they did.",
  },
  {
    n: "03",
    title: "Improve",
    body: "Create a relevant change.",
    ai: "It groups similar answers into a pattern, explains the likely reason and drafts a change to test.",
  },
  { n: "04", title: "Test", body: "Check whether it helps.", ai: null },
];

export function OneSystem() {
  const story = useStoryPlayer(STEPS.length + 1, 900);
  const s = story.step;
  return (
    <Section id="how" tone="obsidian" title="One system to understand, improve and test." intro="First Five's AI does the slow part of finding out. It notices, asks, links and drafts. You decide what changes.">
      <div ref={story.ref}>
        <ol className="relative grid gap-8 md:grid-cols-4 md:gap-6">
          {/* the line through the four steps */}
          <span aria-hidden className="absolute left-[22px] right-[calc(25%-4px)] top-[22px] hidden h-px bg-obsidian-soft md:block">
            <span className="absolute inset-y-0 left-0 bg-growth transition-[width] duration-700 ease-out" style={{ width: `${(Math.min(s, 3) / 3) * 100}%` }} />
          </span>
          {STEPS.map((st, i) => (
            <li key={st.n} className="relative">
              <button
                onClick={() => story.goto(i)}
                className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-growth"
                aria-current={s === i ? "step" : undefined}
              >
                <span
                  className={clsx(
                    "relative z-10 flex h-11 w-11 items-center justify-center rounded-full border text-[14px] font-semibold tabular-nums transition-colors duration-500",
                    i <= s ? "border-growth bg-growth text-obsidian" : "border-obsidian-soft bg-obsidian text-slate",
                  )}
                >
                  {st.n}
                </span>
                <span className={clsx("mt-5 block text-[24px] font-semibold transition-colors duration-500", i <= s ? "text-ivory" : "text-slate")}>{st.title}</span>
                <span className="mt-2 block text-[16px] leading-relaxed text-sage">{st.body}</span>
                {st.ai && (
                  <span className="mt-3 block border-l-2 border-growth pl-3 text-[14px] leading-relaxed text-ivory/90">
                    <span className="block text-[12px] font-semibold text-growth">First Five's AI</span>
                    {st.ai}
                  </span>
                )}
                {st.n === "04" && <span className="mt-3 block border-l-2 border-obsidian-soft pl-3 text-[14px] leading-relaxed text-sage">You approve the change before any shopper sees it.</span>}
              </button>
            </li>
          ))}
        </ol>
        {/* the loop back */}
        <div className="mt-10 hidden md:block" aria-hidden>
          <svg viewBox="0 0 1000 60" preserveAspectRatio="none" className="h-[60px] w-full">
            <path
              d="M875 0 C 875 50, 860 50, 820 50 L 180 50 C 140 50, 125 50, 125 0"
              fill="none"
              stroke={s >= 4 ? "#91D3AC" : "#1B2620"}
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              className="transition-[stroke] duration-700"
            />
            <path d="M118 12 L125 0 L132 12" fill="none" stroke={s >= 4 ? "#91D3AC" : "#1B2620"} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <div className="mt-8 flex flex-col gap-2 border-t border-obsidian-soft pt-6 sm:flex-row sm:items-center sm:justify-between md:mt-0 md:border-t-0 md:pt-0">
          <p className={clsx("text-[18px] font-semibold transition-colors duration-500", s >= 4 ? "text-growth" : "text-slate")}>Learn and repeat</p>
          <p className="text-[15px] text-sage">You approve every change before it goes live.</p>
        </div>
      </div>
    </Section>
  );
}

export { ACTION_TEXT };
