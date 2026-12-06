import { ACTION_LABELS, type AcquisitionResponse, type CustomerFeedbackResponse, type ExperimentDto, type OpportunityDto, type ProjectDetail } from "@firstfive/shared";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Sparkles } from "lucide-react";
import { evidenceCount } from "../../components/status";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { SampleDataNote } from "../../components/demo";
import { Card, CardHeader, ErrorState, Pill, Spinner, Stat } from "../../components/ui";
import { api, errorMessage } from "../../lib/api";
import { currencyFor, formatMoney, formatNumber, formatPct } from "../../lib/money";
import { OutcomeBadge, RecommendationNote, ResultBars } from "./Experiments";

function SectionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-growth-ink underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
      {children} <ArrowRight className="h-4 w-4" aria-hidden />
    </Link>
  );
}

/** The store at a glance: traffic, what's stopping shoppers, the change being tested and what shoppers said. */
export function OverviewTab({ project }: { project: ProjectDetail }) {
  const base = `/app/websites/${project.id}`;
  const acq = useQuery({ queryKey: ["acquisition", project.id], queryFn: () => api<AcquisitionResponse>(`/api/projects/${project.id}/acquisition`) });
  const opps = useQuery({ queryKey: ["opportunities", project.id], queryFn: () => api<{ opportunities: OpportunityDto[] }>(`/api/projects/${project.id}/opportunities`) });
  const exps = useQuery({ queryKey: ["experiments", project.id], queryFn: () => api<{ experiments: ExperimentDto[] }>(`/api/projects/${project.id}/experiments`) });
  const fb = useQuery({ queryKey: ["feedback", project.id], queryFn: () => api<CustomerFeedbackResponse>(`/api/projects/${project.id}/feedback`) });

  const queries = [acq, opps, exps, fb];
  if (queries.some((q) => q.isLoading)) return <Spinner />;
  const failed = queries.find((q) => q.error);
  if (failed) return <ErrorState message={errorMessage(failed.error)} onRetry={() => queries.forEach((q) => q.error && q.refetch())} />;

  const a = acq.data!;
  const money = (n: number) => formatMoney(n, a.project.currency || currencyFor(project));
  const top = opps.data!.opportunities.filter((o) => o.status !== "fixed" && o.status !== "dismissed").slice(0, 3);
  const experiments = exps.data!.experiments;
  const running = experiments.find((e) => e.status === "running") ?? experiments.find((e) => e.status === "approved");
  const runningPrimary = running?.results.find((r) => r.primary && r.comparison);
  const feedback = fb.data!.items.filter((i) => i.kind === "in_task").slice(0, 4);
  const feedbackItems = feedback.length ? feedback : fb.data!.items.slice(0, 4);

  return (
    <div className="space-y-6">
      {project.isSample && <SampleDataNote />}

      <Card>
        <CardHeader
          title="Your store"
          description={a.period.days ? `Last ${a.period.days} days, from your channel numbers.` : "Add your channel numbers to see traffic and sales here."}
          action={<SectionLink to={`${base}/acquisition`}>Acquisition</SectionLink>}
        />
        {a.channels.length > 0 ? (
          <div className="grid grid-cols-2 gap-6 px-5 py-5 sm:px-6 lg:grid-cols-4">
            <Stat label="Visitors" value={formatNumber(a.totals.visitors)} />
            <Stat label="Orders" value={formatNumber(a.totals.orders)} />
            <Stat label="Purchase rate" value={formatPct(a.totals.conversion.exact)} />
            <Stat label="Revenue" value={money(a.totals.revenue)} />
          </div>
        ) : (
          <p className="px-5 py-5 text-sm text-ink-muted sm:px-6">No channel numbers yet. You can import them on the Acquisition page.</p>
        )}
      </Card>

      <AiStrip />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="What to look at first" description="The top open opportunities and what First Five suggests doing about each." action={<SectionLink to={`${base}/opportunities`}>All opportunities</SectionLink>} />
          {top.length ? (
            <ol className="divide-y divide-line">
              {top.map((o) => (
                <li key={o.id} className="px-5 py-4 sm:px-6">
                  <div className="font-medium text-ink">{o.title}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-medium text-amber-ink">{evidenceCount(o, project.isSample)}</span>
                    <Pill tone={o.action === "improve_page" ? "accent" : "neutral"}>{ACTION_LABELS[o.action].action}</Pill>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="px-5 py-5 text-sm text-ink-muted sm:px-6">No open opportunities. They appear when shopper journeys show a problem.</p>
          )}
        </Card>

        <Card>
          <CardHeader title="Being tested now" action={<SectionLink to={`${base}/experiments`}>All experiments</SectionLink>} />
          {running ? (
            <div className="space-y-4 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`${base}/experiments/${running.id}`} className="font-medium text-ink underline-offset-2 hover:underline">
                  {running.name}
                </Link>
                <OutcomeBadge e={running} />
                {running.isSimulated && <Pill tone="warning">Simulated</Pill>}
              </div>
              {runningPrimary ? <ResultBars r={runningPrimary} /> : <p className="text-sm text-ink-muted">Waiting for results.</p>}
              <RecommendationNote e={running} />
            </div>
          ) : (
            <p className="px-5 py-5 text-sm text-ink-muted sm:px-6">Nothing is being tested. Start an experiment from an opportunity.</p>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader
          title="What shoppers told us"
          description={feedback.length ? `Latest answers to “${fb.data!.inTaskQuestion}”` : "Latest answers from shoppers."}
          action={<SectionLink to={`${base}/feedback`}>All feedback</SectionLink>}
        />
        {feedbackItems.length ? (
          <ul className="divide-y divide-line">
            {feedbackItems.map((i) => (
              <li key={i.id} className="px-5 py-3 sm:px-6">
                <p className="text-ink">“{i.answer}”</p>
                <div className="mt-0.5 text-xs text-ink-muted">{[i.participantLabel, i.channel].filter(Boolean).join(" · ")}</div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-5 text-sm text-ink-muted sm:px-6">No answers yet. They appear here as shoppers answer questions during and after their visit.</p>
        )}
      </Card>
    </div>
  );
}

const AI_HELPS = [
  "Asks a shopper one short question on the page when they seem stuck.",
  "Groups what shoppers said with what they did into opportunities.",
  "Drafts experiment hypotheses and plain-English explanations of the evidence.",
];

/** What First Five's AI does today, stated plainly. The owner approves everything it suggests. */
function AiStrip() {
  return (
    <section aria-labelledby="ai-helps" className="rounded-xl border border-sage bg-ivory px-5 py-4 sm:px-6">
      <h2 id="ai-helps" className="flex items-center gap-2 text-sm font-semibold text-forest">
        <Sparkles className="h-4 w-4" aria-hidden /> How First Five's AI helps
      </h2>
      <ul className="mt-2 grid gap-x-6 gap-y-1.5 text-sm text-ink-soft md:grid-cols-3">
        {AI_HELPS.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="mt-2 text-sm font-medium text-ink">You approve everything before it reaches your store.</p>
    </section>
  );
}
