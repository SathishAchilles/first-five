/**
 * The guided demo: one shopping visit seen from both sides.
 * Act 1, the visitor shops the VELORA store and every action they take is
 * recorded here, in this browser. Act 2, the same visit through the store
 * owner's eyes. Act 3, the proposed change, then back to the improved store.
 * The "what First Five learned" step uses fixed rules over the visitor's own
 * answer and actions plus the sample store's evidence; it is labelled as such.
 */
import { VELORA } from "@firstfive/shared";
import clsx from "clsx";
import { ArrowRight, Check, Eye, MessageCircle, RotateCcw, ShoppingBag, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../../components/layouts";
import { ProductPageMock, VeloraProduct } from "../../components/storefront";

type Act = "shop" | "owner" | "improve" | "reshop";
type Fix = "ingredients" | "delivery" | null;
type Section = "details" | "ingredients" | "reviews" | "delivery";

interface VisitEvent {
  id: number;
  at: number;
  text: string;
  repeat?: boolean;
}

const QUESTION = VELORA.contextualQuestion;
const QUICK_REPLIES = ["Is it fragrance-free?", "Full ingredient list", "Delivery cost"];
const p = VELORA.heroProduct;
const mainProblem = VELORA.problems.find((x) => x.key === "missing_info")!;
const deliveryProblem = VELORA.problems.find((x) => x.key === "delivery_cost")!;

/** Bounded, readable rules: which supported finding (if any) the visitor's answer points to. */
export function classifyAnswer(answer: string | null): Fix {
  if (!answer) return null;
  const a = answer.toLowerCase();
  if (/(fragrance|ingredient|scent|perfume|essential oil|allerg|irritat|sensitive|what'?s in it)/.test(a)) return "ingredients";
  if (/(deliver|shipping|postage|courier|how much to send)/.test(a)) return "delivery";
  return null;
}

const fmt = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export function GuidedDemoPage() {
  const [act, setAct] = useState<Act>("shop");
  const [events, setEvents] = useState<VisitEvent[]>([]);
  const [answer, setAnswer] = useState<string | null>(null);
  const [asked, setAsked] = useState<"no" | "showing" | "answered" | "skipped">("no");
  const [outcome, setOutcome] = useState<"added" | "left" | null>(null);
  const started = useRef(Date.now());
  const opened = useRef<Record<Section, number>>({ details: 0, ingredients: 0, reviews: 0, delivery: 0 });
  const nextId = useRef(1);
  const [run, setRun] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    document.title = "See it in action | First Five";
  }, []);

  const record = (text: string, repeat = false) => setEvents((e) => [...e, { id: nextId.current++, at: Date.now() - started.current, text, repeat }]);
  useEffect(() => {
    record("Viewed the Daily Barrier Moisturiser page");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ask = () => setAsked((s) => (s === "no" ? "showing" : s));

  // Ask once, while the shopper is still on the page: after a repeat look at the
  // ingredients, or after 30 seconds of looking around without buying.
  useEffect(() => {
    if (act !== "shop" || outcome || asked !== "no") return;
    const t = window.setTimeout(ask, 30_000);
    return () => clearTimeout(t);
  }, [act, outcome, asked]);

  const onOpen = (s: Section) => {
    const n = ++opened.current[s];
    const label = { details: "product details", ingredients: "the ingredients", reviews: "the reviews", delivery: "delivery information" }[s];
    record(n === 1 ? `Opened ${label}` : `Opened ${label} again`, n > 1);
    if (s === "ingredients" && n >= 2) ask();
    if (s === "reviews" && opened.current.ingredients >= 1) timers.current.push(window.setTimeout(ask, 1500));
  };

  const toOwner = () => {
    setAct("owner");
    window.scrollTo({ top: 0 });
  };
  const endVisit = (result: "added" | "left") => {
    if (outcome) return;
    record(result === "added" ? "Added it to the cart" : "Chose not to buy");
    setOutcome(result);
    if (asked === "answered" || asked === "skipped") toOwner();
    else setAsked("showing");
  };
  const onAnswer = (text: string | null) => {
    if (text) {
      record(`Answered the question`);
      setAnswer(text);
      setAsked("answered");
    } else {
      record("Skipped the question");
      setAsked("skipped");
    }
    // The question at the end of the visit leads straight to the owner's view.
    if (outcome) toOwner();
  };

  const restart = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setRun((r) => r + 1);
    setAct("shop");
    setEvents([]);
    setAnswer(null);
    setAsked("no");
    setOutcome(null);
    opened.current = { details: 0, ingredients: 0, reviews: 0, delivery: 0 };
    started.current = Date.now();
    setEvents([{ id: nextId.current++, at: 0, text: "Viewed the Daily Barrier Moisturiser page" }]);
    window.scrollTo({ top: 0 });
  };

  const fix = classifyAnswer(answer);
  const ingredientChecks = opened.current.ingredients;
  const canContinue = outcome !== null || asked === "answered" || asked === "skipped";

  return (
    <div className="min-h-screen bg-ivory">
      <header className="sticky top-0 z-30 border-b border-sage/60 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1180px] items-center gap-4 px-4 sm:px-8">
          <Logo size="sm" />
          <ol className="hidden flex-1 items-center justify-center gap-2 text-[13px] sm:flex" aria-label="Demo progress">
            {(
              [
                ["shop", "1. You shop"],
                ["owner", "2. The owner's view"],
                ["improve", "3. The improvement"],
              ] as const
            ).map(([k, label]) => {
              const current = act === k || (k === "improve" && act === "reshop");
              return (
                <li key={k} aria-current={current ? "step" : undefined} className={clsx("rounded-full px-3 py-1", current ? "bg-obsidian text-ivory" : "text-ink-muted")}>
                  {label}
                </li>
              );
            })}
          </ol>
          <span className="text-[13px] text-ink-muted sm:hidden">Step {act === "shop" ? 1 : act === "owner" ? 2 : 3} of 3</span>
          <div className="ml-auto flex items-center gap-1 sm:ml-0">
            <button type="button" onClick={restart} className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-ink-soft hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label="Restart the walkthrough">
              <RotateCcw className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Restart</span>
            </button>
            <Link to="/app" className="rounded-md px-2.5 py-2 text-[13px] font-semibold text-forest hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              Explore the product
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1180px] px-4 pb-16 pt-6 sm:px-8 sm:pt-8">
        {act === "shop" && (
          <>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold text-coral-ink">Your task</p>
                <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-obsidian sm:text-[34px]">Find a fragrance-free moisturiser for sensitive skin.</h1>
                <p className="mt-1 text-[16px] text-ink-soft">Explore this online store as you normally would.</p>
              </div>
            </div>
            <Store
              key={run}
              mode="original"
              onOpen={onOpen}
              onAddToCart={() => endVisit("added")}
              onLeave={() => endVisit("left")}
              outcome={outcome}
              question={asked === "answered" ? <Thanks text="Thanks. That helps the store." /> : null}
            />
            {asked === "showing" && <QuestionModal onAnswer={onAnswer} />}
            <div className={clsx("mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 transition-colors", canContinue ? "border-forest bg-surface" : "border-line bg-surface/60")}>
              <p className="text-[14px] text-ink-soft">
                {canContinue ? "Done shopping? See what the store owner learns from your visit." : "Look around, open what you need, then buy it or leave. First Five is quietly following this visit."}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (asked === "showing") onAnswer(null);
                  if (!outcome) {
                    record("Finished browsing without buying");
                    setOutcome("left");
                  }
                  toOwner();
                }}
                className={clsx(
                  "inline-flex h-11 items-center gap-2 rounded-lg px-5 text-[14px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  canContinue ? "bg-obsidian text-ivory hover:bg-forest" : "border border-line text-ink-soft hover:border-forest",
                )}
              >
                See your visit as the store owner <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </>
        )}

        {act === "owner" && (
          <OwnerView
            events={events}
            answer={answer}
            asked={asked}
            outcome={outcome}
            fix={fix}
            ingredientChecks={ingredientChecks}
            onReview={() => {
              setAct("improve");
              window.scrollTo({ top: 0 });
            }}
            onRestart={restart}
          />
        )}

        {(act === "improve" || act === "reshop") && fix && (
          <Improvement
            fix={fix}
            reshop={act === "reshop"}
            onReshop={() => {
              setAct("reshop");
              window.scrollTo({ top: 0 });
            }}
            onRestart={restart}
          />
        )}
      </main>
    </div>
  );
}

// ───────────────────────────── The store ─────────────────────────────

function Store({
  mode,
  onOpen,
  onAddToCart,
  onLeave,
  outcome,
  question,
}: {
  mode: "original" | Exclude<Fix, null>;
  onOpen?: (s: Section) => void;
  onAddToCart?: () => void;
  onLeave?: () => void;
  outcome: "added" | "left" | null;
  question?: ReactNode;
}) {
  const [open, setOpen] = useState<Section | null>(null);
  const toggle = (s: Section) => {
    const next = open === s ? null : s;
    setOpen(next);
    if (next) onOpen?.(s);
  };
  const section = (s: Section, title: string, body: ReactNode) => (
    <div className="border-t border-line">
      <button
        type="button"
        aria-expanded={open === s}
        onClick={() => toggle(s)}
        className="flex w-full items-center justify-between py-3 text-left text-[15px] font-medium text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        {title}
        <span aria-hidden className="text-ink-muted">
          {open === s ? "−" : "+"}
        </span>
      </button>
      {open === s && <div className="pb-3 text-[14px] leading-relaxed text-ink-soft">{body}</div>}
    </div>
  );
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <span className="text-[16px] font-semibold tracking-[0.28em] text-obsidian">VELORA</span>
        <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted">
          <ShoppingBag className="h-4 w-4" aria-hidden /> Cart ({outcome === "added" ? 1 : 0})
        </span>
      </div>
      <div className="grid gap-6 p-5 sm:grid-cols-[0.8fr_1.2fr] sm:p-7">
        <div className="flex items-start justify-center rounded-xl bg-[#E9E6DA] px-6 py-8">
          <VeloraProduct className="h-auto w-[60%] max-w-[180px]" />
        </div>
        <div className="min-w-0">
          {mode === "ingredients" && <p className="mb-2 text-[14px] font-semibold text-forest">See every ingredient before you buy</p>}
          <h2 className="text-[26px] font-semibold leading-tight text-obsidian">{p.name}</h2>
          <p className="mt-1 text-[14px] text-ink-muted">
            ★ {p.rating} · {p.reviewCount} reviews
          </p>
          <p className="mt-3 text-[20px] font-semibold text-obsidian">
            ${p.price} · {p.size}
          </p>
          {mode === "delivery" && (
            <p className="ff-in mt-2 rounded-md bg-growth/30 px-3 py-2 text-[14px] text-forest outline outline-2 outline-offset-2 outline-growth">
              Delivery ${VELORA.delivery.charge}. Free on orders over ${VELORA.delivery.freeAbove}.
            </p>
          )}
          <p className="mt-3 text-[15px] text-ink-soft">{p.description}</p>
          {mode === "ingredients" && (
            <div className="ff-in mt-3 rounded-lg bg-growth/25 p-3 outline outline-2 outline-offset-2 outline-growth">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-forest">Full ingredient list</span>
                <span className="rounded-full bg-surface px-2.5 py-0.5 text-[13px] font-semibold text-forest">Fragrance-free</span>
              </div>
              <p className="mt-1.5 text-[13px] leading-snug text-ink-soft">{p.fullIngredients.replace(" Fragrance-free.", "")}</p>
            </div>
          )}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onAddToCart}
              disabled={outcome !== null}
              className="h-11 flex-1 rounded-lg bg-obsidian px-5 text-[15px] font-semibold text-ivory hover:bg-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {outcome === "added" ? "Added to cart" : "Add to cart"}
            </button>
            {onLeave && (
              <button
                type="button"
                onClick={onLeave}
                disabled={outcome !== null}
                className="h-11 rounded-lg border border-line px-4 text-[14px] font-medium text-ink-soft hover:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
              >
                Continue without buying
              </button>
            )}
          </div>
          {question && <div className="mt-4">{question}</div>}
          <div className="mt-5">
            {section("details", "Product details", <p>{p.benefits.join(". ")}. Suits {p.skinTypes.join(", ").toLowerCase()} skin.</p>)}
            {mode !== "ingredients" &&
              section("ingredients", "Ingredients", <p>Key ingredients: {p.ingredients.join(", ")}, and more.</p>)}
            {section(
              "reviews",
              "Reviews",
              <ul className="space-y-2">
                {p.reviews.map((r) => (
                  <li key={r.author}>
                    “{r.text}” <span className="text-ink-muted">{r.author}</span>
                  </li>
                ))}
              </ul>,
            )}
            {mode !== "delivery" && section("delivery", "Delivery", <p>Delivery is calculated at checkout.</p>)}
          </div>
        </div>
      </div>
    </div>
  );
}

function QuestionModal({ onAnswer }: { onAnswer: (text: string | null) => void }) {
  const [text, setText] = useState("");
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onAnswer(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) onAnswer(text.trim().slice(0, 280));
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/40 p-4" role="presentation">
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-question"
        className="ff-in max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-forest bg-ivory p-5 shadow-card sm:p-6"
      >
        <p className="text-[12px] font-semibold text-ink-muted">A quick question from VELORA</p>
        <h2 id="demo-question" className="mt-1 text-[18px] font-semibold leading-snug text-obsidian">
          {QUESTION}
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_REPLIES.map((q, i) => (
            <button
              key={q}
              ref={i === 0 ? first : undefined}
              type="button"
              onClick={() => onAnswer(q)}
              className="rounded-full border border-forest px-3 py-1.5 text-[13px] font-medium text-forest hover:bg-forest hover:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {q}
            </button>
          ))}
        </div>
        <label htmlFor="demo-answer" className="sr-only">
          Your answer
        </label>
        <input
          id="demo-answer"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={280}
          placeholder="Or type your own answer"
          className="mt-3 h-11 w-full rounded-lg border border-line bg-surface px-3 text-[14px] text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => onAnswer(null)} className="h-11 rounded-lg border border-line px-4 text-[14px] font-medium text-ink-soft hover:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Skip
          </button>
          <button type="submit" disabled={!text.trim()} className="h-11 rounded-lg bg-obsidian px-5 text-[14px] font-semibold text-ivory hover:bg-forest disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Submit feedback
          </button>
        </div>
        <p className="mt-3 text-[12px] text-ink-muted">Optional. Tap an answer, type your own, or skip.</p>
      </form>
    </div>
  );
}

function Thanks({ text }: { text: string }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-lg bg-growth/25 px-3 py-2 text-[14px] text-forest">
      <Check className="h-4 w-4" aria-hidden /> {text}
    </p>
  );
}

// ───────────────────────────── Act 2: the owner's view ─────────────────────────────

function OwnerView({
  events,
  answer,
  asked,
  outcome,
  fix,
  ingredientChecks,
  onReview,
  onRestart,
}: {
  events: VisitEvent[];
  answer: string | null;
  asked: string;
  outcome: "added" | "left" | null;
  fix: Fix;
  ingredientChecks: number;
  onReview: () => void;
  onRestart: () => void;
}) {
  const evidence = fix === "ingredients" ? mainProblem : fix === "delivery" ? deliveryProblem : null;
  const learned =
    fix === "ingredients"
      ? { issue: "Shoppers may not be able to find full ingredient information, including whether it's fragrance-free.", action: "Make the verified ingredient list easier to find before the shopper decides." }
      : fix === "delivery"
        ? { issue: "Shoppers may not see the delivery cost until checkout.", action: "Show the delivery cost and free-delivery threshold before checkout." }
        : null;
  return (
    <div>
      <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.02em] text-obsidian [text-wrap:balance] sm:text-[40px]">Now, see your visit through the store owner's eyes.</h1>
      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border border-line bg-surface p-5" aria-labelledby="did">
          <h2 id="did" className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            <Eye className="h-4 w-4" aria-hidden /> What you did
          </h2>
          <ol className="mt-3 space-y-2">
            {events.map((e) => (
              <li key={e.id} className={clsx("flex gap-3 text-[14px]", e.repeat ? "text-coral-ink" : "text-obsidian")}>
                <span className="w-11 shrink-0 tabular-nums text-ink-muted">{fmt(e.at)}</span>
                <span>
                  {e.text}
                  {e.repeat && <span className="ml-1.5 text-[12px] font-semibold">repeat look</span>}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[12px] text-ink-muted">Recorded from your clicks in this demo, in this browser.</p>
        </section>

        <section className="rounded-2xl border border-coral bg-coral-soft p-5" aria-labelledby="said">
          <h2 id="said" className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-coral-ink">
            <MessageCircle className="h-4 w-4" aria-hidden /> What you said
          </h2>
          {answer ? (
            <>
              <p className="mt-3 text-[13px] text-ink-soft">{QUESTION}</p>
              <p className="mt-2 text-[20px] font-medium leading-snug text-obsidian">“{answer}”</p>
            </>
          ) : (
            <p className="mt-3 text-[16px] text-obsidian">{asked === "skipped" ? "You skipped the question." : "You weren't asked anything during this visit."}</p>
          )}
          <p className="mt-4 text-[14px] text-ink-soft">{outcome === "added" ? "You added it to the cart." : "You left without buying."}</p>
        </section>

        <section className="rounded-2xl bg-obsidian p-5 text-ivory" aria-labelledby="learned">
          <h2 id="learned" className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-growth">
            <Sparkles className="h-4 w-4" aria-hidden /> What First Five learned
          </h2>
          {learned && evidence ? (
            <>
              <p className="mt-3 text-[17px] leading-snug">{learned.issue}</p>
              <p className="mt-3 text-[14px] text-sage">
                Your answer{ingredientChecks > 1 && fix === "ingredients" ? " and your repeat look at the ingredients" : ""} match a pattern this store has already seen: {evidence.affectedSessions} of {evidence.outOf}{" "}
                {fix === "ingredients" ? "sensitive-skin shoppers" : "creator-video shoppers"} (sample data).
              </p>
              <p className="mt-3 text-[14px] text-sage">One shopper is a useful signal, not proof. The pattern across shoppers is what makes it worth testing.</p>
              <p className="mt-4 rounded-lg bg-ivory/10 px-3 py-2 text-[14px]">
                <span className="font-semibold text-growth">Recommended:</span> {learned.action}
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-[17px] leading-snug">Not enough evidence from this visit to name a problem.</p>
              <p className="mt-3 text-[14px] text-sage">
                {outcome === "added" && !answer
                  ? "You added it to the cart and didn't say anything was missing, so there is nothing to fix from this visit."
                  : "First Five won't guess a reason. It would keep asking shoppers before changing the store."}
              </p>
              <p className="mt-4 rounded-lg bg-ivory/10 px-3 py-2 text-[14px]">
                <span className="font-semibold text-growth">Recommended:</span> Keep investigating.
              </p>
            </>
          )}
          <p className="mt-4 text-[12px] text-slate">In this demo, your answer is matched to the store's evidence with fixed rules. In the product, First Five's AI explains each opportunity from its stored evidence.</p>
        </section>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {fix ? (
          <button type="button" onClick={onReview} className="inline-flex h-12 items-center gap-2 rounded-lg bg-obsidian px-6 text-[15px] font-semibold text-ivory hover:bg-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2">
            Review recommended improvement <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        ) : (
          <>
            <Link to="/app" className="inline-flex h-12 items-center gap-2 rounded-lg bg-obsidian px-6 text-[15px] font-semibold text-ivory hover:bg-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              Explore the product <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <button type="button" onClick={onRestart} className="h-12 rounded-lg border border-line px-5 text-[15px] font-medium text-obsidian hover:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              Try again and answer the question
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ───────────────────────────── Act 3: the improvement ─────────────────────────────

function Improvement({ fix, reshop, onReshop, onRestart }: { fix: Exclude<Fix, null>; reshop: boolean; onReshop: () => void; onRestart: () => void }) {
  const [view, setView] = useState<"original" | "improved">("improved");
  const [bought, setBought] = useState(false);
  const change =
    fix === "ingredients" ? "The full ingredient list and the fragrance-free note move up, next to Add to cart." : "The delivery cost and free-delivery threshold appear under the price, before checkout.";
  if (reshop) {
    return (
      <div>
        <p className="text-[13px] font-semibold text-forest">Back in the store, with the change</p>
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-obsidian sm:text-[34px]">
          {fix === "ingredients" ? "Can you see whether it's fragrance-free now?" : "Can you see the delivery cost now?"}
        </h1>
        <div className="mt-5">
          <Store mode={fix} outcome={bought ? "added" : null} onAddToCart={() => setBought(true)} />
        </div>
        <div className="mt-8 rounded-2xl bg-obsidian p-6 text-ivory sm:p-8">
          <h2 className="text-[26px] font-semibold leading-tight sm:text-[32px]">Your feedback informed a better shopping experience.</h2>
          <p className="mt-2 text-[16px] text-sage">The next step is to test whether the change helps more shoppers.</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/app" className="inline-flex h-12 items-center gap-2 rounded-lg bg-growth px-6 text-[15px] font-semibold text-obsidian hover:bg-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-growth">
              Explore the product <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <button type="button" onClick={onRestart} className="h-12 rounded-lg border border-slate px-5 text-[15px] font-medium text-ivory hover:bg-ivory/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-growth">
              Restart walkthrough
            </button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-obsidian sm:text-[36px]">The recommended improvement</h1>
      <p className="mt-2 max-w-2xl text-[16px] text-ink-soft">{change}</p>
      <div className="mt-5 inline-flex rounded-lg border border-line bg-surface p-1" role="group" aria-label="Compare the pages">
        {(["original", "improved"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={clsx("rounded-md px-4 py-2 text-[14px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent", view === v ? "bg-obsidian text-ivory" : "text-ink-soft hover:text-obsidian")}
          >
            {v === "original" ? "Original page" : "Improved page"}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <ProductPageMock variant={view === "original" ? "original" : fix} highlight={view === "improved"} size="lg" />
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-surface p-5">
            <h2 className="text-[16px] font-semibold text-obsidian">What changes</h2>
            <p className="mt-1.5 text-[15px] text-ink-soft">{change}</p>
            <p className="mt-3 text-[13px] text-ink-muted">A preview of the proposed change, prepared for this demo. The product, the photo and the layout stay the same.</p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-5">
            <h2 className="text-[16px] font-semibold text-obsidian">Before any shopper sees it</h2>
            <p className="mt-1.5 text-[15px] text-ink-soft">The store owner approves it, then tests it against the original page. First Five doesn't change the store on its own.</p>
          </div>
          <button type="button" onClick={onReshop} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-obsidian px-6 text-[15px] font-semibold text-ivory hover:bg-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2">
            Shop the improved page <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
