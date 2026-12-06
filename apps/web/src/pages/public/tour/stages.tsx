import {
  SKIN_AND_CO,
  STORE_METRICS,
  type AcquisitionResponse,
  type ExperimentDto,
  type FindingDto,
  type OpportunityDto,
  type ProjectDetail,
  type ReportDetail,
  type SessionDetail,
} from "@firstfive/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { ArrowRight, CheckCircle2, Eye, FlaskConical, Lightbulb, MessageSquareQuote, RotateCcw } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { SampleDataNote } from "../../../components/demo";
import { SerumBottle } from "../../../components/storefront";
import { Alert, Button, Card, CardHeader, ErrorState, LinkButton, Pill, Spinner } from "../../../components/ui";
import { api, ApiError, errorMessage, post } from "../../../lib/api";
import { formatDuration } from "../../../lib/format";
import { formatInr, formatNumber } from "../../../lib/money";
import { AcquisitionTab } from "../../app/Acquisition";
import { DesignForm, DesignSummary, METRIC_LABEL, OutcomeBadge, ResultBars } from "../../app/Experiments";
import { OpportunitiesTab } from "../../app/Opportunities";
import { describeEvent } from "../../app/TestParticipants";
import type { TourProgress } from "./progress";

export interface TourData {
  project: ProjectDetail;
  studyId: string | null;
  reportId: string | null;
  progress: TourProgress;
  update: (p: Partial<TourProgress>) => void;
}

// ───────────────────────────── Shared data hooks ─────────────────────────────

export function useReport(reportId: string | null) {
  return useQuery({ queryKey: ["tour", "report", reportId], queryFn: () => api<ReportDetail>(`/api/reports/${reportId}`), enabled: Boolean(reportId) });
}

export function useOpportunities(projectId: string) {
  return useQuery({ queryKey: ["opportunities", projectId], queryFn: () => api<{ opportunities: OpportunityDto[] }>(`/api/projects/${projectId}/opportunities`) });
}

/** The skin-type finding (the store's main problem), else the first finding. */
export function mainFinding(report: ReportDetail | undefined): FindingDto | undefined {
  if (!report) return undefined;
  return report.findings.find((f) => f.title === SKIN_AND_CO.mainProblem.title) ?? report.findings[0];
}

/** The one shopper the tour follows: the dataset's Instagram shopper who left unsure about sensitive skin. */
const STORY_SHOPPER = SKIN_AND_CO.sessions.find(
  (s) => s.channel === "instagram_ads" && s.problem === SKIN_AND_CO.mainProblem.key && !s.completed && s.feedback === SKIN_AND_CO.storyJourney[4].text,
);

export function featuredSession(report: ReportDetail | undefined) {
  const f = mainFinding(report);
  if (!f) return undefined;
  return f.supportingSessions.find((s) => s.label === STORY_SHOPPER?.label) ?? f.supportingSessions.find((s) => s.status === "dropped") ?? f.supportingSessions[0];
}

/** Experiment created in stage 6, or null when there is none (or it was deleted or reset). */
export function useTourExperiment(experimentId: string | undefined) {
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
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  return null;
}

type Kind = "observed" | "said" | "interpretation";
const KIND: Record<Kind, { label: string; className: string; icon: typeof Eye }> = {
  observed: { label: "Observed", className: "bg-sage-soft text-forest", icon: Eye },
  said: { label: "The shopper said", className: "bg-amber-soft text-amber-ink", icon: MessageSquareQuote },
  interpretation: { label: "Our interpretation", className: "bg-mint text-growth-ink", icon: Lightbulb },
};

function KindTag({ kind }: { kind: Kind }) {
  const k = KIND[kind];
  const Icon = k.icon;
  return (
    <span className={clsx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", k.className)}>
      <Icon className="h-3 w-3" aria-hidden /> {k.label}
    </span>
  );
}

function Fact({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface p-4">
      <div className="text-sm text-ink-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-forest">{value}</div>
      {sub && <div className="mt-0.5 text-sm text-ink-muted">{sub}</div>}
    </div>
  );
}

// ───────────────────────────── 1. The business ─────────────────────────────

export function BusinessStage() {
  const m = STORE_METRICS;
  return (
    <div className="space-y-6">
      <SampleDataNote />
      <Card className="grid gap-6 p-5 sm:grid-cols-[auto_1fr] sm:p-6">
        <SerumBottle className="mx-auto h-40 w-auto" />
        <div className="min-w-0">
          <h3 className="text-xl font-semibold text-forest">{SKIN_AND_CO.name}</h3>
          <p className="mt-1 text-ink-soft">{SKIN_AND_CO.tagline} An online skincare store that sells to shoppers across India.</p>
          <h4 className="mt-4 text-sm font-semibold text-ink">What it sells</h4>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {SKIN_AND_CO.products.map((p) => (
              <li key={p.slug} className="flex items-baseline justify-between gap-3 rounded-lg bg-ivory px-3 py-2 text-sm">
                <span className="min-w-0 text-ink">{p.name}</span>
                <span className="shrink-0 font-semibold tabular-nums text-ink">{formatInr(p.priceInr)}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>
      <div>
        <h3 className="text-base font-semibold text-ink">The last {m.periodDays} days</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Fact label="Visitors" value={formatNumber(m.visitors)} />
          <Fact label="Orders" value={formatNumber(m.orders)} />
          <Fact label="Conversion rate" value={`${m.conversionPct}%`} sub="Orders divided by visitors" />
          <Fact label="Average order" value={formatInr(m.aovInr)} sub={`${formatInr(m.revenueInr)} revenue`} />
        </div>
      </div>
      <Card className="p-5 sm:p-6">
        <h3 className="text-base font-semibold text-ink">Where shoppers come from</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {SKIN_AND_CO.channels.map((c) => (
            <li key={c.key} className="rounded-full border border-sage bg-ivory px-3 py-1 text-sm text-ink">
              {c.label}
            </li>
          ))}
        </ul>
      </Card>
      <Card className="border-amber bg-amber-soft/40 p-5 sm:p-6">
        <h3 className="text-base font-semibold text-ink">The challenge</h3>
        <p className="mt-1 text-ink-soft">
          {formatNumber(m.visitors)} people visited, but only {formatNumber(m.orders)} bought. That is {m.conversionPct} out of every 100 visitors. The team spends on ads every
          month and wants to know why the rest leave, and what to fix first.
        </p>
      </Card>
    </div>
  );
}

// ───────────────────────────── 2. Channels ─────────────────────────────

type Compare = "visitors" | "conversion" | "finished";
const COMPARE: { key: Compare; label: string; help: string }[] = [
  { key: "visitors", label: "Traffic", help: "How many visitors each channel sent in the period." },
  { key: "conversion", label: "Conversion", help: "Orders divided by visitors, from the store's own numbers." },
  { key: "finished", label: "Finished the task", help: "Share of study shoppers from each channel who found a serum and bought it." },
];

export function ChannelsStage({ project }: { project: ProjectDetail }) {
  const q = useQuery({ queryKey: ["acquisition", project.id], queryFn: () => api<AcquisitionResponse>(`/api/projects/${project.id}/acquisition`) });
  const [by, setBy] = useState<Compare>("conversion");
  if (q.isLoading || q.error) return <Loading q={q} />;
  const d = q.data!;
  const rows = d.channels.map((c) => {
    const b = d.behaviour.find((x) => x.channel === c.channel);
    return {
      key: c.channel,
      label: c.label,
      visitors: c.visitors,
      conversion: c.conversion.exact,
      finished: b?.completion.percent ?? null,
      note:
        by === "visitors"
          ? `${formatNumber(c.visitors)} visitors`
          : by === "conversion"
            ? `${formatNumber(c.orders)} orders from ${formatNumber(c.visitors)} visitors`
            : b
              ? `${b.completed} of ${b.sessions} study shoppers`
              : "No study shoppers",
    };
  });
  const value = (r: (typeof rows)[number]) => (by === "visitors" ? r.visitors : by === "conversion" ? r.conversion : r.finished);
  const max = Math.max(0.0001, ...rows.map((r) => value(r) ?? 0));
  const shown = (r: (typeof rows)[number]) => {
    const v = value(r);
    if (v == null) return "No data";
    return by === "visitors" ? formatNumber(v) : `${Number(v.toFixed(1))}%`;
  };
  const current = COMPARE.find((c) => c.key === by)!;
  const topTraffic = [...rows].sort((a, b) => b.visitors - a.visitors)[0];
  const topConv = [...rows].sort((a, b) => (b.conversion ?? -1) - (a.conversion ?? -1))[0];
  return (
    <div className="space-y-6">
      <SampleDataNote />
      <Card>
        <CardHeader title="Compare the channels" description={current.help} />
        <div className="px-5 pt-4 sm:px-6">
          <div role="radiogroup" aria-label="Compare channels by" className="grid w-full grid-cols-3 gap-1 rounded-lg bg-sage-soft p-1 sm:inline-grid sm:w-auto">
            {COMPARE.map((c) => (
              <button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={by === c.key}
                onClick={() => setBy(c.key)}
                className={clsx(
                  "rounded-md px-2 py-1.5 text-center text-sm font-medium leading-tight sm:px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  by === c.key ? "bg-surface text-forest shadow-card" : "text-ink-soft hover:text-ink",
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <ul className="space-y-4 px-5 py-5 sm:px-6" aria-label={`Channels by ${current.label.toLowerCase()}`}>
          {rows.map((r) => (
            <li key={r.key}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium text-ink">{r.label}</span>
                <span className="font-semibold tabular-nums text-ink">{shown(r)}</span>
              </div>
              <div className="mt-1 h-2.5 rounded-full bg-sage-soft" aria-hidden>
                <div className="h-2.5 rounded-full bg-growth transition-[width] duration-300" style={{ width: `${((value(r) ?? 0) / max) * 100}%` }} />
              </div>
              <div className="mt-0.5 text-xs text-ink-muted">{r.note}</div>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-5 py-3 text-sm text-ink-soft sm:px-6">
          {topTraffic && topConv && topTraffic.key !== topConv.key
            ? `${topTraffic.label} send the most visitors, but ${topConv.label} turns the biggest share of them into buyers.`
            : "Look at traffic and conversion together: the biggest channel isn't always the best one."}
        </p>
      </Card>
      <details className="group rounded-xl border border-line bg-surface">
        <summary className="cursor-pointer list-none px-5 py-4 text-sm font-semibold text-growth-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-6">
          Show the full Acquisition screen from the app
        </summary>
        <div className="border-t border-line p-3 sm:p-4">
          <AcquisitionTab project={project} />
        </div>
      </details>
    </div>
  );
}

// ───────────────────────────── 3. One session ─────────────────────────────

/** One session from the API with each item marked as observed, said by the shopper, or interpreted by First Five. */
export function SessionStory({ sessionId, interpretation, compact = false }: { sessionId: string; interpretation?: string | null; compact?: boolean }) {
  const path = `/api/sessions/${sessionId}/details`;
  const q = useQuery({ queryKey: ["session", path], queryFn: () => api<SessionDetail>(path) });
  if (q.isLoading || q.error) return <Loading q={q} />;
  const s = q.data!;
  const story = SKIN_AND_CO.sessions.find((x) => x.label === s.participantLabel);
  const channel = story ? SKIN_AND_CO.channels.find((c) => c.key === story.channel) : undefined;
  const items: { key: string; kind: Kind; text: ReactNode; at?: number }[] = [];
  for (const e of s.timeline) {
    if (e.name === "ff_activity" || e.name === "ff_prompt_suppressed") continue;
    if (e.name === "ff_prompt_answered" && e.prompt?.answer) {
      items.push({ key: e.id, kind: "said", text: <q className="italic">{e.prompt.answer}</q>, at: e.offsetMs });
    } else if (e.name === "ff_prompt_shown") {
      items.push({ key: e.id, kind: "observed", text: `First Five asked: "${SKIN_AND_CO.study.inTaskQuestion}"`, at: e.offsetMs });
    } else {
      items.push({ key: e.id, kind: "observed", text: describeEvent(e), at: e.offsetMs });
    }
  }
  for (const f of s.feedback) {
    if (f.status === "answered" && f.text) items.push({ key: `fb-${f.questionKey}`, kind: "said", text: <><span className="text-ink-muted">After the task, asked "{f.questionText}": </span><q className="italic">{f.text}</q></> });
  }
  if (interpretation) items.push({ key: "interp", kind: "interpretation", text: interpretation });

  return (
    <div className={clsx("min-w-0", !compact && "space-y-4")}>
      {!compact && (
        <Card className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
          <div className="min-w-0">
            <div className="text-sm text-ink-muted">Shopper</div>
            <div className="font-semibold text-ink">{s.participantLabel}</div>
          </div>
          <div className="min-w-0">
            <div className="text-sm text-ink-muted">Came from</div>
            <div className="font-semibold text-ink">{channel?.label ?? "Unknown"}</div>
            {story?.utm && <div className="break-words text-xs text-ink-muted">utm_source={story.utm.source}, utm_campaign={story.utm.campaign}</div>}
          </div>
          <div className="min-w-0">
            <div className="text-sm text-ink-muted">How it ended</div>
            <div className="font-semibold text-ink">{s.status === "completed" ? "Bought the serum" : "Left without buying"}</div>
            <div className="text-xs text-ink-muted">{formatDuration(s.durationMs)} on the site</div>
          </div>
        </Card>
      )}
      <Card className={compact ? "border-0 shadow-none" : undefined}>
        {!compact && <CardHeader title="What happened, in order" description="Observed means First Five recorded it. The shopper said means they typed it. Our interpretation is a reading of the evidence, not a fact." />}
        <ol className={clsx("space-y-3", compact ? "p-0" : "p-5 sm:p-6")}>
          {items.map((it) => (
            <li key={it.key} className="flex min-w-0 flex-col gap-1 border-l-2 border-sage pl-3 sm:flex-row sm:items-start sm:gap-3">
              <div className="flex shrink-0 items-center gap-2 sm:w-44">
                <KindTag kind={it.kind} />
                {it.at != null && <span className="text-xs tabular-nums text-ink-muted">+{formatDuration(it.at)}</span>}
              </div>
              <div className="min-w-0 break-words text-sm text-ink">{it.text}</div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

export function JourneyStage({ reportId }: { reportId: string | null }) {
  const q = useReport(reportId);
  if (!reportId) return <Alert tone="warning">This store has no report yet, so there is no session to follow.</Alert>;
  if (q.isLoading || q.error) return <Loading q={q} />;
  const session = featuredSession(q.data);
  if (!session) return <Alert tone="warning">No sessions to show yet.</Alert>;
  return (
    <div className="space-y-4">
      <SampleDataNote />
      <SessionStory sessionId={session.id} interpretation={mainFinding(q.data)?.interpretation} />
    </div>
  );
}

// ───────────────────────────── 4. Problems ─────────────────────────────

const EVIDENCE = { supported: "Strong evidence", limited: "Some evidence", inconclusive: "Weak evidence" } as const;

export function ProblemsStage({ reportId, studyId }: { reportId: string | null; studyId: string | null }) {
  const q = useReport(reportId);
  const [selected, setSelected] = useState<string | null>(null);
  const [showSessions, setShowSessions] = useState(false);
  const [openSession, setOpenSession] = useState<string | null>(null);
  if (!reportId) return <Alert tone="warning">This store has no report yet.</Alert>;
  if (q.isLoading || q.error) return <Loading q={q} />;
  const r = q.data!;
  const f = r.findings.find((x) => x.id === selected) ?? r.findings[0];
  if (!f) return <Alert tone="warning">The report has no problems listed.</Alert>;
  const pick = (id: string) => {
    setSelected(id);
    setShowSessions(false);
    setOpenSession(null);
  };
  return (
    <div className="space-y-6">
      <SampleDataNote />
      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="min-w-0">
          <h3 className="mb-2 text-sm font-semibold text-ink">Recurring problems in "{r.title}"</h3>
          <div role="radiogroup" aria-label="Problems" className="space-y-2">
            {r.findings.map((x) => (
              <button
                key={x.id}
                type="button"
                role="radio"
                aria-checked={x.id === f.id}
                onClick={() => pick(x.id)}
                className={clsx(
                  "block w-full rounded-xl border px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  x.id === f.id ? "border-growth bg-mint" : "border-line bg-surface hover:border-sage",
                )}
              >
                <span className="block font-medium text-ink">{x.title}</span>
                <span className="mt-0.5 block text-sm text-amber-ink">
                  {x.affectedCount} sessions · {EVIDENCE[x.evidenceStrength]}
                </span>
              </button>
            ))}
          </div>
        </div>
        <Card className="min-w-0">
          <CardHeader title={f.title} description={<span className="text-amber-ink">{f.affectedCount} sessions showed this · {EVIDENCE[f.evidenceStrength]}</span>} />
          <div className="space-y-4 px-5 py-4 text-sm sm:px-6">
            <div>
              <KindTag kind="observed" />
              <p className="mt-1 text-ink-soft">{f.observed}</p>
            </div>
            {f.quotes.length > 0 && (
              <div>
                <KindTag kind="said" />
                <ul className="mt-1 space-y-1">
                  {f.quotes.map((x) => (
                    <li key={x.responseId} className="italic text-ink">
                      <q>{x.text}</q>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {f.interpretation && (
              <div>
                <KindTag kind="interpretation" />
                <p className="mt-1 text-ink-soft">{f.interpretation}</p>
              </div>
            )}
            <div>
              <Button variant="secondary" size="sm" aria-expanded={showSessions} aria-controls="tour-supporting" onClick={() => setShowSessions((v) => !v)}>
                {showSessions ? "Hide supporting sessions" : "Show supporting sessions"}
              </Button>
              {showSessions && (
                <div id="tour-supporting" className="mt-3 space-y-3">
                  <p className="text-ink-muted">
                    {f.supportingSessions.length} sessions back this up. Open one to read what that shopper did and said.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {f.supportingSessions.slice(0, 8).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={openSession === s.id}
                        onClick={() => setOpenSession(openSession === s.id ? null : s.id)}
                        className={clsx(
                          "rounded-md border px-2 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                          openSession === s.id ? "border-growth bg-mint text-forest" : "border-line bg-surface text-ink hover:border-sage",
                        )}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  {openSession && (
                    <div className="rounded-lg border border-line bg-ivory p-3">
                      <SessionStory sessionId={openSession} compact />
                      {studyId && (
                        <Link to={`/app/tests/${studyId}/participants/${openSession}`} className="mt-2 inline-block text-sm font-medium text-growth-ink underline-offset-2 hover:underline">
                          Open this session in the app
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ───────────────────────────── 5. Opportunities ─────────────────────────────

export function pickedOpportunity(items: OpportunityDto[] | undefined, id: string | undefined) {
  if (!items?.length) return undefined;
  // Default to the highest-ranked opportunity that still needs work (the sample store already shipped its skin-type fix).
  return items.find((o) => o.id === id) ?? items.find((o) => o.status !== "fixed" && o.status !== "dismissed") ?? items[0];
}

export function OpportunitiesStage({ data }: { data: TourData }) {
  const q = useOpportunities(data.project.id);
  const picked = pickedOpportunity(q.data?.opportunities, data.progress.opportunityId);
  return (
    <div className="space-y-6">
      {picked && (
        <Card className="p-5 sm:p-6">
          <label htmlFor="tour-pick" className="block text-sm font-semibold text-ink">
            Which one do you want to test in the next step?
          </label>
          <select
            id="tour-pick"
            className="mt-2 w-full max-w-xl rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            value={picked.id}
            onChange={(e) => data.update({ opportunityId: e.target.value })}
          >
            {q.data!.opportunities.map((o) => (
              <option key={o.id} value={o.id}>
                {o.rank}. {o.title}
              </option>
            ))}
          </select>
          <p className="mt-2 text-sm text-ink-muted">The top open one is chosen for you (the sample store already fixed number 1). The ranking below is the real Opportunities screen from the app.</p>
        </Card>
      )}
      <OpportunitiesTab project={data.project} />
    </div>
  );
}

// ───────────────────────────── 6. Experiment ─────────────────────────────

export function ExperimentStage({ data }: { data: TourData }) {
  const { project, progress, update } = data;
  const qc = useQueryClient();
  const opps = useOpportunities(project.id);
  const exp = useTourExperiment(progress.experimentId);
  const opp = pickedOpportunity(opps.data?.opportunities, progress.opportunityId);
  const create = useMutation({
    mutationFn: (opportunityId: string) => post<ExperimentDto>(`/api/projects/${project.id}/experiments`, { opportunityId }),
    onSuccess: (e) => {
      qc.setQueryData(["experiment", e.id], e);
      void qc.invalidateQueries({ queryKey: ["experiments", project.id] });
      void qc.invalidateQueries({ queryKey: ["opportunities", project.id] });
      update({ experimentId: e.id });
    },
  });
  const refresh = (e: ExperimentDto) => {
    qc.setQueryData(["experiment", e.id], e);
    void qc.invalidateQueries({ queryKey: ["experiments", project.id] });
    void qc.invalidateQueries({ queryKey: ["opportunities", project.id] });
  };
  if (opps.isLoading || opps.error) return <Loading q={opps} />;
  if (progress.experimentId && (exp.isLoading || exp.error)) return <Loading q={exp} />;
  const e = progress.experimentId ? exp.data ?? null : null;

  return (
    <div className="space-y-6">
      <SampleDataNote />
      {opp && (
        <Card className="p-5 sm:p-6">
          <div className="text-sm text-ink-muted">The problem</div>
          <h3 className="font-semibold text-ink">{e?.opportunity?.title ?? opp.title}</h3>
          <p className="mt-1 text-sm text-ink-soft">{e?.opportunity?.problem ?? opp.problem}</p>
          <p className="mt-2 text-sm font-medium text-amber-ink">
            Evidence: {opp.affectedCount} of {opp.totalSessions} sessions
          </p>
          {opp.quotes.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {opp.quotes.slice(0, 3).map((x) => (
                <li key={x.responseId} className="italic text-ink">
                  <q>{x.text}</q>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Alert tone="info" title="First Five doesn't change your website">
        You make the change in your store's own tools, or ask your developer. First Five helps you plan the test, then records the results and tells you what they mean.
      </Alert>

      {!e ? (
        <Card className="p-5 sm:p-6">
          <p className="text-sm text-ink-soft">First Five drafts the experiment from this problem and its evidence. You can change everything before you approve it.</p>
          {create.error && (
            <Alert tone="danger" className="mt-3">
              {errorMessage(create.error)}
            </Alert>
          )}
          <Button className="mt-4" icon={FlaskConical} loading={create.isPending} disabled={!opp} onClick={() => opp && create.mutate(opp.id)}>
            Create experiment
          </Button>
        </Card>
      ) : e.status === "draft" ? (
        <DesignForm e={e} project={project} onSaved={refresh} onDeleted={() => update({ experimentId: undefined })} />
      ) : (
        <>
          <Alert tone="success" title="Experiment approved">
            It is saved in your demo store with the status {e.status}. Next, someone makes the change in the store and splits visitors between both versions.
          </Alert>
          <DesignSummary e={e} project={project} />
          {e.handoff && (
            <Card>
              <CardHeader title="What happens next, in your own tools" />
              <ol className="list-decimal space-y-1.5 px-5 py-4 pl-10 text-sm text-ink-soft sm:px-6 sm:pl-11">
                {e.handoff.checklist.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ol>
            </Card>
          )}
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => update({ experimentId: undefined })}>
            Create another experiment
          </Button>
        </>
      )}
    </div>
  );
}

// ───────────────────────────── 7. Results ─────────────────────────────

const OUTCOME_ORDER = { positive: 0, negative: 1, inconclusive: 2 } as const;
const OUTCOME_TITLE = { positive: "It worked", negative: "It made things worse", inconclusive: "No clear answer" } as const;

export function ResultsStage({ data }: { data: TourData }) {
  const { project, progress } = data;
  const q = useQuery({ queryKey: ["experiments", project.id], queryFn: () => api<{ experiments: ExperimentDto[] }>(`/api/projects/${project.id}/experiments`) });
  if (q.isLoading || q.error) return <Loading q={q} />;
  const all = q.data!.experiments;
  const past = all.filter((e) => e.isSimulated && e.outcome).sort((a, b) => OUTCOME_ORDER[a.outcome!] - OUTCOME_ORDER[b.outcome!]);
  const mine = all.filter((e) => !e.isSimulated);
  const yours = mine.find((e) => e.id === progress.experimentId) ?? mine[0];
  return (
    <div className="space-y-6">
      {yours && (
        <div data-testid="tour-your-experiment">
          <Card className="p-5 sm:p-6">
            <div className="text-sm text-ink-muted">Your experiment</div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">{yours.name}</span>
              <OutcomeBadge e={yours} />
            </div>
            <p className="mt-2 text-sm text-ink-soft">
              Real results only come once the change is live in the store and enough shoppers have seen both versions. First Five never fills them in for you.
            </p>
          </Card>
        </div>
      )}
      <SampleDataNote simulated />
      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        {past.map((e) => {
          const r = e.results.find((x) => x.primary && x.comparison) ?? e.results.find((x) => x.comparison);
          return (
            <Card key={e.id} className="min-w-0 p-5" as="article">
              <div className="flex flex-wrap items-center gap-2">
                <OutcomeBadge e={e} />
                <Pill tone="warning">Simulated</Pill>
              </div>
              <h3 className="mt-2 font-semibold text-ink">{OUTCOME_TITLE[e.outcome!]}</h3>
              <p className="text-sm text-ink-soft">{e.name}</p>
              {e.primaryMetric && <p className="mt-2 text-xs font-medium uppercase tracking-wide text-ink-muted">{METRIC_LABEL[e.primaryMetric]}</p>}
              {r && (
                <div className="mt-2">
                  <ResultBars r={r} />
                </div>
              )}
              {e.learning && (
                <p className="mt-3 border-t border-line pt-3 text-sm text-ink">
                  <span className="font-semibold">What they learned: </span>
                  {e.learning}
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ───────────────────────────── 8. Closing ─────────────────────────────

export function ClosingStage({ onRestart }: { onRestart: () => void }) {
  return (
    <Card className="px-5 py-10 text-center sm:px-10 sm:py-14">
      <CheckCircle2 className="mx-auto h-10 w-10 text-growth" aria-hidden />
      <p className="mt-4 text-2xl font-semibold text-forest sm:text-3xl">You've seen how First Five works. Now explore it yourself.</p>
      <p className="mx-auto mt-3 max-w-xl text-ink-soft">Open the full application and try the features, explore customer journeys or create your own experiments.</p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <LinkButton to="/app" size="lg" icon={ArrowRight}>
          Explore the actual app
        </LinkButton>
        <Button variant="secondary" size="lg" icon={RotateCcw} onClick={onRestart}>
          Restart guided tour
        </Button>
      </div>
    </Card>
  );
}
