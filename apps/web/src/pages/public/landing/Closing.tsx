import { projectRevenuePoints, STORE_METRICS } from "@firstfive/shared";
import clsx from "clsx";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { DECK_URL, DEMO_VIDEO_WATCH_URL, Section, useCountUp } from "./kit";

// ───────────────────────────── 10. Calculator ─────────────────────────────

const usd = (n: number, cents = false) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });
const whole = (n: number) => Math.round(n).toLocaleString("en-US");
const rate = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 });

function Count({ value, format }: { value: number; format: (n: number) => string }) {
  const shown = useCountUp(value);
  return <>{format(shown)}</>;
}

function Field({ id, label, hint, value, onChange, error, step }: { id: string; label: string; hint?: string; value: string; onChange: (v: string) => void; error?: string; step?: string }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-medium text-obsidian">
        {label}
      </label>
      {hint && <p className="text-[12px] text-ink-muted">{hint}</p>}
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step={step ?? "any"}
        min="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : undefined}
        className={clsx(
          "mt-1.5 h-11 w-full rounded-lg border bg-surface px-3 text-[16px] tabular-nums text-obsidian focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          error ? "border-coral" : "border-sage",
        )}
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1 text-[13px] text-coral-ink">
          {error}
        </p>
      )}
    </div>
  );
}

export function Calculator() {
  const [f, setF] = useState({
    visitors: String(STORE_METRICS.visitors),
    rate: String(STORE_METRICS.conversionPct),
    points: "0.6",
    aov: String(STORE_METRICS.aov),
    margin: "40",
  });
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  const n = (v: string) => (v.trim() === "" ? Number.NaN : Number(v));
  const res = projectRevenuePoints({
    visitors: n(f.visitors),
    ratePct: n(f.rate),
    pointsPp: n(f.points),
    aov: n(f.aov),
    marginPct: f.margin.trim() === "" ? null : n(f.margin),
  });
  const errors = res.ok ? {} : res.errors;
  const v = res.ok ? res.value : null;

  return (
    <Section id="calculator" tone="white" title="What could a small improvement mean for your store?" intro="Enter your own numbers. The example starts with the sample VELORA store.">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-14">
        <form className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()} aria-label="Your store">
          <Field id="calc-visitors" label="Monthly visitors" value={f.visitors} onChange={set("visitors")} error={errors.visitors} step="1" />
          <Field id="calc-rate" label="Current purchase rate (%)" value={f.rate} onChange={set("rate")} error={errors.ratePct} />
          <Field id="calc-points" label="Improvement (percentage points)" hint="0.6 means 2.4% becomes 3.0%" value={f.points} onChange={set("points")} error={errors.pointsPp} />
          <Field id="calc-aov" label="Average order value ($)" value={f.aov} onChange={set("aov")} error={errors.aov} />
          <div className="sm:col-span-2">
            <Field id="calc-margin" label="Contribution margin (%), optional" hint="What you keep from each sale after product, delivery and payment costs" value={f.margin} onChange={set("margin")} error={errors.marginPct} />
          </div>
        </form>

        <div aria-live="polite" className="rounded-2xl bg-ivory p-6 sm:p-8">
          {v ? (
            <>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-6">
                <div>
                  <dt className="text-[13px] text-ink-muted">Current monthly orders</dt>
                  <dd className="mt-1 text-[28px] font-semibold tabular-nums text-obsidian">
                    <Count value={v.currentOrders} format={whole} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-muted">Potential monthly orders</dt>
                  <dd className="mt-1 text-[28px] font-semibold tabular-nums text-obsidian">
                    <Count value={v.potentialOrders} format={whole} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-muted">Additional orders</dt>
                  <dd className="mt-1 text-[28px] font-semibold tabular-nums text-forest">
                    +<Count value={v.additionalOrders} format={whole} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-muted">Potential additional revenue</dt>
                  <dd className="mt-1 text-[28px] font-semibold tabular-nums text-forest">
                    +<Count value={v.additionalRevenue} format={(x) => usd(x)} />
                  </dd>
                </div>
                {v.additionalContribution !== null && (
                  <div className="col-span-2 border-t border-sage pt-5">
                    <dt className="text-[13px] text-ink-muted">Potential additional contribution</dt>
                    <dd className="mt-1 text-[28px] font-semibold tabular-nums text-forest">
                      +<Count value={v.additionalContribution} format={(x) => usd(x)} />
                    </dd>
                  </div>
                )}
              </dl>
              <p className="mt-6 border-t border-sage pt-5 text-[14px] leading-relaxed text-ink-soft">
                From {rate(n(f.rate))}% to {rate(v.newRatePct)}% is +{num(n(f.points))} percentage points
                {v.relativePct !== null && <>, the same as a {num(v.relativePct)}% relative improvement</>}.
              </p>
            </>
          ) : (
            <p className="text-[15px] text-ink-soft">Check the highlighted numbers to see an estimate.</p>
          )}
          <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
            An illustration, not a forecast. It assumes the same visitors and order value each month and that the improvement holds. It doesn't mean this will happen.
          </p>
        </div>
      </div>
    </Section>
  );
}

// ───────────────────────────── 11. Capabilities ─────────────────────────────

const CAPABILITIES = [
  { to: "/app/acquisition", name: "Acquisition", body: "Visitors, orders and spend by channel, so you know where shoppers came from." },
  { to: "/app/journeys", name: "Shopper journeys", body: "Each visit step by step: pages, clicks and where the shopper stopped." },
  { to: "/app/feedback", name: "Customer feedback", body: "The optional question shoppers answer on the page, next to what they did." },
  { to: "/app/opportunities", name: "Opportunities", body: "Problems ranked by evidence, each with the kind of fix it needs." },
  { to: "/app/experiments", name: "Website changes and experiments", body: "Proposed page changes you approve before they go live, tested against the original with an honest read of the results." },
];

export function Capabilities() {
  return (
    <Section id="capabilities" title="Everything you need to keep improving your store.">
      <ul className="grid border-t border-obsidian sm:grid-cols-2">
        {CAPABILITIES.map((c, i) => (
          <li key={c.name} className={clsx("border-b border-sage", i % 2 === 0 && "sm:border-r sm:pr-8", i % 2 === 1 && "sm:pl-8")}>
            <Link to={c.to} className="group flex items-start justify-between gap-6 py-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <span>
                <span className="block text-[20px] font-semibold text-obsidian group-hover:text-forest">{c.name}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-ink-soft">{c.body}</span>
              </span>
              <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-slate-ink transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-forest" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// ───────────────────────────── 12. Explore ─────────────────────────────

const WALK = ["Meet VELORA", "Where shoppers come from", "What shoppers do", "What shoppers tell us", "Find the problem", "Improve the shopping experience", "Test and review", "Explore First Five"];

export function Explore() {
  const linkCls = "inline-flex items-center gap-1.5 text-[15px] font-medium text-forest underline decoration-sage underline-offset-4 hover:decoration-forest";
  return (
    <Section
      id="explore"
      tone="white"
      title="Explore First Five for yourself."
      intro="Follow a shopper's journey, see how First Five finds a problem, create a website improvement and explore the results."
    >
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/judge"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-obsidian px-6 text-[15px] font-semibold text-ivory hover:bg-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Start guided walkthrough <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              to="/app"
              className="inline-flex h-12 items-center justify-center rounded-lg border border-sage bg-surface px-6 text-[15px] font-semibold text-obsidian hover:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Explore the product
            </Link>
          </div>
          <p className="mt-4 text-[14px] text-ink-muted">No account, email or store connection needed.</p>
          <div className="mt-8 flex flex-wrap gap-6 border-t border-line pt-6">
            <a href={DECK_URL} target="_blank" rel="noreferrer" className={linkCls}>
              Pitch deck <ArrowUpRight className="h-4 w-4" aria-hidden />
            </a>
            <a href={DEMO_VIDEO_WATCH_URL} target="_blank" rel="noreferrer" className={linkCls}>
              Product video <ArrowUpRight className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </div>
        <Link to="/judge" aria-label="Preview of the guided walkthrough" className="group block overflow-hidden rounded-2xl border border-line bg-ivory shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
            <span className="text-[15px] font-extrabold tracking-[-0.05em] text-obsidian">
              firstfive<span className="text-growth">.</span>
            </span>
            <span className="text-[12px] text-ink-muted">For judges · Step 6 of 8</span>
          </div>
          <div className="grid grid-cols-[150px_1fr] sm:grid-cols-[190px_1fr]">
            <ol className="space-y-0.5 border-r border-line p-3 text-[12px]">
              {WALK.map((w, i) => (
                <li key={w} className={clsx("flex gap-2 rounded-md px-2 py-1.5", i === 5 ? "bg-obsidian text-ivory" : i < 5 ? "text-ink-soft" : "text-slate-ink")}>
                  <span className="tabular-nums">{i + 1}</span>
                  <span className="truncate">{w}</span>
                </li>
              ))}
            </ol>
            <div className="p-4">
              <p className="text-[15px] font-semibold text-obsidian">Improve the shopping experience</p>
              <p className="mt-1 text-[12px] text-ink-soft">Create the page change and compare it with the original.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-md border border-line bg-surface p-2 text-[11px] leading-snug">
                  <span className="font-semibold text-obsidian">Original</span>
                  <span className="mt-1 block text-ink-muted">Ingredients in a closed section</span>
                </div>
                <div className="rounded-md border border-growth bg-surface p-2 text-[11px] leading-snug">
                  <span className="font-semibold text-forest">New page</span>
                  <span className="mt-1 block text-ink-muted">Full ingredient list beside Add to cart</span>
                </div>
              </div>
              <div className="mt-3 flex justify-end gap-2 text-[12px]">
                <span className="rounded-md border border-sage px-2.5 py-1 text-ink-soft">Previous</span>
                <span className="rounded-md bg-obsidian px-2.5 py-1 text-ivory group-hover:bg-forest">Continue</span>
              </div>
            </div>
          </div>
        </Link>
      </div>
    </Section>
  );
}

// ───────────────────────────── 13. Close ─────────────────────────────

export function FinalCta() {
  return (
    <section aria-labelledby="final-title" className="bg-obsidian px-4 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-[1180px]">
        <h2 id="final-title" className="text-[clamp(26px,6.8vw,72px)] font-semibold leading-[1.06] tracking-[-0.035em] text-ivory">
          <span className="block [text-wrap:balance]">Understand your shoppers.</span>{" "}
          <span className="block text-growth [text-wrap:balance]">Make shopping better.</span>
        </h2>
        <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-sage">Find what stops shoppers from buying. Make the right changes. Keep learning what works.</p>
        <Link
          to="/app"
          className="mt-10 inline-flex h-12 items-center gap-2 rounded-lg bg-ivory px-6 text-[15px] font-semibold text-obsidian hover:bg-growth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-growth focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian"
        >
          Explore First Five <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
