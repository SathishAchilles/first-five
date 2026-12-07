import { type AcquisitionResponse, type ExperimentDto, type OpportunityDto, type ProjectDetail } from "@firstfive/shared";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { evidenceCount } from "../../components/status";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { SampleDataNote } from "../../components/demo";
import { Card, CardHeader, ErrorState, Pill, Spinner } from "../../components/ui";
import { api, errorMessage } from "../../lib/api";
import { currencyFor, formatMoney, formatNumber, formatPct } from "../../lib/money";
import { OutcomeBadge, RecommendationNote } from "./Experiments";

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

  const queries = [acq, opps, exps];
  if (queries.some((q) => q.isLoading)) return <Spinner />;
  const failed = queries.find((q) => q.error);
  if (failed) return <ErrorState message={errorMessage(failed.error)} onRetry={() => queries.forEach((q) => q.error && q.refetch())} />;

  const a = acq.data!;
  const money = (n: number) => formatMoney(n, a.project.currency || currencyFor(project));
  const top = opps.data!.opportunities.filter((o) => o.status !== "fixed" && o.status !== "dismissed").slice(0, 3);
  const experiments = exps.data!.experiments;
  const running = experiments.find((e) => e.status === "running") ?? experiments.find((e) => e.status === "approved");

  const statusLabel = (o: OpportunityDto) => (o.status === "testing" ? "Being tested" : o.status === "planned" ? "Planned" : "Needs review");
  const active = experiments.filter((e) => e.status === "running" || e.status === "approved").slice(0, 2);

  return (
    <div className="space-y-6">
      {project.isSample && <SampleDataNote />}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Your store today</h2>
          <p className="mt-1 text-ink-soft">Here's what needs your attention.</p>
        </div>
        {a.channels.length > 0 && (
          <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm" aria-label={a.period.days ? `Last ${a.period.days} days` : "Store numbers"}>
            <div>
              <dt className="text-ink-muted">Visitors</dt>
              <dd className="text-lg font-semibold tabular-nums text-ink">{formatNumber(a.totals.visitors)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Orders</dt>
              <dd className="text-lg font-semibold tabular-nums text-ink">{formatNumber(a.totals.orders)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Purchase rate</dt>
              <dd className="text-lg font-semibold tabular-nums text-ink">{formatPct(a.totals.conversion.exact)}</dd>
            </div>
            <div className="hidden sm:block">
              <dt className="text-ink-muted">Revenue</dt>
              <dd className="text-lg font-semibold tabular-nums text-ink">{money(a.totals.revenue)}</dd>
            </div>
          </dl>
        )}
      </div>

      <section aria-labelledby="attention">
        <div className="mb-3 flex items-center justify-between">
          <h3 id="attention" className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            Opportunities
          </h3>
          <SectionLink to={`${base}/opportunities`}>All opportunities</SectionLink>
        </div>
        {top.length ? (
          <ol className="grid gap-4 lg:grid-cols-3">
            {top.map((o) => (
              <li key={o.id} className="flex flex-col rounded-xl border border-line bg-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <Pill tone={o.status === "testing" ? "accent" : "neutral"}>{statusLabel(o)}</Pill>
                  <span className="text-xs text-ink-muted">#{o.rank}</span>
                </div>
                <h4 className="mt-3 font-semibold leading-snug text-ink">{o.problem}</h4>
                <p className="mt-2 text-sm text-ink-soft">
                  <span className="font-medium text-amber-ink">{evidenceCount(o, project.isSample)}</span>
                  {o.quotes.length > 0 ? `, and ${o.quotes.length === 1 ? "one shopper" : `${o.quotes.length} shoppers`} said so in their own words.` : "."}
                </p>
                <p className="mt-2 text-sm text-ink">
                  <span className="text-ink-muted">Next step: </span>
                  {o.title}
                </p>
                <Link
                  to={`${base}/opportunities/${o.id}`}
                  className="mt-4 inline-flex items-center gap-1.5 self-start rounded-md bg-obsidian px-3.5 py-2 text-sm font-semibold text-ivory hover:bg-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Review opportunity <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-xl border border-line bg-surface px-5 py-5 text-sm text-ink-muted">Nothing needs your attention yet. Opportunities appear when shopper journeys show a problem.</p>
        )}
      </section>

      <Card>
        <CardHeader title="Active experiments" action={<SectionLink to={`${base}/experiments`}>All experiments</SectionLink>} />
        {active.length ? (
          <ul className="divide-y divide-line">
            {active.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm sm:px-6">
                <Link to={`${base}/experiments/${e.id}`} className="font-medium text-ink underline-offset-2 hover:underline">
                  {e.name}
                </Link>
                <OutcomeBadge e={e} />
                {e.isSimulated && <Pill tone="warning">Simulated</Pill>}
                {e.id === running?.id && <span className="w-full"><RecommendationNote e={e} /></span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-5 text-sm text-ink-muted sm:px-6">Nothing is being tested. Start an experiment from an opportunity.</p>
        )}
      </Card>
    </div>
  );
}
