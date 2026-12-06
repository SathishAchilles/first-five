import { compareProportions, scoreOpportunity, SKIN_AND_CO, SIMULATED_RESULTS_LABEL } from "@firstfive/shared";
import clsx from "clsx";
import { ArrowRight, CheckCircle2, ChevronDown, Eye, HelpCircle, Lightbulb, MessageCircle, MousePointer2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ProductPageMock } from "../../../components/storefront";
import { useFlip } from "../../../lib/flip";
import { useStoryPlayer } from "../../../lib/story";
import { Section, StoryControls, Tag } from "./kit";

const D = SKIN_AND_CO;
const TOTAL_SESSIONS = D.sessions.length;

// ───────────────────────────── Behaviour + feedback ─────────────────────────────

const KIND_STYLE = {
  observed: { label: "Observed", icon: Eye, cls: "border-sage bg-surface text-forest" },
  asked: { label: "Asked in the moment", icon: HelpCircle, cls: "border-sage bg-ivory text-forest" },
  confirmed: { label: "Customer said", icon: MessageCircle, cls: "border-amber bg-amber-soft text-amber-ink" },
  insight: { label: "First Five's read", icon: Lightbulb, cls: "border-growth bg-mint text-forest" },
} as const;

export function BehaviourAndFeedback() {
  const story = D.storyJourney;
  const p = useStoryPlayer(story.length, 2200);
  const focus = (["details", "ingredients", "reviews", null, null, "add"] as const)[p.step] ?? null;
  const cursor = [
    { x: "50%", y: "10%" },
    { x: "62%", y: "52%" },
    { x: "70%", y: "86%" },
    { x: "62%", y: "70%" },
    { x: "62%", y: "70%" },
    { x: "62%", y: "70%" },
  ][p.step]!;
  return (
    <Section
      id="differentiation"
      title="See what your customers do. Understand why they do it."
      intro="A customer can spend five minutes exploring a product and still leave without buying. First Five looks at what happened during that visit and helps uncover what held them back."
    >
      <div ref={p.ref} className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-center rounded-2xl border border-sage bg-[#EFE6D8] p-4 sm:p-8">
          <div className="mb-3 flex items-center justify-between text-[13px] text-ink-soft">
            <span>skinandco.example</span>
            <Tag>Sample store</Tag>
          </div>
          <div className="relative">
            <ProductPageMock focus={focus} className="text-[13px]" />
            <MousePointer2
              aria-hidden
              className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 fill-forest text-ivory drop-shadow transition-all duration-700 ease-out motion-reduce:transition-none"
              style={{ left: cursor.x, top: cursor.y }}
            />
          </div>
          <div className={clsx("mt-4 min-h-[92px] transition-opacity duration-500", p.step >= 3 ? "opacity-100" : "opacity-0")} aria-hidden={p.step < 3}>
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm border border-sage bg-surface p-3 text-[14px] shadow-soft">
              <div className="font-semibold text-forest">{story[3].text}</div>
              <div className={clsx("mt-1.5 rounded-md bg-amber-soft px-2 py-1 text-amber-ink transition-opacity", p.step >= 4 ? "opacity-100" : "opacity-0")}>{story[4].text}</div>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-sage bg-surface p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-[15px] font-semibold text-forest">First Five · session timeline</span>
            <span className="text-[12px] text-ink-muted">Shopper 001</span>
          </div>
          <ol className="space-y-2.5" aria-live="polite">
            {story.map((e, i) => {
              const k = KIND_STYLE[e.kind];
              return (
                <li
                  key={i}
                  className={clsx(
                    "flex gap-3 rounded-xl border px-3 py-2.5 transition-all duration-500 motion-reduce:transition-none",
                    k.cls,
                    i <= p.step ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-1 opacity-0",
                  )}
                  aria-hidden={i > p.step}
                >
                  <span className="w-11 shrink-0 pt-0.5 text-[12px] tabular-nums text-ink-muted">{e.at}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide opacity-80">
                      <k.icon className="h-3.5 w-3.5" aria-hidden /> {k.label}
                    </div>
                    <div className="text-[14px]">{e.kind === "confirmed" ? `“${e.text}”` : e.text}</div>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-[13px] text-ink-muted">
            Observed steps are what the shopper did. The read at the end is a reasoned interpretation, confirmed by what the shopper told us. First Five doesn't guess what people think.
          </p>
          <StoryControls label="Shopping session" className="mt-4" {...p} />
        </div>
      </div>
      <p className="mt-14 text-center text-[22px] font-semibold text-forest sm:text-[26px]">Sometimes, the difference between a visitor and a customer is one unanswered question.</p>
    </Section>
  );
}

// ───────────────────────────── Recurring problems ─────────────────────────────

export function RecurringProblems() {
  const p = useStoryPlayer(2, 2000);
  const quotes = D.mainProblem.quotes.slice(0, 4);
  const merged = p.step >= 1;
  return (
    <Section
      id="patterns"
      tone="white"
      title="One customer's problem might be a problem for hundreds of others."
      intro="First Five looks for patterns across customer journeys. Instead of going through hundreds of recordings yourself, you can see the problems that keep coming up."
    >
      <div ref={p.ref} className="grid items-center gap-8 lg:grid-cols-[1fr_auto_1fr]">
        <ul className="grid grid-cols-2 gap-3">
          {quotes.map((q, i) => (
            <li
              key={q}
              className={clsx(
                "rounded-2xl rounded-bl-sm border border-sage bg-ivory px-4 py-3 text-[15px] text-forest transition-all duration-700 motion-reduce:transition-none",
                merged ? "scale-95 opacity-50" : "opacity-100",
              )}
              style={{ transitionDelay: `${i * 120}ms` }}
            >
              “{q}”
              <div className="mt-1 text-[12px] text-ink-muted">Shopper {String(i * 37 + 4).padStart(3, "0")}</div>
            </li>
          ))}
        </ul>
        <ArrowRight className={clsx("mx-auto h-8 w-8 rotate-90 text-growth transition-opacity lg:rotate-0", merged ? "opacity-100" : "opacity-30")} aria-hidden />
        <div className={clsx("rounded-2xl border-2 bg-surface p-6 shadow-soft transition-all duration-700 motion-reduce:transition-none", merged ? "border-growth opacity-100" : "border-sage opacity-40")}>
          <div className="text-[12px] font-semibold uppercase tracking-wide text-growth-ink">Recurring problem</div>
          <p className="mt-2 text-[20px] font-semibold leading-snug text-forest">{D.mainProblem.title}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-[14px]">
            <div>
              <dt className="text-ink-muted">Affected sessions</dt>
              <dd className="text-[22px] font-semibold tabular-nums text-amber-ink">
                {D.mainProblem.affectedSessions} <span className="text-[14px] font-normal text-ink-muted">of {TOTAL_SESSIONS}</span>
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Evidence</dt>
              <dd className="font-semibold text-forest">Behaviour + feedback</dd>
            </div>
          </dl>
          <Link to="/app/opportunities" className="mt-4 inline-flex items-center gap-1 text-[14px] font-semibold text-growth-ink hover:underline">
            View supporting customer journeys <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <div className="mt-3">
            <Tag>Sample data</Tag>
          </div>
        </div>
      </div>
      <StoryControls label="Patterns" className="mt-6" {...p} />
    </Section>
  );
}

// ───────────────────────────── Prioritise ─────────────────────────────

export function Prioritise() {
  const rows = D.opportunities.map((o) => {
    const prob = D.problems.find((x) => x.key === o.problem)!;
    const score = scoreOpportunity({ affected: prob.affectedSessions, total: TOTAL_SESSIONS, impact: o.impact, effort: o.effort, evidence: prob.evidenceStrength });
    return { o, prob, score };
  });
  const ranked = [...rows].sort((a, b) => b.score.score - a.score.score);
  // Start in the order problems were first noticed, then settle into priority order.
  const initial = [rows[2]!, rows[1]!, rows[3]!, rows[0]!];
  const p = useStoryPlayer(2, 1600);
  const order = p.step >= 1 ? ranked : initial;
  const [open, setOpen] = useState<string | null>(null);
  const listRef = useFlip(order.map((r) => r.o.key).join(","));
  const label = { low: "Low", medium: "Medium", high: "High" } as const;
  const evidence = { supported: "Strong", limited: "Some", inconclusive: "Weak" } as const;
  return (
    <Section
      id="prioritise"
      title="You don't need to fix everything. Just the things that matter most."
      intro="First Five helps you decide what to fix first, based on how many customers are affected, the potential impact on sales and how much effort it takes."
    >
      <div ref={p.ref} className="rounded-2xl border border-sage bg-surface">
        <div className="hidden grid-cols-[2.5rem_1fr_8rem_6rem_6rem_6rem_6rem] gap-3 border-b border-sage-soft px-5 py-3 text-[12px] font-semibold uppercase tracking-wide text-ink-muted md:grid">
          <span>#</span>
          <span>Opportunity</span>
          <span>Sessions</span>
          <span>Evidence</span>
          <span>Impact</span>
          <span>Effort</span>
          <span>Priority</span>
        </div>
        <ol ref={listRef} className="relative">
          {order.map(({ o, prob, score }, i) => {
            const expanded = open === o.key;
            return (
              <li key={o.key} data-flip-id={o.key} className="border-b border-sage-soft bg-surface last:border-0">
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : o.key)}
                  aria-expanded={expanded}
                  className="grid w-full grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent md:grid-cols-[2.5rem_1fr_8rem_6rem_6rem_6rem_6rem]"
                >
                  <span className={clsx("text-[20px] font-semibold tabular-nums", i === 0 ? "text-growth-ink" : "text-forest")}>{i + 1}</span>
                  <span className="font-semibold text-forest">
                    {o.title}
                    <ChevronDown className={clsx("ml-1 inline h-4 w-4 text-ink-muted transition-transform", expanded && "rotate-180")} aria-hidden />
                  </span>
                  <span className="hidden tabular-nums text-amber-ink md:block">
                    {prob.affectedSessions} of {TOTAL_SESSIONS}
                  </span>
                  <span className="hidden text-ink-soft md:block">{evidence[prob.evidenceStrength]}</span>
                  <span className="hidden text-ink-soft md:block">{label[o.impact]}</span>
                  <span className="hidden text-ink-soft md:block">{label[o.effort]}</span>
                  <span className="font-semibold tabular-nums text-forest">{score.score}</span>
                </button>
                {expanded && (
                  <div className="space-y-1 bg-ivory px-5 pb-4 pl-[4.25rem] text-[14px] text-ink-soft">
                    <p>{prob.summary}</p>
                    <p>
                      Reach {score.reachPct}% ({prob.affectedSessions} of {TOTAL_SESSIONS} sessions) × impact {score.impactWeight} × evidence {score.evidenceWeight} ÷ effort {score.effortWeight} ={" "}
                      <span className="font-semibold text-forest">{score.score}</span>
                    </p>
                    <p className="text-ink-muted">Suggested fix: {o.suggestion}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <StoryControls label="Prioritisation" {...p} />
        <p className="text-[13px] text-ink-muted">
          <Tag>Sample data</Tag> <span className="ml-1">Impact is a rating you can change. First Five doesn't invent revenue figures.</span>
        </p>
      </div>
    </Section>
  );
}

// ───────────────────────────── Experiment design ─────────────────────────────

export function ExperimentDesign() {
  const steps = ["Review the customer problem", "Generate or edit a hypothesis", "Decide what change to test", "Define the success metric", "Review the proposed experiment", "Approve the experiment"];
  const p = useStoryPlayer(steps.length, 1100);
  return (
    <Section
      id="experiment"
      tone="white"
      title="Found a problem? Now let's fix it."
      intro="First Five helps you turn customer problems into practical website changes. Review the suggested improvements, decide what to test and see whether customers respond better."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <figure>
          <figcaption className="mb-2 text-[14px] font-semibold text-forest">Original</figcaption>
          <ProductPageMock variant="original" className="text-[13px]" />
        </figure>
        <figure>
          <figcaption className="mb-2 text-[14px] font-semibold text-forest">Suggested improvement (outlined)</figcaption>
          <ProductPageMock variant="improved" highlight className="text-[13px]" />
        </figure>
      </div>
      <div ref={p.ref} className="mt-10 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl border border-sage bg-ivory p-6">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-growth-ink">The experiment question</div>
          <p className="mt-2 text-[19px] font-semibold leading-snug text-forest">Does making skin-type information easier to find encourage more customers to add the product to their cart?</p>
          <dl className="mt-5 space-y-2 text-[14px]">
            <div className="flex flex-wrap gap-2">
              <dt className="text-ink-muted">Primary metric</dt>
              <dd className="font-semibold text-forest">Add-to-cart rate</dd>
            </div>
            <div className="flex flex-wrap gap-2">
              <dt className="text-ink-muted">Also watching</dt>
              <dd className="font-semibold text-forest">Purchase conversion</dd>
            </div>
          </dl>
          <p className="mt-5 rounded-lg border border-sage bg-surface px-3 py-2 text-[13px] text-ink-soft">
            You make the change in your own store tools or with your developer. First Five gives you the plan, a checklist and a ready-to-paste prompt for an AI coding tool. It doesn't edit your website.
          </p>
        </div>
        <div>
          <ol className="space-y-2">
            {steps.map((s, i) => (
              <li key={s} className={clsx("flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors duration-500", i <= p.step ? "border-growth bg-surface" : "border-sage-soft bg-surface")}>
                <CheckCircle2 className={clsx("h-5 w-5 shrink-0 transition-colors", i <= p.step ? "text-growth-ink" : "text-sage")} aria-hidden />
                <span className={clsx("text-[15px]", i <= p.step ? "font-semibold text-forest" : "text-ink-muted")}>{s}</span>
              </li>
            ))}
          </ol>
          <StoryControls label="Experiment steps" className="mt-4" {...p} />
        </div>
      </div>
    </Section>
  );
}

// ───────────────────────────── Results ─────────────────────────────

export function Results() {
  const card = (key: string) => {
    const e = D.experiments.find((x) => x.key === key)!;
    const m = e.key === "exp_skin_type" ? "purchase_conversion" : e.primaryMetric;
    const c = compareProportions(e.variants[0]!.results[m]!, e.variants[1]!.results[m]!, e.minSamplePerVariant);
    return { e, c };
  };
  const head = card("exp_skin_type");
  const others = [card("exp_delivery"), card("exp_finder")];
  const p = useStoryPlayer(3, 1400);
  const max = 2.5;
  const tone = { positive: "text-growth-ink bg-mint", negative: "text-amber-ink bg-amber-soft", inconclusive: "text-ink-soft bg-sage-soft" } as const;
  return (
    <Section id="results" title="Don't guess if it worked. Find out." intro="Track how customers respond to your changes. See what's working, what's not and what you should try next.">
      <div ref={p.ref} className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-sage bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[17px] font-semibold text-forest">{head.e.name}</h3>
            <span className={clsx("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", tone[head.c.outcome])}>Positive</span>
          </div>
          <p className="mt-1 text-[14px] text-ink-muted">Purchase conversion (the downstream metric), 12,000 visitors per version. Add-to-cart, the primary metric, also rose.</p>
          <div className="mt-6 space-y-5">
            {[
              ["Original version", head.c.controlRate, "bg-sage"],
              ["Test variant", head.c.variantRate, "bg-growth"],
            ].map(([label, rate, bar], i) => (
              <div key={label as string}>
                <div className="flex items-baseline justify-between">
                  <span className="text-[15px] text-ink-soft">{label as string}</span>
                  <span className="text-[26px] font-semibold tabular-nums text-forest">{(rate as number).toFixed(1)}%</span>
                </div>
                <div className="mt-1 h-4 rounded-full bg-sage-soft">
                  <div
                    className={clsx("h-4 rounded-full transition-[width] duration-1000 ease-out motion-reduce:transition-none", bar as string)}
                    style={{ width: p.step >= i ? `${((rate as number) / max) * 100}%` : "0%" }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className={clsx("mt-6 text-[16px] transition-opacity duration-500", p.step >= 2 ? "opacity-100" : "opacity-0")}>
            Observed relative improvement: <span className="font-semibold text-growth-ink">{head.c.relativeChangePct?.toFixed(1)}%</span>{" "}
            <span className="text-ink-muted">
              (+{head.c.differencePp.toFixed(1)} percentage points; 95% range {head.c.ciLowPp.toFixed(2)} to {head.c.ciHighPp.toFixed(2)} points)
            </span>
          </p>
          <p className="mt-3 text-[13px] text-ink-muted">
            <Tag>Simulated</Tag> <span className="ml-1">{SIMULATED_RESULTS_LABEL}</span>
          </p>
          <StoryControls label="Experiment result" className="mt-4" {...p} />
        </div>
        <div className="space-y-4">
          <p className="text-[15px] text-ink-soft">Not every test wins. First Five only calls a result once there are enough visitors and the difference is unlikely to be chance. Every outcome is recorded with what you learned.</p>
          {others.map(({ e, c }) => (
            <div key={e.key} className="rounded-xl border border-sage bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-semibold text-forest">{e.name}</span>
                <span className={clsx("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", tone[c.outcome])}>{c.outcome === "negative" ? "Negative" : "Inconclusive"}</span>
              </div>
              <p className="mt-1 text-[13px] tabular-nums text-ink-muted">
                {c.controlRate.toFixed(2)}% → {c.variantRate.toFixed(2)}%
              </p>
              <p className="mt-2 text-[14px] text-ink-soft">{e.learning}</p>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

// ───────────────────────────── Continuous loop ─────────────────────────────

export function ContinuousLoop() {
  const stages = ["Understand customers", "Find problems", "Decide what to fix", "Test changes", "Learn", "Repeat"];
  const p = useStoryPlayer(stages.length, 900);
  const r = 120;
  return (
    <Section
      id="loop"
      tone="white"
      title="Your customers keep changing. Your store should keep getting better."
      intro="First Five keeps helping you understand customer journeys, find new problems and test better ways to turn visitors into customers."
    >
      <div ref={p.ref} className="flex flex-col items-center">
        <div className="relative h-[300px] w-[300px]">
          <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full" aria-hidden>
            <circle cx="150" cy="150" r={r} fill="none" stroke="#E4ECE7" strokeWidth="2" />
            <circle
              cx="150"
              cy="150"
              r={r}
              fill="none"
              stroke="#438369"
              strokeWidth="3"
              strokeDasharray={2 * Math.PI * r}
              strokeDashoffset={2 * Math.PI * r * (1 - (p.step + 1) / stages.length)}
              transform="rotate(-90 150 150)"
              className="transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none"
            />
          </svg>
          <ol>
            {stages.map((s, i) => {
              const a = (i / stages.length) * 2 * Math.PI - Math.PI / 2;
              return (
                <li
                  key={s}
                  className={clsx(
                    "absolute w-[104px] -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-1.5 text-center text-[12px] font-semibold transition-colors duration-500",
                    i <= p.step ? "border-growth bg-forest text-ivory" : "border-sage bg-surface text-forest",
                  )}
                  style={{ left: 150 + r * Math.cos(a), top: 150 + r * Math.sin(a) }}
                >
                  {s}
                </li>
              );
            })}
          </ol>
        </div>
        <StoryControls label="Improvement cycle" className="mt-8" {...p} />
      </div>
    </Section>
  );
}
