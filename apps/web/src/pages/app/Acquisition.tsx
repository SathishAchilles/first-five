import type { AcquisitionResponse, ChannelImportResult, ProjectDetail } from "@firstfive/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Alert, Button, Card, CardHeader, EmptyState, ErrorState, Pill, Spinner, Stat } from "../../components/ui";
import { SampleDataNote } from "../../components/demo";
import { api, ApiError, errorMessage, post } from "../../lib/api";
import { currencyFor, formatMoney, formatNumber, formatPct } from "../../lib/money";

const CSV_EXAMPLE = "date,channel,visitors,orders,revenue,spend\n2026-11-01,instagram_ads,560,8,8400,6000\n2026-11-01,organic_search,280,7,7350,";

export function AcquisitionTab({ project }: { project: ProjectDetail }) {
  const q = useQuery({ queryKey: ["acquisition", project.id], queryFn: () => api<AcquisitionResponse>(`/api/projects/${project.id}/acquisition`) });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  const d = q.data!;
  const currency = d.project.currency || currencyFor(d.project);
  const money = (n: number) => formatMoney(n, currency);
  const hasPerf = d.channels.length > 0;
  const hasBehaviour = d.behaviour.length > 0;
  const maxVisitors = Math.max(1, ...d.channels.map((c) => c.visitors));

  return (
    <div className="space-y-6">
      {d.project.isSample && <SampleDataNote />}
      {!hasPerf && !hasBehaviour ? (
        <Card>
          <EmptyState
            icon={BarChart3}
            title="No acquisition data yet"
            description={
              <>
                Add <code className="font-mono text-[13px]">utm_source</code>, <code className="font-mono text-[13px]">utm_medium</code> and{" "}
                <code className="font-mono text-[13px]">utm_campaign</code> to your links wherever you share them (for example in an Instagram ad). First Five records where each
                shopper came from. You can also import your channel numbers as a CSV below.
              </>
            }
          />
        </Card>
      ) : null}

      {hasPerf && (
        <Card>
          <CardHeader
            title="Channel performance"
            description={`${d.period.from} to ${d.period.to} (${d.period.days} days), from your imported numbers. Conversion is orders ÷ visitors.`}
          />
          <div className="grid gap-6 border-b border-line px-5 py-5 sm:grid-cols-3 sm:px-6">
            <Stat label="Visitors" value={formatNumber(d.totals.visitors)} />
            <Stat label="Orders" value={formatNumber(d.totals.orders)} sub={`${formatPct(d.totals.conversion.exact)} conversion`} />
            <Stat label="Revenue" value={money(d.totals.revenue)} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-ink-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="px-5 py-3 font-medium sm:px-6">Channel</th>
                  <th scope="col" className="px-3 py-3 font-medium">Visitors</th>
                  <th scope="col" className="px-3 py-3 font-medium">Orders</th>
                  <th scope="col" className="px-3 py-3 font-medium">Conversion</th>
                  <th scope="col" className="px-3 py-3 font-medium">Revenue</th>
                  <th scope="col" className="px-3 py-3 font-medium">Avg order</th>
                  <th scope="col" className="px-5 py-3 font-medium sm:px-6">Spend</th>
                </tr>
              </thead>
              <tbody>
                {d.channels.map((c) => (
                  <tr key={c.channel} className="border-b border-line last:border-0">
                    <th scope="row" className="px-5 py-3 font-medium text-ink sm:px-6">
                      {c.label}
                      <div className="mt-1 h-1.5 rounded-full bg-mint" aria-hidden>
                        <div className="h-1.5 rounded-full bg-growth" style={{ width: `${(c.visitors / maxVisitors) * 100}%` }} />
                      </div>
                    </th>
                    <td className="px-3 py-3 tabular-nums">{formatNumber(c.visitors)}</td>
                    <td className="px-3 py-3 tabular-nums">{formatNumber(c.orders)}</td>
                    <td className="px-3 py-3 tabular-nums">
                      <span className="font-semibold text-ink">{formatPct(c.conversion.exact)}</span>
                      <span className="block text-xs text-ink-muted">
                        {formatNumber(c.conversion.numerator)} of {formatNumber(c.conversion.denominator)}
                      </span>
                    </td>
                    <td className="px-3 py-3 tabular-nums">{money(c.revenue)}</td>
                    <td className="px-3 py-3 tabular-nums">{c.aov == null ? "No orders" : money(c.aov)}</td>
                    <td className="px-5 py-3 tabular-nums sm:px-6">{c.spend == null ? "No spend" : money(c.spend)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {hasBehaviour && (
        <Card>
          <CardHeader
            title="What shoppers from each channel did"
            description="From the journeys we followed, grouped by where each shopper came from. These shoppers agreed to share their visit, so their purchase rate is not the store's conversion rate."
          />
          <ul className="divide-y divide-line">
            {d.behaviour.map((b) => (
              <li key={b.channel} className="grid gap-3 px-5 py-4 sm:grid-cols-[12rem_1fr_1fr] sm:px-6">
                <div>
                  <div className="font-medium text-ink">{b.label}</div>
                  <div className="text-sm text-ink-muted">
                    {b.completed} of {b.sessions} journeys we followed bought ({b.completion.percent ?? 0}%)
                  </div>
                </div>
                <div className="text-sm">
                  <div className="text-ink-muted">Most common last page before leaving</div>
                  <div className="font-medium text-ink">{b.topDropStep ? `${b.topDropStep.path} (${b.topDropStep.count})` : "Nobody left early"}</div>
                </div>
                <div className="text-sm">
                  <div className="text-ink-muted">What they told us</div>
                  {b.topAnswers.length ? (
                    <ul className="mt-0.5 space-y-0.5">
                      {b.topAnswers.map((a) => (
                        <li key={a.text} className="text-ink">
                          “{a.text}” <span className="text-ink-muted">× {a.count}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-ink-muted">No answers</div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ImportCard projectId={project.id} disabled={d.project.isSample} />

      <Card>
        <CardHeader title="Where the data comes from" />
        <ul className="divide-y divide-line">
          {d.integrations.map((i) => (
            <li key={i.key} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3 sm:px-6">
              <div className="min-w-0 max-w-xl">
                <div className="font-medium text-ink">{INTEGRATION_COPY[i.key]?.name ?? i.name}</div>
                <div className="text-sm text-ink-muted">{INTEGRATION_COPY[i.key]?.description ?? i.description}</div>
              </div>
              <Pill tone={i.status === "available" ? "success" : "neutral"}>{i.status === "available" ? "Available" : "Planned, not connected"}</Pill>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/** Shopper-facing wording for integrations whose server copy uses internal terms. */
const INTEGRATION_COPY: Partial<Record<string, { name: string; description: string }>> = {
  utm_referrer: {
    name: "Ad tags and referring sites",
    description: "UTM tags, ad click IDs and the referring site are recorded when a shopper arrives on your store from a First Five link.",
  },
};

function ImportCard({ projectId, disabled }: { projectId: string; disabled: boolean }) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ChannelImportResult | null>(null);
  const m = useMutation({
    mutationFn: (csv: string) => post<ChannelImportResult>(`/api/projects/${projectId}/channel-performance`, { csv }),
    onSuccess: (r) => {
      setResult(r);
      void qc.invalidateQueries({ queryKey: ["acquisition", projectId] });
    },
  });
  const lines = m.error instanceof ApiError ? m.error.fields?.lines : undefined;
  return (
    <Card>
      <CardHeader
        title="Import channel numbers"
        description="A CSV with the columns date, channel, visitors, orders, revenue and (optional) spend. Re-importing a date and channel replaces it. If any line is wrong, nothing is imported."
      />
      <div className="space-y-3 px-5 py-4 sm:px-6">
        <pre className="overflow-x-auto rounded-lg bg-canvas p-3 font-mono text-xs text-ink-soft">{CSV_EXAMPLE}</pre>
        {disabled ? (
          <p className="text-sm text-ink-muted">The sample store already has 30 days of channel numbers, so importing is turned off here.</p>
        ) : (
          <>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              id="channel-csv"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setResult(null);
                m.mutate(await f.text());
                e.target.value = "";
              }}
            />
            <Button variant="secondary" icon={Upload} onClick={() => fileRef.current?.click()} disabled={m.isPending}>
              {m.isPending ? "Importing…" : "Choose CSV file"}
            </Button>
          </>
        )}
        {result && (
          <Alert tone="success">
            Imported {result.imported} new row{result.imported === 1 ? "" : "s"} and replaced {result.replaced}.
          </Alert>
        )}
        {m.error && (
          <Alert tone="danger" title="Nothing was imported">
            {lines ? (
              <ul className="list-disc pl-5">
                {lines.split("\n").map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            ) : (
              errorMessage(m.error)
            )}
          </Alert>
        )}
      </div>
    </Card>
  );
}
