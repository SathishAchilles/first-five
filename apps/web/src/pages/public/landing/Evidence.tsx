import { ACTION_LABELS, VELORA, type OpportunityAction } from "@firstfive/shared";
import clsx from "clsx";
import { ArrowRight } from "lucide-react";
import { useRef, useState } from "react";
import { ProductPageMock } from "../../../components/storefront";
import { useStoryPlayer } from "../../../lib/story";
import { Section, StoryControls } from "./kit";

// ───────────────────────────── 6. Find out ─────────────────────────────

const KIND_LABEL = { observed: "Observed", asked: "Asked by First Five's AI", confirmed: "Reported by the shopper", insight: "Possible explanation" } as const;
const KIND_TONE = { observed: "text-slate-ink", asked: "text-forest", confirmed: "text-coral-ink", insight: "text-growth-ink" } as const;

export function FindOut() {
  const journey = VELORA.storyJourney;
  const total = journey.length + 1;
  const story = useStoryPlayer(total, 1500);
  // Until playback first starts, show the whole story so nothing looks disabled.
  const started = useRef(false);
  if (story.playing || story.step !== 0) started.current = true;
  const s = started.current ? story.step : total - 1;
  const focus = s === 1 || s === 3 ? "ingredients" : s === 2 ? "reviews" : null;
  const asked = s >= 4;
  const answered = s >= 5;
  const p = VELORA.mainProblem;
  const opp = VELORA.opportunities.find((o) => o.problem === p.key)!;

  return (
    <Section
      id="product"
      title="Don't guess what shoppers need. Find out."
      intro="Follow one VELORA shopper who searched for a moisturiser for sensitive skin. First Five's AI notices when a shopper seems stuck and asks one optional question on the page. It links the answer with what they did, groups similar answers into a pattern, explains the likely reason and drafts a change to test. You approve it before anything changes."
    >
      <div ref={story.ref} className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        {/* The shopper's screen */}
        <div className="self-start lg:sticky lg:top-24">
          <div className="relative">
            <ProductPageMock size="lg" focus={focus} />
            <div
              className={clsx(
                "absolute bottom-3 right-3 w-[min(300px,calc(100%-24px))] rounded-xl border border-line bg-surface p-4 shadow-float transition-all duration-500",
                asked ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
              )}
              aria-hidden={!asked}
            >
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-extrabold tracking-[-0.05em] text-obsidian">
                  firstfive<span className="text-growth">.</span>
                </span>
                <span className="text-ink-muted">Optional · Skip</span>
              </div>
              <p className="mt-2 text-[14px] font-medium leading-snug text-obsidian">{VELORA.contextualQuestion}</p>
              <div className={clsx("mt-3 rounded-lg bg-ivory px-3 py-2 text-[14px] text-obsidian transition-opacity duration-500", answered ? "opacity-100" : "opacity-0")}>
                {journey[5].text}
              </div>
            </div>
          </div>
          <StoryControls label="Shopper story" className="mt-4" step={s} total={total} playing={story.playing} play={story.play} pause={story.pause} next={story.next} prev={story.prev} replay={story.replay} />
        </div>

        {/* What First Five records */}
        <div>
          <ol className="space-y-0">
            {journey.slice(0, 6).map((e, i) => (
              <li key={i} className={clsx("grid grid-cols-[52px_1fr] gap-3 border-t border-line py-3 transition-opacity duration-500", i <= s ? "opacity-100" : "opacity-25")}>
                <span className="pt-0.5 text-[13px] tabular-nums text-ink-muted">{e.at}</span>
                <div>
                  <span className={clsx("text-[12px] font-semibold", KIND_TONE[e.kind])}>{KIND_LABEL[e.kind]}</span>
                  <p className={clsx("text-[15px] leading-snug", e.kind === "confirmed" ? "font-medium text-obsidian" : "text-ink-soft")}>
                    {e.kind === "confirmed" ? `“${e.text}”` : e.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className={clsx("border-t border-obsidian pt-5 transition-opacity duration-500", s >= 6 ? "opacity-100" : "opacity-25")}>
            <p className="text-[12px] font-semibold text-growth-ink">Pattern found by First Five's AI</p>
            <p className="mt-1 text-[15px] text-obsidian">Is it just this shopper? First Five's AI groups similar answers and looks for the same pattern in other visits.</p>
            <div className="mt-3 flex flex-wrap gap-[5px]" role="img" aria-label={`${p.affectedSessions} of ${p.outOf} sensitive-skin shoppers showed the same pattern`}>
              {Array.from({ length: p.outOf }, (_, i) => (
                <span
                  key={i}
                  className={clsx("h-3 w-3 rounded-full transition-colors duration-500", s >= 6 && i < p.affectedSessions ? "bg-coral" : "bg-sage")}
                  style={{ transitionDelay: `${i * 18}ms` }}
                />
              ))}
            </div>
            <p className="mt-2 text-[14px] text-ink-soft">
              <span className="font-semibold text-obsidian">
                {p.affectedSessions} of {p.outOf}
              </span>{" "}
              sensitive-skin shoppers showed the same pattern.
            </p>
          </div>

          <div className={clsx("mt-5 rounded-xl bg-obsidian p-5 transition-all duration-500", s >= 7 ? "opacity-100" : "opacity-25")}>
            <p className="text-[12px] font-semibold text-growth">Likely reason and a change to test. Written by First Five AI from this evidence</p>
            <p className="mt-1 text-[20px] font-semibold leading-snug text-ivory">{opp.title}.</p>
            <p className="mt-2 text-[14px] leading-relaxed text-sage">One answer is a clue, not a universal cause. A repeated pattern is a reason to test. The owner approves the change first.</p>
          </div>
        </div>
      </div>
    </Section>
  );
}

// ───────────────────────────── 7. Not every problem needs a new website ─────────────────────────────

const DECISIONS: { action: OpportunityAction; finding: string; outcome: string }[] = [
  { action: "review_ads", finding: "The wrong shoppers are arriving", outcome: "Review the advertising" },
  { action: "improve_page", finding: "Shoppers cannot find information", outcome: "Improve the page" },
  { action: "review_offer", finding: "The offer is unsuitable", outcome: "Review the offer" },
  { action: "keep_investigating", finding: "Evidence is insufficient", outcome: "Keep investigating" },
];

export function Decide() {
  const [sel, setSel] = useState<OpportunityAction>("improve_page");
  const d = DECISIONS.find((x) => x.action === sel)!;
  const opp = VELORA.opportunities.find((o) => o.action === sel)!;
  const problem = VELORA.problems.find((pr) => pr.key === opp.problem)!;
  return (
    <Section id="decide" tone="white" title="Not every problem needs a new website." intro="First Five recommends the kind of fix that matches the evidence. Choose a finding to see where it leads.">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.25fr] lg:gap-12">
        <div role="tablist" aria-label="Findings" className="divide-y divide-line self-start border-y border-line">
          {DECISIONS.map((x) => {
            const on = x.action === sel;
            return (
              <button
                key={x.action}
                role="tab"
                aria-selected={on}
                aria-controls="decision-panel"
                onClick={() => setSel(x.action)}
                className={clsx(
                  "group flex w-full items-center justify-between gap-4 px-2 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  on ? "bg-ivory" : "hover:bg-ivory/60",
                )}
              >
                <span className={clsx("text-[18px] leading-snug", on ? "font-semibold text-obsidian" : "text-ink-soft")}>{x.finding}</span>
                <span className={clsx("flex shrink-0 items-center gap-2 text-[14px] font-medium", on ? "text-forest" : "text-slate-ink")}>
                  <ArrowRight className={clsx("h-4 w-4 transition-transform", on && "translate-x-1")} aria-hidden />
                  <span className="hidden sm:inline">{x.outcome}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div id="decision-panel" role="tabpanel" key={sel} className="ff-in rounded-2xl border border-line bg-ivory p-6 sm:p-8">
          <p className="text-[13px] font-medium text-slate-ink">Recommended next step</p>
          <p className="mt-1 text-[32px] font-semibold leading-tight tracking-[-0.02em] text-obsidian">{d.outcome}</p>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-soft">{ACTION_LABELS[sel].detail}</p>
          <div className="mt-6 border-t border-sage pt-5">
            <p className="text-[13px] font-medium text-slate-ink">Example from VELORA</p>
            <p className="mt-1 text-[16px] text-obsidian">{problem.title}.</p>
            <p className="mt-1 text-[15px] text-ink-soft">{opp.suggestion}</p>
          </div>
          <p className={clsx("mt-6 text-[14px]", sel === "improve_page" ? "text-growth-ink" : "text-ink-muted")}>
            {sel === "improve_page" ? (
              <a href="#variations" className="inline-flex items-center gap-1.5 font-semibold text-forest underline decoration-sage underline-offset-4 hover:decoration-forest">
                First Five can draft a page change to test <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
            ) : sel === "keep_investigating" ? (
              "First Five keeps asking shoppers before anything changes."
            ) : (
              "First Five flags this for you. It doesn't change your ads, prices or products."
            )}
          </p>
        </div>
      </div>
    </Section>
  );
}
