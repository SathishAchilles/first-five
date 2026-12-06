import { projectRevenue, type RevenueInput } from "@firstfive/shared";
import { ArrowRight } from "lucide-react";
import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { buttonClass } from "../../../components/ui";
import { formatInr, formatNumber } from "../../../lib/money";
import { Section } from "./kit";

const FIELDS: { key: keyof RevenueInput; label: string; suffix?: string; prefix?: string; step: string; hint: string }[] = [
  { key: "visitors", label: "Monthly website visitors", step: "100", hint: "People who visit your store in a month." },
  { key: "conversionPct", label: "Current conversion rate", suffix: "%", step: "0.1", hint: "Out of every 100 visitors, how many buy." },
  { key: "aov", label: "Average order value", prefix: "₹", step: "50", hint: "What an order is worth on average." },
  { key: "relativeImprovementPct", label: "Assumed improvement", suffix: "%", step: "1", hint: "Relative: 10% turns a 2% rate into 2.2%." },
];

export function RevenueCalculator() {
  const [values, setValues] = useState<Record<keyof RevenueInput, string>>({ visitors: "50000", conversionPct: "2", aov: "1200", relativeImprovementPct: "10" });
  const uid = useId();
  const parsed = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim() === "" ? Number.NaN : Number(v)])) as unknown as RevenueInput;
  const result = projectRevenue(parsed);
  const v = result.ok ? result.value : null;
  const maxRev = v ? Math.max(v.projectedRevenue, 1) : 1;
  return (
    <Section
      id="calculator"
      title="What could a few more customers mean for your business?"
      intro="You don't always need more website traffic to grow. Sometimes, you just need to turn more of your existing visitors into customers."
    >
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <form className="space-y-5 rounded-2xl border border-sage bg-surface p-6" onSubmit={(e) => e.preventDefault()} aria-label="Revenue calculator">
          {FIELDS.map((f) => {
            const id = `${uid}-${f.key}`;
            const err = !result.ok ? result.errors[f.key] : undefined;
            return (
              <div key={f.key}>
                <label htmlFor={id} className="block text-[14px] font-semibold text-forest">
                  {f.label}
                </label>
                <div className="mt-1.5 flex items-center rounded-lg border border-sage bg-ivory focus-within:ring-2 focus-within:ring-accent">
                  {f.prefix && <span className="pl-3 text-ink-muted">{f.prefix}</span>}
                  <input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={f.step}
                    value={values[f.key]}
                    onChange={(e) => setValues((s) => ({ ...s, [f.key]: e.target.value }))}
                    aria-describedby={`${id}-hint`}
                    aria-invalid={err ? true : undefined}
                    className="w-full bg-transparent px-3 py-2.5 text-[16px] tabular-nums text-forest focus:outline-none"
                  />
                  {f.suffix && <span className="pr-3 text-ink-muted">{f.suffix}</span>}
                </div>
                <p id={`${id}-hint`} className={err ? "mt-1 text-[13px] text-danger" : "mt-1 text-[13px] text-ink-muted"} role={err ? "alert" : undefined}>
                  {err ?? f.hint}
                </p>
              </div>
            );
          })}
        </form>
        <div className="rounded-2xl border border-sage bg-surface p-6" aria-live="polite">
          {v ? (
            <>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-[14px]">
                <div>
                  <dt className="text-ink-muted">Current monthly orders</dt>
                  <dd className="text-[22px] font-semibold tabular-nums text-forest">{formatNumber(Math.round(v.currentOrders))}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Current monthly revenue</dt>
                  <dd className="text-[22px] font-semibold tabular-nums text-forest">{formatInr(v.currentRevenue)}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Improved conversion rate</dt>
                  <dd className="text-[22px] font-semibold tabular-nums text-forest">
                    {Number(v.improvedConversionPct.toFixed(2))}%
                    <span className="ml-1 text-[13px] font-normal text-ink-muted">
                      ({v.changePp >= 0 ? "+" : ""}
                      {Number(v.changePp.toFixed(2))} percentage points)
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Additional monthly orders</dt>
                  <dd className="text-[22px] font-semibold tabular-nums text-growth-ink">+{formatNumber(Math.round(v.additionalOrders))}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Additional monthly revenue</dt>
                  <dd className="text-[22px] font-semibold tabular-nums text-growth-ink">+{formatInr(v.additionalRevenue)}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Projected monthly revenue</dt>
                  <dd className="text-[22px] font-semibold tabular-nums text-forest">{formatInr(v.projectedRevenue)}</dd>
                </div>
              </dl>
              <div className="mt-6 space-y-2" aria-hidden>
                {[
                  ["Current", v.currentRevenue, "bg-sage"],
                  ["Projected", v.projectedRevenue, "bg-growth"],
                ].map(([label, n, bar]) => (
                  <div key={label as string} className="flex items-center gap-3 text-[13px]">
                    <span className="w-20 text-ink-muted">{label as string}</span>
                    <div className="h-3 flex-1 rounded-full bg-sage-soft">
                      <div className={`h-3 rounded-full ${bar as string} transition-[width] duration-500`} style={{ width: `${((n as number) / maxRev) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-ink-muted">Fix the highlighted field to see the estimate.</p>
          )}
          <p className="mt-6 border-t border-sage-soft pt-4 text-[13px] text-ink-muted">
            This is an illustrative estimate based on your inputs, assuming the same traffic and average order value. Results are not guaranteed.
          </p>
        </div>
      </div>
    </Section>
  );
}

export function FinalCta() {
  return (
    <section className="bg-forest px-4 py-24 text-center sm:px-8 sm:py-32" aria-labelledby="final-title">
      <div className="mx-auto max-w-2xl">
        <h2 id="final-title" className="text-[34px] font-semibold leading-tight tracking-tight text-ivory sm:text-[46px]">
          Don't just track conversions. Optimise them.
        </h2>
        <p className="mt-5 text-[18px] text-sage">Understand your customers better. Make smarter changes. Turn more visits into purchases.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link to="/app" className={buttonClass("secondary", "lg", "border-ivory bg-ivory px-6 text-forest hover:bg-surface")}>
            Try First Five <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link to="/tour" className={buttonClass("ghost", "lg", "border border-sage px-6 text-ivory hover:bg-forest-soft hover:text-ivory")}>
            Take the guided tour
          </Link>
        </div>
        <p className="mt-4 text-[14px] text-sage">No account needed.</p>
      </div>
    </section>
  );
}
