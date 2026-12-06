import {
  ACTION_LABELS,
  CONTEXTUAL_QUESTION,
  STORE_METRICS,
  STORY_SHOPPER_LABEL,
  VELORA,
  type AcquisitionResponse,
  type ExperimentDto,
  type OpportunityDto,
  type ProjectDetail,
  type ReportDetail,
  type SessionDetail,
  type TimelineEvent,
} from "@firstfive/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { ArrowRight, ExternalLink, FileText, FlaskConical, Play, RotateCcw } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ProductPageMock, VeloraProduct } from "../../../components/storefront";
import { Alert, Button, ErrorState, LinkButton, Spinner } from "../../../components/ui";
import { api, ApiError, errorMessage, post } from "../../../lib/api";
import { AI_WRITTEN_LABEL, modelName } from "../../../lib/format";
import { DesignForm, DesignSummary, ResultBars } from "../../app/Experiments";
import type { JudgeProgress } from "./progress";

export interface JudgeData {
  project: ProjectDetail;
  studyId: string | null;
  reportId: string | null;
  progress: JudgeProgress;
  update: (p: Partial<JudgeProgress>) => void;
  go: (step: number) => void;
}

export const DECK_URL = "https://drive.google.com/file/d/1PrPIBTeHqwNQbLhTFndqNRP9vZRalO7Y/view?usp=sharing";
export const VIDEO_URL = "https://youtu.be/oRaEJBMUy5I";
const VIDEO_EMBED = "https://www.youtube-nocookie.com/embed/oRaEJBMUy5I?autoplay=1&rel=0";

const num = (n: number) => n.toLocaleString("en-US");
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const pct = (n: number, digits = 1) => `${Number(n.toFixed(digits))}%`;

// ───────────────────────────── Data hooks ─────────────────────────────

function useReport(reportId: string | null) {
  return useQuery({ queryKey: ["judge", "report", reportId], queryFn: () => api<ReportDetail>(`/api/reports/${reportId}`), enabled: Boolean(reportId) });
}

function useOpportunities(projectId: string) {
  return useQuery({ queryKey: ["opportunities", projectId], queryFn: () => api<{ opportunities: OpportunityDto[] }>(`/api/projects/${projectId}/opportunities`) });
}

function useExperiments(projectId: string) {
  return useQuery({ queryKey: ["experiments", projectId], queryFn: () => api<{ experiments: ExperimentDto[] }>(`/api/projects/${projectId}/experiments`) });
}

/** The featured shopper: Shopper 001, from the sensitive-skin finding. */
function useStoryShopper(reportId: string | null) {
  const report = useReport(reportId);
  const finding = report.data?.findings.find((f) => f.title === VELORA.mainProblem.title) ?? report.data?.findings[0];
  const ref = finding?.supportingSessions.find((s) => s.label === STORY_SHOPPER_LABEL) ?? finding?.supportingSessions[0];
  const path = ref ? `/api/sessions/${ref.id}/details` : null;
  const session = useQuery({ queryKey: ["session", path], queryFn: () => api<SessionDetail>(path!), enabled: Boolean(path) });
  return { report, session, sessionId: ref?.id ?? null };
}

/** The ingredients opportunity (the walkthrough's main problem), matched by title. */
function ingredientsOpportunity(items: OpportunityDto[] | undefined) {
  if (!items?.length) return undefined;
  return items.find((o) => o.title === VELORA.opportunities[0]!.title) ?? items.find((o) => o.status !== "fixed") ?? items[0];
}

function useJudgeExperiment(experimentId: string | undefined) {
  return useQuery({
    queryKey: ["experiment", experimentId],
    queryFn: async () => {
      try {
        return await api<ExperimentDto>(`/api/experiments/${experimentId}`);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
    enabled: Boolean(experimentId),
  });
}

// ───────────────────────────── Small pieces ─────────────────────────────

function Loading({ q }: { q: { isLoading: boolean; error: unknown; refetch: () => unknown } }) {
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  return (
    <div className="py-10">
      <Spinner />
    </div>
  );
}

function Panel({ className, children, as: As = "div" }: { className?: string; children: ReactNode; as?: "div" | "section" | "aside" }) {
  return <As className={clsx("min-w-0 rounded-2xl border border-obsidian/10 bg-surface", className)}>{children}</As>;
}

function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted", className)}>{children}</div>;
}

/** Observed / reported / possible explanation: kept apart everywhere so evidence is never overstated. */
type Kind = "observed" | "reported" | "possible";
const KIND: Record<Kind, { label: string; className: string }> = {
  observed: { label: "Observed", className: "bg-obsidian/[0.06] text-obsidian" },
  reported: { label: "Shopper said", className: "bg-coral-soft text-coral-ink" },
  possible: { label: "Possible explanation", className: "bg-mint text-forest" },
};
function KindTag({ kind }: { kind: Kind }) {
  return <span className={clsx("inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold", KIND[kind].className)}>{KIND[kind].label}</span>;
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { key: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid w-full auto-cols-fr grid-flow-col gap-1 rounded-xl bg-obsidian/[0.06] p-1 sm:inline-grid sm:w-auto">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          role="radio"
          aria-checked={value === o.key}
          onClick={() => onChange(o.key)}
          className={clsx(
            "rounded-lg px-2 py-2 text-sm font-medium leading-tight transition-colors sm:px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            value === o.key ? "bg-surface text-obsidian shadow-card" : "text-ink-soft hover:text-obsidian",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Sample() {
  return <p className="text-sm text-ink-muted">VELORA is a sample store. All its data is fictional.</p>;
}

// ───────────────────────────── 1. Meet VELORA ─────────────────────────────

const OWNER_QUESTIONS = [
  { key: "where", q: "Who is arriving, and what did they expect?", a: "Ad and analytics reports show where visitors came from, not what each shopper hoped to find.", step: 2 },
  { key: "what", q: "What do shoppers do before they leave?", a: "Analytics shows page views. It doesn't show a shopper going back and forth between ingredients and reviews.", step: 3 },
  { key: "why", q: "Why do they leave without buying?", a: "Most shoppers never say. First Five asks one short question while they are still on the page.", step: 4 },
  { key: "fix", q: "What should change, and did it help?", a: "First Five turns the evidence into a recommended action, then tests the change against the original page.", step: 5 },
] as const;

export function VeloraStep({ data }: { data: JudgeData }) {
  const m = STORE_METRICS;
  const p = VELORA.heroProduct;
  const [open, setOpen] = useState<(typeof OWNER_QUESTIONS)[number]["key"]>("why");
  const current = OWNER_QUESTIONS.find((q) => q.key === open)!;
  return (
    <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
      <div className="min-w-0">
        <ProductPageMock size="lg" />
        <p className="mt-3 text-sm text-ink-muted">The VELORA product page shoppers see today.</p>
      </div>
      <div className="min-w-0 space-y-8">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-obsidian">{VELORA.name}</h2>
          <p className="mt-2 text-ink-soft">
            {VELORA.tagline} It sells one product online: the {p.name}, {usd(p.price)} for {p.size}.
          </p>
          <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-obsidian/10 py-5">
            <div>
              <dt className="text-sm text-ink-muted">Visitors</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-obsidian">{num(m.visitors)}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-muted">Orders</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-obsidian">{num(m.orders)}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-muted">Bought</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-obsidian">{pct(m.conversionPct)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-ink-muted">Last {m.periodDays} days. About 98 of every 100 visitors leave without buying.</p>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-obsidian">What the owner can't answer yet</h3>
          <div role="radiogroup" aria-label="Questions the owner has" className="mt-3 space-y-2">
            {OWNER_QUESTIONS.map((q) => (
              <button
                key={q.key}
                type="button"
                role="radio"
                aria-checked={open === q.key}
                onClick={() => setOpen(q.key)}
                className={clsx(
                  "block w-full rounded-xl border px-4 py-3 text-left text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  open === q.key ? "border-forest bg-surface font-semibold text-obsidian" : "border-obsidian/10 text-ink-soft hover:border-obsidian/25",
                )}
              >
                {q.q}
              </button>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-obsidian px-5 py-4 text-ivory" aria-live="polite">
            <p>{current.a}</p>
            <button
              type="button"
              onClick={() => data.go(current.step)}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-growth hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-growth"
            >
              See it in step {current.step}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
        <Sample />
      </div>
    </div>
  );
}

// ───────────────────────────── 2. Where shoppers come from ─────────────────────────────

function SourcePreview({ journey }: { journey: (typeof VELORA.journeys)[number] }) {
  if (journey.key === "google") {
    return (
      <div className="rounded-xl border border-obsidian/10 bg-surface p-4">
        <div className="flex items-center gap-2 rounded-full border border-obsidian/15 px-4 py-2 text-sm text-obsidian">
          <span className="text-ink-muted" aria-hidden>
            Search
          </span>
          <span className="min-w-0 truncate">moisturiser for sensitive skin</span>
        </div>
        <div className="mt-4 text-xs text-ink-muted">velora-skin.example</div>
        <div className="text-[15px] font-semibold text-forest">Daily Barrier Moisturiser | VELORA Skin</div>
        <div className="mt-1 text-sm text-ink-soft">A light daily cream that helps calm dry, tight skin.</div>
      </div>
    );
  }
  if (journey.key === "creator") {
    return (
      <div className="overflow-hidden rounded-xl border border-obsidian/10 bg-surface text-obsidian">
        <div className="relative flex aspect-[16/7] items-end overflow-hidden bg-obsidian p-4">
          <VeloraProduct className="absolute right-6 top-1/2 h-[120%] -translate-y-1/2 rotate-6 opacity-90" label={false} />
          <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/90 text-obsidian" aria-hidden>
            <Play className="ml-0.5 h-5 w-5" />
          </span>
          <span className="relative text-xs text-sage">My winter routine · 4:12</span>
          <span className="absolute bottom-0 left-0 h-1 w-1/3 bg-coral" aria-hidden />
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Creator video</div>
          <div className="mt-1 text-[15px] font-medium">{journey.adMessage}</div>
        </div>
      </div>
    );
  }
  const dark = journey.key === "instagram";
  return (
    <div className={clsx("overflow-hidden rounded-xl border", dark ? "border-obsidian bg-obsidian text-ivory" : "border-obsidian/10 bg-surface text-obsidian")}>
      <div className={clsx("flex aspect-[16/7] items-center justify-center", dark ? "bg-forest/60" : "bg-obsidian/[0.06]")}>
        <span className={clsx("text-sm font-semibold tracking-[0.28em]", dark ? "text-ivory" : "text-obsidian")}>{journey.key === "instagram" ? "VELORA" : "WINTER ROUTINE"}</span>
      </div>
      <div className="p-4">
        <div className={clsx("text-xs", dark ? "text-ivory/70" : "text-ink-muted")}>{journey.key === "instagram" ? "Sponsored" : "Creator video"}</div>
        <div className="mt-1 text-[15px] font-medium">{journey.adMessage}</div>
      </div>
    </div>
  );
}

export function SourcesStep({ data }: { data: JudgeData }) {
  const q = useQuery({ queryKey: ["acquisition", data.project.id], queryFn: () => api<AcquisitionResponse>(`/api/projects/${data.project.id}/acquisition`) });
  const [key, setKey] = useState<(typeof VELORA.journeys)[number]["key"]>("google");
  if (q.isLoading || q.error) return <Loading q={q} />;
  const d = q.data!;
  const journey = VELORA.journeys.find((j) => j.key === key)!;
  const row = d.channels.find((c) => c.channel === journey.channel);
  const behaviour = d.behaviour.find((b) => b.channel === journey.channel);
  const maxVisitors = Math.max(1, ...d.channels.map((c) => c.visitors));
  const imported = d.integrations.some((i) => i.key === "csv_import");

  return (
    <div className="space-y-8">
      <Segmented
        label="Shopper context"
        value={key}
        onChange={setKey}
        options={VELORA.journeys.map((j) => ({ key: j.key, label: j.source }))}
      />
      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
        <div className="min-w-0 space-y-5">
          <div>
            <Label>What brought them</Label>
            <div className="mt-2">
              <SourcePreview journey={journey} />
            </div>
          </div>
          <div>
            <Label>What they were looking for</Label>
            <p className="mt-1 text-lg font-medium text-obsidian">{journey.wanted}</p>
          </div>
          <p className="text-sm text-ink-muted">This is an example shopper. Where someone came from is a clue, not proof of why they came.</p>
        </div>

        <Panel className="p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-obsidian">{row?.label ?? journey.source}, last {d.period.days || STORE_METRICS.periodDays} days</h2>
            <span className="text-sm text-ink-muted">From the Acquisition screen</span>
          </div>
          {row ? (
            <dl className="mt-5 grid grid-cols-3 gap-4">
              <div>
                <dt className="text-sm text-ink-muted">Visitors</dt>
                <dd className="mt-1 text-3xl font-semibold tabular-nums text-obsidian">{num(row.visitors)}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-muted">Orders</dt>
                <dd className="mt-1 text-3xl font-semibold tabular-nums text-obsidian">{num(row.orders)}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-muted">Bought</dt>
                <dd className="mt-1 text-3xl font-semibold tabular-nums text-obsidian">{row.conversion.exact != null ? pct(row.conversion.exact, 2) : "No data"}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-ink-soft">No channel numbers for this source yet.</p>
          )}
          {behaviour && (
            <p className="mt-4 rounded-lg bg-ivory px-3 py-2 text-sm text-ink-soft">
              First Five followed {behaviour.sessions} shoppers from this source. {behaviour.completed} of them bought.
              {behaviour.topDropStep ? ` Most who left stopped on ${behaviour.topDropStep.path === "/checkout" ? "the checkout" : "the product page"}.` : ""}
            </p>
          )}

          <div className="mt-6 border-t border-obsidian/10 pt-5">
            <Label>Visitors by channel</Label>
            <ul className="mt-3 space-y-2.5" aria-label="Visitors by channel">
              {d.channels.map((c) => {
                const on = c.channel === journey.channel;
                return (
                  <li key={c.channel} className="grid grid-cols-[7.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm sm:grid-cols-[9rem_minmax(0,1fr)_4rem]">
                    <span className={clsx("truncate", on ? "font-semibold text-obsidian" : "text-ink-muted")}>{c.label}</span>
                    <span className="h-2 rounded-full bg-obsidian/[0.06]" aria-hidden>
                      <span
                        className={clsx("block h-2 rounded-full transition-[width,background-color] duration-500 motion-reduce:transition-none", on ? "bg-forest" : "bg-slate/50")}
                        style={{ width: `${(c.visitors / maxVisitors) * 100}%` }}
                      />
                    </span>
                    <span className={clsx("text-right tabular-nums", on ? "font-semibold text-obsidian" : "text-ink-muted")}>{num(c.visitors)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-5 text-sm text-ink-muted">
            {imported
              ? "Channel numbers are imported from the store's own analytics and ad reports. First Five doesn't need access to the ad accounts."
              : "Channel numbers come from the store's own reports."}{" "}
            Sample store, fictional data.
          </p>
        </Panel>
      </div>
    </div>
  );
}

// ───────────────────────────── 3. What shoppers do ─────────────────────────────

const PRODUCT_PATH = VELORA.study.startPath;

function describe(e: TimelineEvent): string {
  switch (e.name) {
    case "ff_page_viewed":
      return e.pagePath === PRODUCT_PATH ? "Opened the product page" : `Opened ${e.pagePath ?? "a page"}`;
    case "ff_element_clicked":
      return `Opened ${e.label ?? "a section"}`;
    case "ff_prompt_shown":
      return "First Five asked a question on the page";
    case "ff_prompt_answered":
      return "Answered the question";
    case "ff_prompt_dismissed":
      return "Closed the question";
    case "ff_goal_reached":
      return "Bought the moisturiser";
    default:
      return e.name.replace(/^ff_/, "").replace(/_/g, " ");
  }
}

function struggle(e: TimelineEvent): string | null {
  if (e.isRepeat) return `Went back to ${e.label ?? "the same section"}`;
  if (e.isBacktrack) return "Went back a page";
  if (e.name === "ff_prompt_shown" && e.prompt?.trigger === "back_and_forth") return "Going back and forth";
  return null;
}

function focusFor(e: TimelineEvent | undefined): "ingredients" | "reviews" | "add" | null {
  const l = e?.label?.toLowerCase() ?? "";
  if (l.includes("ingredient")) return "ingredients";
  if (l.includes("review")) return "reviews";
  if (l.includes("cart")) return "add";
  return null;
}

const clock = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export function ShopperBehaviourStep({ data }: { data: JudgeData }) {
  const { report, session } = useStoryShopper(data.reportId);
  const [selected, setSelected] = useState(1);
  if (!data.reportId) return <Alert tone="warning">This workspace has no shopper sessions yet.</Alert>;
  if (report.isLoading || report.error) return <Loading q={report} />;
  if (session.isLoading || session.error) return <Loading q={session} />;
  const s = session.data!;
  const events = s.timeline.filter((e) => e.name !== "ff_activity" && e.name !== "ff_prompt_suppressed");
  const idx = Math.min(selected, events.length - 1);
  const e = events[idx];
  const journey = VELORA.journeys.find((j) => j.key === "google")!;
  const struggles = events.filter((x) => struggle(x)).length;

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-4 border-b border-obsidian/10 pb-5 sm:grid-cols-4">
        <div>
          <dt className="text-sm text-ink-muted">Shopper</dt>
          <dd className="font-semibold text-obsidian">{s.participantLabel}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">Came from</dt>
          <dd className="font-semibold text-obsidian">{journey.source}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">On the site</dt>
          <dd className="font-semibold tabular-nums text-obsidian">{clock(s.durationMs ?? 0)}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">How it ended</dt>
          <dd className="font-semibold text-coral-ink">{s.status === "completed" ? "Bought" : "Left without buying"}</dd>
        </div>
      </dl>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
        <div className="min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-obsidian">Recorded events</h2>
            <span className="text-sm text-coral-ink">{struggles} signs of struggle</span>
          </div>
          <ol className="mt-3 space-y-1.5" aria-label="Session events">
            {events.map((x, i) => {
              const flag = struggle(x);
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    aria-pressed={i === idx}
                    onClick={() => setSelected(i)}
                    className={clsx(
                      "flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      i === idx ? "border-forest bg-surface" : "border-transparent hover:bg-obsidian/[0.04]",
                    )}
                  >
                    <span className="w-12 shrink-0 pt-px text-sm tabular-nums text-ink-muted">{clock(x.offsetMs)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium text-obsidian">{describe(x)}</span>
                      {flag && <span className="mt-0.5 block text-sm font-medium text-coral-ink">{flag}</span>}
                    </span>
                    <span className={clsx("mt-1.5 h-2 w-2 shrink-0 rounded-full", flag ? "bg-coral" : "bg-slate/40")} aria-hidden />
                  </button>
                </li>
              );
            })}
            {s.status !== "completed" && (
              <li className="flex items-start gap-3 px-3 py-2.5">
                <span className="w-12 shrink-0 text-sm tabular-nums text-ink-muted">{clock(s.durationMs ?? 0)}</span>
                <span className="text-[15px] font-medium text-coral-ink">Left without buying</span>
              </li>
            )}
          </ol>
        </div>

        <div className="min-w-0 space-y-4">
          <ProductPageMock size="lg" focus={focusFor(e)} />
          {e && (
            <Panel className="p-5" as="aside">
              <div className="flex flex-wrap items-center gap-2">
                <KindTag kind="observed" />
                <span className="text-sm text-ink-muted">Event {idx + 1} of {events.length}</span>
              </div>
              <p className="mt-2 font-semibold text-obsidian">{describe(e)}</p>
              <dl className="mt-3 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm" data-testid="event-inspector">
                <dt className="text-ink-muted">Event</dt>
                <dd className="break-all font-mono text-[13px] text-obsidian">{e.name}</dd>
                <dt className="text-ink-muted">Page</dt>
                <dd className="break-all font-mono text-[13px] text-obsidian">{e.pagePath ?? "None"}</dd>
                <dt className="text-ink-muted">Time</dt>
                <dd className="tabular-nums text-obsidian">{clock(e.offsetMs)} into the visit</dd>
                {e.label && (
                  <>
                    <dt className="text-ink-muted">Section</dt>
                    <dd className="text-obsidian">{e.label}</dd>
                  </>
                )}
                {e.prompt?.answer && (
                  <>
                    <dt className="text-ink-muted">Answer</dt>
                    <dd className="text-obsidian">
                      <q>{e.prompt.answer}</q>
                    </dd>
                  </>
                )}
                {e.name === "ff_prompt_shown" && (
                  <>
                    <dt className="text-ink-muted">Question</dt>
                    <dd className="text-obsidian">{CONTEXTUAL_QUESTION}</dd>
                  </>
                )}
              </dl>
              {struggle(e) && <p className="mt-3 rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral-ink">{struggle(e)}. This is where the shopper struggled.</p>}
              <div className="mt-4 flex gap-2">
                <Button variant="secondary" size="sm" disabled={idx === 0} onClick={() => setSelected(idx - 1)}>
                  Previous event
                </Button>
                <Button variant="secondary" size="sm" disabled={idx >= events.length - 1} onClick={() => setSelected(idx + 1)}>
                  Next event
                </Button>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────── 4. What shoppers tell us ─────────────────────────────

const PRESET_ANSWERS = ["I couldn't find whether it's fragrance-free.", "I wasn't sure about the delivery cost.", "Nothing, I'm just looking."] as const;

export function FeedbackStep({ data }: { data: JudgeData }) {
  const { session } = useStoryShopper(data.reportId);
  const [shown, setShown] = useState(false);
  const [choice, setChoice] = useState<string>(PRESET_ANSWERS[0]);
  const [own, setOwn] = useState("");
  const [sent, setSent] = useState<{ answer: string; at: string } | null>(null);
  const answer = choice === "own" ? own.trim() : choice;
  const real = session.data?.inTaskAnswers[0];

  const send = () => {
    if (!answer) return;
    setSent({ answer, at: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) });
  };
  const replay = () => {
    setSent(null);
    setShown(false);
  };

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
      <div className="min-w-0">
        <div className="relative">
          <ProductPageMock size="lg" focus={shown ? null : "ingredients"} />
          {shown && (
            <div
              role="dialog"
              aria-label="Question from First Five"
              className="mx-auto mt-3 w-full rounded-2xl border border-obsidian/10 bg-surface p-4 shadow-card motion-safe:animate-[ff-judge-in_300ms_ease-out] sm:absolute sm:bottom-4 sm:right-4 sm:mt-0 sm:w-[340px]"
            >
              {sent ? (
                <div role="status">
                  <p className="font-semibold text-obsidian">Thank you. That helps.</p>
                  <p className="mt-1 text-sm text-ink-soft">The shopper carries on shopping.</p>
                </div>
              ) : (
                <>
                  <p className="font-semibold text-obsidian">{CONTEXTUAL_QUESTION}</p>
                  <fieldset className="mt-3 space-y-1.5">
                    <legend className="sr-only">Your answer</legend>
                    {PRESET_ANSWERS.map((a) => (
                      <label key={a} className={clsx("flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm", choice === a ? "border-forest bg-mint/50" : "border-obsidian/10")}>
                        <input type="radio" name="judge-answer" className="mt-0.5 accent-[#28523E]" checked={choice === a} onChange={() => setChoice(a)} />
                        <span className="text-obsidian">{a}</span>
                      </label>
                    ))}
                    <label className={clsx("flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm", choice === "own" ? "border-forest bg-mint/50" : "border-obsidian/10")}>
                      <input type="radio" name="judge-answer" className="mt-0.5 accent-[#28523E]" checked={choice === "own"} onChange={() => setChoice("own")} />
                      <span className="text-obsidian">Something else</span>
                    </label>
                  </fieldset>
                  {choice === "own" && (
                    <textarea
                      aria-label="Your own answer"
                      value={own}
                      maxLength={200}
                      onChange={(ev) => setOwn(ev.target.value)}
                      rows={2}
                      placeholder="Type your answer"
                      className="mt-2 w-full rounded-lg border border-obsidian/15 bg-surface px-3 py-2 text-sm text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    />
                  )}
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <button type="button" onClick={() => setShown(false)} className="rounded-md px-2 py-1 text-sm text-ink-muted hover:text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                      Not now
                    </button>
                    <Button size="sm" onClick={send} disabled={!answer}>
                      Send answer
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
        <p className="mt-3 text-sm text-ink-muted">
          {shown ? "The question appears on the page while the shopper is still there. Answering is optional." : "The shopper has opened the ingredients twice. This is when First Five can ask."}
        </p>
      </div>

      <div className="min-w-0 space-y-5">
        {!shown && !sent && (
          <Panel className="p-5 sm:p-6">
            <p className="text-ink-soft">
              First Five noticed Shopper 001 going back and forth between the ingredients and the reviews. Instead of waiting for an exit survey, it asks one short question on the page.
            </p>
            <Button className="mt-4" onClick={() => setShown(true)}>
              Show the question on the page
            </Button>
          </Panel>
        )}
        {shown && !sent && (
          <Panel className="p-5 sm:p-6">
            <p className="text-ink-soft">Answer it as if you were the shopper. Pick an answer or write your own, then send it.</p>
          </Panel>
        )}
        {sent && (
          <Panel className="p-5 sm:p-6" as="section">
            <h2 className="text-lg font-semibold text-obsidian">How First Five records your answer</h2>
            <dl className="mt-4 grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm" data-testid="recorded-answer">
              <dt className="text-ink-muted">Answer</dt>
              <dd className="font-medium text-obsidian">
                <q>{sent.answer}</q>
              </dd>
              <dt className="text-ink-muted">Type</dt>
              <dd>
                <KindTag kind="reported" />
              </dd>
              <dt className="text-ink-muted">Question</dt>
              <dd className="text-obsidian">{CONTEXTUAL_QUESTION}</dd>
              <dt className="text-ink-muted">Page</dt>
              <dd className="break-all font-mono text-[13px] text-obsidian">{PRODUCT_PATH}</dd>
              <dt className="text-ink-muted">Why it asked</dt>
              <dd className="text-obsidian">Went back and forth between Ingredients and Reviews</dd>
              <dt className="text-ink-muted">Came from</dt>
              <dd className="text-obsidian">Google search</dd>
              <dt className="text-ink-muted">Answered at</dt>
              <dd className="tabular-nums text-obsidian">{sent.at}</dd>
            </dl>
            <p className="mt-4 rounded-lg bg-ivory px-3 py-2 text-sm text-ink-soft">In this walkthrough your answer stays in this browser. It isn't sent to a real store.</p>
            <button type="button" onClick={replay} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <RotateCcw className="h-4 w-4" aria-hidden />
              Try another answer
            </button>
          </Panel>
        )}
        {real?.answer && (
          <Panel className="p-5 sm:p-6">
            <Label>What Shopper 001 answered</Label>
            <p className="mt-2 text-xl font-medium text-obsidian">
              <q>{real.answer}</q>
            </p>
            <p className="mt-2 text-sm text-ink-muted">Recorded {clock(real.offsetMs)} into the visit. A few seconds later, the shopper left.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}

// ───────────────────────────── 5. Find the problem ─────────────────────────────

const ACTION_ORDER = ["review_ads", "improve_page", "review_offer", "keep_investigating"] as const;

export function ProblemStep({ data }: { data: JudgeData }) {
  const q = useOpportunities(data.project.id);
  const [selected, setSelected] = useState<string | null>(null);
  if (q.isLoading || q.error) return <Loading q={q} />;
  const items = q.data!.opportunities.filter((o) => o.status !== "fixed" && o.status !== "dismissed");
  const main = ingredientsOpportunity(q.data!.opportunities);
  const o = items.find((x) => x.id === selected) ?? main ?? items[0];
  if (!o) return <Alert tone="warning">No findings yet.</Alert>;
  const action = ACTION_LABELS[o.action];

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-10">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold text-obsidian">Open findings</h2>
        <div role="radiogroup" aria-label="Findings" className="mt-3 space-y-2">
          {items.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={x.id === o.id}
              onClick={() => setSelected(x.id)}
              className={clsx(
                "block w-full rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                x.id === o.id ? "border-forest bg-surface" : "border-obsidian/10 hover:border-obsidian/25",
              )}
            >
              <span className="block font-medium text-obsidian">{x.title}</span>
              <span className="mt-0.5 block text-sm text-ink-muted">
                {x.affectedCount} of {x.totalSessions} shoppers · {ACTION_LABELS[x.action].action}
              </span>
            </button>
          ))}
        </div>
      </div>

      <Panel className="p-5 sm:p-7" as="section">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div>
            <div className="text-5xl font-semibold tracking-tight tabular-nums text-obsidian sm:text-6xl" data-testid="pattern-count">
              {o.affectedCount} <span className="text-ink-muted">of</span> {o.totalSessions}
            </div>
            <p className="mt-1 text-sm text-ink-muted">shoppers in this group showed the same pattern</p>
          </div>
          <div className="mb-1 flex h-3 min-w-[160px] flex-1 overflow-hidden rounded-full bg-obsidian/[0.06]" aria-hidden>
            <span className="h-3 bg-coral transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${(o.affectedCount / Math.max(1, o.totalSessions)) * 100}%` }} />
          </div>
        </div>

        <h2 className="mt-6 text-xl font-semibold text-obsidian">{o.title}</h2>
        <div className="mt-4 space-y-4">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:gap-3">
            <div className="sm:w-44">
              <KindTag kind="observed" />
            </div>
            <p className="min-w-0 text-ink-soft">{o.problem}</p>
          </div>
          {o.quotes.length > 0 && (
            <div className="flex flex-col gap-1.5 sm:flex-row sm:gap-3">
              <div className="sm:w-44">
                <KindTag kind="reported" />
              </div>
              <ul className="min-w-0 space-y-1">
                {o.quotes.slice(0, 4).map((x) => (
                  <li key={x.responseId} className="text-obsidian">
                    <q>{x.text}</q>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-col gap-1.5 sm:flex-row sm:gap-3">
            <div className="sm:w-44">
              <KindTag kind="possible" />
            </div>
            <p className="min-w-0 text-ink-soft">{action.finding}. One answer is only a clue. The pattern across many shoppers is what makes it worth acting on.</p>
          </div>
        </div>

        <div className="mt-7 border-t border-obsidian/10 pt-5">
          <h3 className="font-semibold text-obsidian">What to do about it</h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2" aria-label="Possible actions">
            {ACTION_ORDER.map((k) => {
              const on = k === o.action;
              return (
                <li
                  key={k}
                  data-recommended={on || undefined}
                  className={clsx("rounded-xl border px-4 py-3 transition-colors duration-300", on ? "border-forest bg-forest text-ivory" : "border-obsidian/10 text-ink-muted")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={clsx("font-semibold", on ? "text-ivory" : "text-obsidian/70")}>{ACTION_LABELS[k].action}</span>
                    {on && <span className="text-xs font-semibold text-growth">Recommended</span>}
                  </div>
                  <p className={clsx("mt-1 text-sm", on ? "text-ivory/85" : "")}>{on ? ACTION_LABELS[k].detail : ACTION_LABELS[k].finding}</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-ink-muted">Not every problem needs a new page. Pick another finding to see a different action.</p>
        </div>

        <ExplainWithAI key={o.id} o={o} />
      </Panel>
    </div>
  );
}

interface Explanation {
  text: string;
  source: "ai" | "template";
  model?: string;
}

/** A plain summary built from the evidence on screen, used when the AI explanation isn't available. */
function evidenceSummary(o: OpportunityDto): Explanation {
  const quote = o.quotes[0]?.text;
  const parts = [
    `${o.affectedCount} of ${o.totalSessions} shoppers in this group showed the same pattern: ${o.problem.replace(/\.$/, "")}.`,
    quote ? `One shopper said: "${quote}"` : null,
    `${ACTION_LABELS[o.action].finding}, so the suggested next step is to ${ACTION_LABELS[o.action].action.toLowerCase()}.`,
  ];
  return { text: parts.filter(Boolean).join(" "), source: "template" };
}

function ExplainWithAI({ o }: { o: OpportunityDto }) {
  const explain = useMutation({
    mutationFn: async (): Promise<Explanation> => {
      try {
        const r = await post<Explanation>(`/api/opportunities/${o.id}/explain`, {});
        if (r && typeof r.text === "string" && r.text.trim()) return r;
        return evidenceSummary(o);
      } catch (err) {
        if (err instanceof ApiError && (err.status === 0 || err.status === 404 || err.status === 405 || err.status >= 500)) return evidenceSummary(o);
        throw err;
      }
    },
  });
  const r = explain.data;
  return (
    <div className="mt-7 border-t border-obsidian/10 pt-5" data-testid="explain-ai">
      {!r && (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" loading={explain.isPending} onClick={() => explain.mutate()}>
            Explain this with AI
          </Button>
          <span className="text-sm text-ink-muted">{explain.isPending ? "Reading the evidence for this finding..." : "First Five's AI reads this finding's evidence and explains it in plain words."}</span>
        </div>
      )}
      {explain.error && (
        <Alert tone="danger" className="mt-3">
          {errorMessage(explain.error)}
        </Alert>
      )}
      {r && (
        <div className="rounded-xl border border-forest/30 bg-mint/30 p-4" role="status">
          <p className="text-sm font-semibold text-forest" data-testid="explain-source">
            {r.source === "ai" ? AI_WRITTEN_LABEL : "Summary from the evidence"}
          </p>
          {r.source === "ai" && r.model && <p className="mt-0.5 text-xs text-ink-muted">Model: {modelName(r.model)}</p>}
          <p className="mt-2 whitespace-pre-line text-obsidian">{r.text}</p>
          {r.source === "ai" && <p className="mt-2 text-xs text-ink-muted">Based only on the observations and answers shown above. Check it before you act.</p>}
        </div>
      )}
    </div>
  );
}

// ───────────────────────────── 6. Improve the shopping experience ─────────────────────────────

export function ImproveStep({ data }: { data: JudgeData }) {
  const { project, progress, update } = data;
  const qc = useQueryClient();
  const opps = useOpportunities(project.id);
  const exp = useJudgeExperiment(progress.experimentId);
  const [view, setView] = useState<"original" | "ingredients">("ingredients");
  const opp = ingredientsOpportunity(opps.data?.opportunities);
  const refresh = (e: ExperimentDto) => {
    qc.setQueryData(["experiment", e.id], e);
    void qc.invalidateQueries({ queryKey: ["experiments", project.id] });
    void qc.invalidateQueries({ queryKey: ["opportunities", project.id] });
  };
  const create = useMutation({
    mutationFn: (opportunityId: string) => post<ExperimentDto>(`/api/projects/${project.id}/experiments`, { opportunityId }),
    onSuccess: (e) => {
      refresh(e);
      update({ experimentId: e.id });
    },
  });
  if (opps.isLoading || opps.error) return <Loading q={opps} />;
  if (progress.experimentId && (exp.isLoading || exp.error)) return <Loading q={exp} />;
  const e = progress.experimentId ? exp.data ?? null : null;

  return (
    <div className="space-y-10">
      <section aria-label="Original and proposed page">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-ink-soft">
            The finding: shoppers can't find whether the cream is fragrance-free. The proposed page moves the full ingredient list and a fragrance-free note up, next to Add to cart.
          </p>
          <div className="lg:hidden">
            <Segmented
              label="Page shown"
              value={view}
              onChange={setView}
              options={[
                { key: "original", label: "Original" },
                { key: "ingredients", label: "Proposed" },
              ]}
            />
          </div>
        </div>
        <div className="mt-5 grid min-w-0 gap-6 lg:grid-cols-2">
          <figure className={clsx("min-w-0", view !== "original" && "hidden lg:block")}>
            <figcaption className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold text-obsidian">Original page</span>
              <span className="text-ink-muted">Live today</span>
            </figcaption>
            <ProductPageMock size="lg" variant="original" />
          </figure>
          <figure className={clsx("min-w-0", view !== "ingredients" && "hidden lg:block")}>
            <figcaption className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold text-obsidian">Proposed page</span>
              <span className="text-forest">Not live. Needs the owner's approval</span>
            </figcaption>
            <ProductPageMock size="lg" variant="ingredients" highlight />
          </figure>
        </div>
      </section>

      <section aria-labelledby="judge-experiment" className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-10">
        <div className="min-w-0">
          <h2 id="judge-experiment" className="text-xl font-semibold text-obsidian">
            Turn it into a test
          </h2>
          <p className="mt-2 text-ink-soft">First Five drafts an experiment from the finding and its evidence. You can change anything before you approve it.</p>
          <p className="mt-4 rounded-xl bg-obsidian px-4 py-3 text-sm text-ivory">
            First Five never edits the store. The owner approves the plan, then makes the change in their own store tools.
          </p>
        </div>
        <div className="min-w-0">
          {!e ? (
            <Panel className="p-5 sm:p-6">
              {opp && (
                <>
                  <Label>From the finding</Label>
                  <p className="mt-1 font-semibold text-obsidian">{opp.title}</p>
                  <p className="mt-1 text-sm text-ink-muted">
                    {opp.affectedCount} of {opp.totalSessions} shoppers · {ACTION_LABELS[opp.action].action}
                  </p>
                </>
              )}
              {create.error && (
                <Alert tone="danger" className="mt-3">
                  {errorMessage(create.error)}
                </Alert>
              )}
              <Button className="mt-5" icon={FlaskConical} loading={create.isPending} disabled={!opp} onClick={() => opp && create.mutate(opp.id)}>
                Create experiment
              </Button>
            </Panel>
          ) : e.status === "draft" ? (
            <div className="space-y-4">
              <AiDraftNote e={e} />
              <DesignForm e={e} project={project} onSaved={refresh} onDeleted={() => update({ experimentId: undefined })} />
            </div>
          ) : (
            <div className="space-y-4">
              <AiDraftNote e={e} />
              <Alert tone="success" title="Experiment approved">
                It's saved in the VELORA workspace. Next, the owner makes the change in the store and splits visitors between both pages.
              </Alert>
              <DesignSummary e={e} project={project} />
              <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => update({ experimentId: undefined })}>
                Create another experiment
              </Button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

const METRIC_TEXT: Record<string, string> = {
  purchase_conversion: "purchase conversion",
  add_to_cart_rate: "add to cart rate",
  checkout_completion: "checkout completion",
  task_completion: "task completion",
};

function AiDraftNote({ e }: { e: ExperimentDto }) {
  if (e.hypothesisSource !== "ux_director") return null;
  return (
    <div className="rounded-xl border border-forest bg-forest px-4 py-3 text-ivory" data-testid="ai-drafted">
      <p className="font-semibold text-growth">{AI_WRITTEN_LABEL}</p>
      <p className="mt-1 text-sm text-ivory/85">The hypothesis below was written from this finding's observations and shopper answers. Edit anything before you approve it.</p>
    </div>
  );
}

// ───────────────────────────── 7. Test and review ─────────────────────────────

const DECISIONS = [
  { key: "ship", label: "Ship it now", reply: "Tempting, but only 1,000 of 2,000 shoppers per version have seen it so far. The gap could still be chance." },
  { key: "keep", label: "Keep testing", reply: "Same as First Five. Keep testing. The gap could still be chance." },
  { key: "stop", label: "Stop the test", reply: "Nothing suggests the new page hurts. Stopping now would throw away a promising lead." },
] as const;

export function TestStep({ data }: { data: JudgeData }) {
  const { project, progress } = data;
  const q = useExperiments(project.id);
  const [decision, setDecision] = useState<(typeof DECISIONS)[number]["key"] | null>(null);
  if (q.isLoading || q.error) return <Loading q={q} />;
  const all = q.data!.experiments;
  const running = all.find((e) => e.isSimulated && e.status === "running");
  const r = running?.results.find((x) => x.primary && x.comparison);
  const mine = all.filter((e) => !e.isSimulated);
  const yours = mine.find((e) => e.id === progress.experimentId) ?? mine[0];
  const learned = all.filter((e) => e.isSimulated && e.status === "completed" && e.learning);
  const picked = DECISIONS.find((d) => d.key === decision);

  return (
    <div className="space-y-8">
      <p className="text-sm text-ink-muted">Simulated results for the fictional VELORA store, not real customer performance.</p>
      <Panel className="p-5 sm:p-6" as="section">
        <h2 className="font-semibold text-obsidian">Your experiment</h2>
        {yours ? (
          <div data-testid="judge-your-experiment">
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className="text-obsidian">{yours.name}</p>
              <span className="inline-flex rounded-full bg-obsidian/[0.06] px-2.5 py-0.5 text-sm font-semibold text-obsidian">Waiting for results</span>
            </div>
            <p className="mt-2 text-sm text-ink-soft">
              Measures {METRIC_TEXT[yours.primaryMetric ?? "purchase_conversion"] ?? "purchase conversion"}. Runs until {num(yours.minSamplePerVariant)} shoppers have seen each version.
            </p>
            <p className="mt-3 font-medium text-obsidian">Your experiment tests the same idea. The sample test below has been running for {VELORA.headlineExperiment.startedDaysAgo} days.</p>
            <p className="mt-1 text-sm text-ink-muted">Results only appear once the change is live and enough shoppers have seen both pages. First Five never fills them in for you.</p>
          </div>
        ) : (
          <div className="mt-2">
            <p className="text-sm text-ink-muted">You haven't created one yet. The sample test below has been running for {VELORA.headlineExperiment.startedDaysAgo} days.</p>
            <button type="button" onClick={() => data.go(6)} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-forest hover:underline">
              Create it in step 6 <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}
      </Panel>
      {running && r?.comparison && r.original && r.variant ? (
        <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
          <Panel className="p-5 sm:p-7" as="section">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold text-obsidian">{running.name}</h2>
              <span className="rounded-full bg-mint px-2.5 py-0.5 text-sm font-semibold text-forest">Running</span>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              Sample test, running for {VELORA.headlineExperiment.startedDaysAgo} days. Visitors are split evenly between the original and the new page. Measures {METRIC_TEXT[running.primaryMetric ?? "purchase_conversion"] ?? "purchase conversion"}. {num(r.original.visitors)} of {num(running.minSamplePerVariant)} shoppers per version so far.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 border-y border-obsidian/10 py-5">
              <div>
                <div className="text-sm text-ink-muted">Original page</div>
                <div className="text-4xl font-semibold tabular-nums text-obsidian sm:text-5xl">{r.comparison.controlRate.toFixed(1)}%</div>
                <div className="text-sm text-ink-muted">{num(r.original.visitors)} shoppers</div>
              </div>
              <div>
                <div className="text-sm text-ink-muted">New page</div>
                <div className="text-4xl font-semibold tabular-nums text-forest sm:text-5xl">{r.comparison.variantRate.toFixed(1)}%</div>
                <div className="text-sm text-ink-muted">{num(r.variant.visitors)} shoppers</div>
              </div>
            </div>
            <div className="mt-5">
              <ResultBars r={r} />
            </div>
          </Panel>

          <div className="min-w-0 space-y-5">
            <div className="rounded-2xl bg-obsidian p-5 text-ivory sm:p-6">
              <div className="text-sm text-ivory/70">First Five recommends</div>
              <p className="mt-1 text-xl font-semibold" data-testid="recommendation">
                {VELORA.headlineExperiment.recommendation}
              </p>
              {running.approvedAt && (
                <p className="mt-3 text-sm text-ivory/70">
                  Approved by the owner on {new Date(running.approvedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}. The owner makes the final call.
                </p>
              )}
            </div>
            <div>
              <h3 className="font-semibold text-obsidian">What would you do?</h3>
              <div role="radiogroup" aria-label="Your decision" className="mt-2 flex flex-wrap gap-2">
                {DECISIONS.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    role="radio"
                    aria-checked={decision === d.key}
                    onClick={() => setDecision(d.key)}
                    className={clsx(
                      "rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      decision === d.key ? "border-forest bg-forest text-ivory" : "border-obsidian/15 text-obsidian hover:border-obsidian/30",
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              {picked && (
                <p className="mt-3 rounded-lg bg-surface px-3 py-2 text-sm text-ink-soft" role="status">
                  {picked.reply}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <Alert tone="warning">The running experiment isn't available in this workspace.</Alert>
      )}

      <div className="min-w-0">
        {learned.length > 0 && (
          <Panel className="p-5 sm:p-6" as="section">
            <h2 className="font-semibold text-obsidian">What earlier tests taught VELORA</h2>
            <ul className="mt-3 space-y-3">
              {learned.map((e) => (
                <li key={e.id} className="text-sm">
                  <span className={clsx("font-semibold", e.outcome === "negative" ? "text-coral-ink" : "text-forest")}>
                    {e.outcome === "positive" ? "Worked" : e.outcome === "negative" ? "Made things worse" : "No clear answer"}:
                  </span>{" "}
                  <span className="text-ink-soft">{e.learning}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-ink-muted">Each result feeds the next improvement.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}

// ───────────────────────────── 8. Explore First Five ─────────────────────────────

export function ExploreStep({ onRestart }: { onRestart: () => void }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
      <div className="min-w-0">
        <p className="text-2xl font-semibold leading-snug tracking-tight text-obsidian sm:text-3xl">You've followed one shopper from the ad to a tested change. Now try it yourself.</p>
        <p className="mt-4 text-ink-soft">The same VELORA workspace is open in the product: acquisition, shopper journeys, findings, opportunities and experiments.</p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <LinkButton to="/app" size="lg" icon={ArrowRight}>
            Explore the product
          </LinkButton>
          <Button variant="secondary" size="lg" icon={RotateCcw} onClick={onRestart}>
            Restart the walkthrough
          </Button>
        </div>
        <ul className="mt-8 divide-y divide-obsidian/10 border-y border-obsidian/10">
          <li>
            <a href={DECK_URL} target="_blank" rel="noreferrer" className="flex items-center gap-3 py-4 font-medium text-obsidian hover:text-forest">
              <FileText className="h-5 w-5 text-forest" aria-hidden />
              Pitch deck
              <ExternalLink className="ml-auto h-4 w-4 text-ink-muted" aria-hidden />
            </a>
          </li>
          <li>
            <a href={VIDEO_URL} target="_blank" rel="noreferrer" className="flex items-center gap-3 py-4 font-medium text-obsidian hover:text-forest">
              <Play className="h-5 w-5 text-forest" aria-hidden />
              Product video on YouTube
              <ExternalLink className="ml-auto h-4 w-4 text-ink-muted" aria-hidden />
            </a>
          </li>
        </ul>
      </div>
      <div className="min-w-0">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-obsidian">
          {playing ? (
            <iframe
              src={VIDEO_EMBED}
              title="First Five product video"
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="group absolute inset-0 flex flex-col items-center justify-center gap-4 text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-growth"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-growth text-obsidian transition-transform group-hover:scale-105 motion-reduce:transition-none">
                <Play className="ml-1 h-7 w-7" aria-hidden />
              </span>
              <span className="text-lg font-semibold">Play the product video</span>
              <span className="text-sm text-ivory/70">Plays from YouTube</span>
            </button>
          )}
        </div>
        <p className="mt-3 text-sm text-ink-muted">
          Prefer to start somewhere else? <Link to="/" className="font-medium text-forest hover:underline">Back to the First Five home page</Link>
        </p>
      </div>
    </div>
  );
}
