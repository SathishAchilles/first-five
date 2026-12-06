import { parseResultCsv } from "@firstfive/shared";
import type { ExperimentDto, ExperimentMetric, ExperimentResultDto, OpportunityDto, ProjectDetail } from "@firstfive/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, ClipboardList, FlaskConical } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from "react";
import { Link, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { SampleDataNote } from "../../components/demo";
import { evidenceCount } from "../../components/status";
import { ProductPageMock } from "../../components/storefront";
import { Alert, Button, Card, CardHeader, CopyButton, EmptyState, ErrorState, Field, Input, LinkButton, Pill, Spinner } from "../../components/ui";
import { api, del, errorMessage, fieldErrors, patch, post } from "../../lib/api";
import { formatDate } from "../../lib/format";
import { formatNumber, formatPct } from "../../lib/money";

export const METRIC_LABEL: Record<ExperimentMetric, string> = {
  add_to_cart_rate: "Add-to-cart rate",
  purchase_conversion: "Purchase conversion",
  checkout_completion: "Checkout completion",
  task_completion: "Task completion",
};
const METRICS = Object.keys(METRIC_LABEL) as ExperimentMetric[];
const OUTCOME: Record<"positive" | "negative" | "inconclusive", { label: string; tone: "success" | "danger" | "neutral" }> = {
  positive: { label: "Positive", tone: "success" },
  negative: { label: "Negative", tone: "danger" },
  inconclusive: { label: "Inconclusive", tone: "neutral" },
};
const STATUS_LABEL = { draft: "Draft", approved: "Approved", running: "Running", completed: "Completed" } as const;
const DECISION_LABEL = { ship: "Ship it", do_not_ship: "Don't ship", retest: "Test again" } as const;
const SOURCE_LABEL = { ux_director: "Written by First Five AI from this evidence", template: "Template", owner: "Written by you", demo: "Sample draft" } as const;

/** What First Five recommends from the primary result so far. The owner still makes the call. */
export const RECOMMENDATION: Record<"positive" | "negative" | "inconclusive", string> = {
  inconclusive: "Keep testing. The gap could still be chance.",
  positive: "Ship it. The lift held with enough shoppers.",
  negative: "Don't ship. Purchases went down.",
};

export function RecommendationNote({ e }: { e: Pick<ExperimentDto, "outcome" | "status" | "decision"> }) {
  if (!e.outcome) return null;
  return (
    <div className="rounded-lg border border-line bg-ivory px-3 py-2 text-sm">
      <div className="font-semibold text-ink">First Five recommends: {RECOMMENDATION[e.outcome]}</div>
      <div className="mt-0.5 text-ink-muted">
        {e.status === "completed" && e.decision
          ? `You decided: ${DECISION_LABEL[e.decision]}.`
          : "You decide. Nothing changes on your store until you approve it."}
      </div>
    </div>
  );
}

export function ExperimentsTab({ project }: { project: ProjectDetail }) {
  return (
    <Routes>
      <Route index element={<ExperimentList project={project} />} />
      <Route path="new" element={<NewExperiment project={project} />} />
      <Route path=":experimentId" element={<ExperimentDetail project={project} />} />
    </Routes>
  );
}

export function OutcomeBadge({ e }: { e: Pick<ExperimentDto, "outcome"> }) {
  return e.outcome ? <Pill tone={OUTCOME[e.outcome].tone}>{OUTCOME[e.outcome].label}</Pill> : <Pill>Waiting for results</Pill>;
}

function ExperimentList({ project }: { project: ProjectDetail }) {
  const q = useQuery({ queryKey: ["experiments", project.id], queryFn: () => api<{ experiments: ExperimentDto[] }>(`/api/projects/${project.id}/experiments`) });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  const items = q.data!.experiments;
  return (
    <div className="space-y-6">
      {project.isSample && <SampleDataNote simulated />}
      <Card>
        <CardHeader
          title="Experiments"
          description="Each one tests a single change. You make the change in your own store tools; First Five helps you plan it, records the results and works out what they mean."
          action={
            <LinkButton to={`/app/websites/${project.id}/opportunities`} variant="secondary" size="sm">
              Start from an opportunity
            </LinkButton>
          }
        />
        {items.length === 0 ? (
          <EmptyState icon={FlaskConical} title="No experiments yet" description="Open an opportunity and choose Design an experiment." />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((e) => (
              <li key={e.id}>
                <Link to={`/app/websites/${project.id}/experiments/${e.id}`} className="block px-5 py-4 hover:bg-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent sm:px-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{e.name}</span>
                    <Pill tone={e.status === "completed" ? "neutral" : "accent"}>{STATUS_LABEL[e.status]}</Pill>
                    <OutcomeBadge e={e} />
                    {e.isSimulated && <Pill tone="warning">Simulated</Pill>}
                  </div>
                  <div className="mt-1 text-sm text-ink-muted">
                    {e.primaryMetric ? METRIC_LABEL[e.primaryMetric] : "No metric yet"}
                    {e.decision ? ` · ${DECISION_LABEL[e.decision]}` : ""}
                    {e.completedAt ? ` · ${formatDate(e.completedAt)}` : ""}
                  </div>
                  {e.learning && <p className="mt-1 text-sm text-ink-soft">{e.learning}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function NewExperiment({ project }: { project: ProjectDetail }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const opportunityId = params.get("opportunity");
  const qc = useQueryClient();
  const started = useRef(false);
  const opps = useQuery({
    queryKey: ["opportunities", project.id],
    queryFn: () => api<{ opportunities: OpportunityDto[] }>(`/api/projects/${project.id}/opportunities`),
    enabled: !opportunityId,
  });
  const create = useMutation({
    mutationFn: (oppId: string) => post<ExperimentDto>(`/api/projects/${project.id}/experiments`, { opportunityId: oppId }),
    onSuccess: (e) => {
      void qc.invalidateQueries({ queryKey: ["experiments", project.id] });
      void qc.invalidateQueries({ queryKey: ["opportunities", project.id] });
      navigate(`/app/websites/${project.id}/experiments/${e.id}`, { replace: true });
    },
  });
  useEffect(() => {
    if (opportunityId && !started.current) {
      started.current = true;
      create.mutate(opportunityId);
    }
  }, [opportunityId, create]);

  if (create.error) return <ErrorState message={errorMessage(create.error)} />;
  if (opportunityId) return <Spinner label="Drafting the experiment" />;
  if (opps.isLoading) return <Spinner />;
  return (
    <Card>
      <CardHeader title="Which problem do you want to fix?" description="Experiments start from an opportunity, so the evidence comes with them." />
      <ul className="divide-y divide-line">
        {opps.data?.opportunities.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6">
            <div>
              <div className="font-medium text-ink">{o.title}</div>
              <div className="text-sm text-ink-muted">
                {evidenceCount(o, project.isSample)}
              </div>
            </div>
            <Button size="sm" onClick={() => create.mutate(o.id)} loading={create.isPending && create.variables === o.id}>
              Use this
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ExperimentDetail({ project }: { project: ProjectDetail }) {
  const { experimentId } = useParams();
  const qc = useQueryClient();
  const key = ["experiment", experimentId];
  const q = useQuery({ queryKey: key, queryFn: () => api<ExperimentDto>(`/api/experiments/${experimentId}`) });
  const refresh = (e: ExperimentDto) => {
    qc.setQueryData(key, e);
    void qc.invalidateQueries({ queryKey: ["experiments", project.id] });
    void qc.invalidateQueries({ queryKey: ["opportunities", project.id] });
  };
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  const e = q.data!;
  return (
    <div className="space-y-6">
      <Link to={`/app/websites/${project.id}/experiments`} className="inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All experiments
      </Link>
      {e.isSimulated && <SampleDataNote simulated />}
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-semibold text-ink">{e.name}</h2>
        <Pill tone="accent">{STATUS_LABEL[e.status]}</Pill>
        <OutcomeBadge e={e} />
      </div>
      {e.opportunity && (
        <Card className="px-5 py-4 sm:px-6">
          <div className="text-sm text-ink-muted">The problem</div>
          <div className="font-medium text-ink">{e.opportunity.problem}</div>
          <div className="mt-1 text-sm">
            <span className="font-medium text-amber-ink">
              {evidenceCount(e.opportunity, e.isSample)}
            </span>{" "}
            ·{" "}
            <Link to={`/app/websites/${project.id}/opportunities`} className="text-growth-ink underline-offset-2 hover:underline">
              See the evidence
            </Link>
          </div>
        </Card>
      )}
      {e.status === "draft" ? <DesignForm e={e} project={project} onSaved={refresh} /> : <DesignSummary e={e} project={project} />}
      {e.handoff && e.status !== "completed" && <Handoff e={e} onStarted={refresh} />}
      {(e.status === "approved" || e.status === "running") && <ResultsForm e={e} onSaved={refresh} />}
      <Results e={e} />
      {e.outcome && (
        <Card>
          <CardHeader title="Recommendation" />
          <div className="px-5 py-4 sm:px-6">
            <RecommendationNote e={e} />
          </div>
        </Card>
      )}
      {e.status === "running" && e.outcome && <CompleteForm e={e} onSaved={refresh} />}
      {e.status === "completed" && (
        <Card className="px-5 py-4 sm:px-6">
          <div className="text-sm text-ink-muted">Decision</div>
          <div className="font-semibold text-ink">{e.decision ? DECISION_LABEL[e.decision] : "Not decided yet"}</div>
          {e.learning && <p className="mt-2 text-ink-soft">{e.learning}</p>}
        </Card>
      )}
    </div>
  );
}

type MockVariant = ComponentProps<typeof ProductPageMock>["variant"];

/** Which version of the sample product page shows this experiment's change. */
function mockVariantFor(e: ExperimentDto): string {
  const text = `${e.name} ${e.changeDescription}`.toLowerCase();
  if (/ingredient|fragrance/.test(text)) return "ingredients";
  if (/deliver|shipping/.test(text)) return "delivery";
  if (/pop-up|popup|discount|save|later|brows/.test(text)) return "browsing";
  return "ingredients";
}

/** The outlined block shown in the changed sample product page for this experiment. */
function improvementFor(e: ExperimentDto): { title: string; body: string } {
  return { title: e.variants.find((v) => v.key !== "original")?.name ?? "The change", body: e.changeDescription || e.variants.find((v) => v.key !== "original")?.description || e.name };
}

function VariantsPreview({ e, project }: { e: ExperimentDto; project: ProjectDetail }) {
  if (!project.isSample) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <figure>
        <figcaption className="mb-2 text-sm font-medium text-ink">Original</figcaption>
        <ProductPageMock variant="original" />
      </figure>
      <figure>
        <figcaption className="mb-2 text-sm font-medium text-ink">With the change (outlined)</figcaption>
        <ProductPageMock variant={mockVariantFor(e) as MockVariant} highlight improvement={improvementFor(e)} />
      </figure>
      <p className="text-sm text-ink-muted sm:col-span-2">Proposed change on the sample store. {e.changeDescription}</p>
    </div>
  );
}

export function DesignSummary({ e, project }: { e: ExperimentDto; project: ProjectDetail }) {
  return (
    <Card>
      <CardHeader
        title="The plan"
        description={e.approvedAt ? `Approved by the store owner${e.approvedBy && !e.isSample ? ` (${e.approvedBy})` : ""} on ${formatDate(e.approvedAt)}. The plan is locked.` : "Waiting for the store owner's approval."}
      />
      <div className="space-y-4 px-5 py-4 text-sm sm:px-6">
        <div>
          <div className="text-ink-muted">Hypothesis · {SOURCE_LABEL[e.hypothesisSource]}</div>
          <p className="mt-0.5 text-ink">{e.hypothesis}</p>
        </div>
        <div>
          <div className="text-ink-muted">The change</div>
          <p className="mt-0.5 text-ink">{e.changeDescription || e.variants.find((v) => v.key !== "original")?.description}</p>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          <div>
            <div className="text-ink-muted">Primary metric</div>
            <div className="font-medium text-ink">{e.primaryMetric ? METRIC_LABEL[e.primaryMetric] : "Not chosen yet"}</div>
          </div>
          {e.secondaryMetrics.length > 0 && (
            <div>
              <div className="text-ink-muted">Also watching</div>
              <div className="font-medium text-ink">{e.secondaryMetrics.map((m) => METRIC_LABEL[m]).join(", ")}</div>
            </div>
          )}
          <div>
            <div className="text-ink-muted">Minimum visitors per version</div>
            <div className="font-medium text-ink">{formatNumber(e.minSamplePerVariant)}</div>
          </div>
        </div>
        <VariantsPreview e={e} project={project} />
      </div>
    </Card>
  );
}

export function DesignForm({ e, project, onSaved, onDeleted }: { e: ExperimentDto; project: ProjectDetail; onSaved: (e: ExperimentDto) => void; onDeleted?: () => void }) {
  const variant = e.variants.find((v) => v.key !== "original");
  const [name, setName] = useState(e.name);
  const [hypothesis, setHypothesis] = useState(e.hypothesis);
  const [change, setChange] = useState(e.changeDescription || variant?.description || "");
  const [primary, setPrimary] = useState<ExperimentMetric | "">(e.primaryMetric ?? "");
  const [secondary, setSecondary] = useState<ExperimentMetric[]>(e.secondaryMetrics);
  const [minSample, setMinSample] = useState(String(e.minSamplePerVariant));
  const save = useMutation({
    mutationFn: () =>
      patch<ExperimentDto>(`/api/experiments/${e.id}`, {
        name,
        hypothesis,
        changeDescription: change,
        primaryMetric: primary || null,
        secondaryMetrics: secondary.filter((m) => m !== primary),
        minSamplePerVariant: Number(minSample),
        variant: { name: variant?.name ?? "With the change", description: change },
      }),
    onSuccess: onSaved,
  });
  const approve = useMutation({
    mutationFn: async () => {
      onSaved(await save.mutateAsync());
      return post<ExperimentDto>(`/api/experiments/${e.id}/approve`);
    },
    onSuccess: onSaved,
  });
  const errs = { ...fieldErrors(save.error), ...fieldErrors(approve.error) };
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    save.mutate();
  };
  return (
    <Card>
      <CardHeader title="Design the experiment" description="Everything here is editable until you approve it. Nothing runs on your store before you do." />
      <form onSubmit={submit} className="space-y-4 px-5 py-4 sm:px-6">
        <Field label="Name" error={errs.name}>
          {(p) => <Input {...p} value={name} onChange={(ev) => setName(ev.target.value)} required />}
        </Field>
        <Field label="Hypothesis" hint={`${SOURCE_LABEL[e.hypothesisSource]}. Format: If we … then … because …`} error={errs.hypothesis}>
          {(p) => (
            <textarea
              {...p}
              className="min-h-24 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              value={hypothesis}
              onChange={(ev) => setHypothesis(ev.target.value)}
            />
          )}
        </Field>
        <Field label="The change you'll test" error={errs.changeDescription}>
          {(p) => <Input {...p} value={change} onChange={(ev) => setChange(ev.target.value)} />}
        </Field>
        <VariantsPreview e={e} project={project} />
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-ink">Primary success metric</legend>
          <div className="flex flex-wrap gap-2">
            {METRICS.map((m) => (
              <label key={m} className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm has-[:checked]:border-growth has-[:checked]:bg-mint">
                <input type="radio" name="primary" value={m} checked={primary === m} onChange={() => setPrimary(m)} />
                {METRIC_LABEL[m]}
              </label>
            ))}
          </div>
          {errs.primaryMetric && <p className="mt-1.5 text-sm text-danger">{errs.primaryMetric}</p>}
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-ink">Also watch (secondary)</legend>
          <div className="flex flex-wrap gap-2">
            {METRICS.filter((m) => m !== primary).map((m) => (
              <label key={m} className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm has-[:checked]:border-growth has-[:checked]:bg-mint">
                <input type="checkbox" checked={secondary.includes(m)} onChange={(ev) => setSecondary((s) => (ev.target.checked ? [...s, m] : s.filter((x) => x !== m)))} />
                {METRIC_LABEL[m]}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Minimum visitors per version" hint="Below this, the result always reads inconclusive." error={errs.minSamplePerVariant}>
          {(p) => <Input {...p} type="number" min={100} value={minSample} onChange={(ev) => setMinSample(ev.target.value)} className="max-w-[12rem]" />}
        </Field>
        {(save.error || approve.error) && <Alert tone="danger">{errorMessage(approve.error ?? save.error)}</Alert>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="secondary" loading={save.isPending}>
            Save draft
          </Button>
          <Button onClick={() => approve.mutate()} loading={approve.isPending} icon={CheckCircle2}>
            Approve experiment
          </Button>
          <DeleteDraft e={e} projectId={project.id} onDeleted={onDeleted} />
        </div>
      </form>
    </Card>
  );
}

function DeleteDraft({ e, projectId, onDeleted }: { e: ExperimentDto; projectId: string; onDeleted?: () => void }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: () => del(`/api/experiments/${e.id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["experiments", projectId] });
      if (onDeleted) onDeleted();
      else navigate(`/app/websites/${projectId}/experiments`);
    },
  });
  return (
    <Button variant="ghost" onClick={() => m.mutate()} loading={m.isPending}>
      Delete draft
    </Button>
  );
}

function Handoff({ e, onStarted }: { e: ExperimentDto; onStarted: (e: ExperimentDto) => void }) {
  const start = useMutation({ mutationFn: () => post<ExperimentDto>(`/api/experiments/${e.id}/start`), onSuccess: onStarted });
  return (
    <Card>
      <CardHeader title="Run it in your own tools" description="First Five doesn't change your website. Make the change yourself or with your developer, split visitors between both versions, then record the counts here." />
      <div className="space-y-4 px-5 py-4 text-sm sm:px-6">
        <ol className="list-decimal space-y-1.5 pl-5 text-ink-soft">
          {e.handoff!.checklist.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-2">
          <CopyButton text={e.handoff!.assistantPrompt} label="Copy prompt for your AI coding tool" />
          {e.status === "approved" && (
            <Button variant="secondary" size="sm" icon={ClipboardList} onClick={() => start.mutate()} loading={start.isPending}>
              Mark as started
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function ResultsForm({ e, onSaved }: { e: ExperimentDto; onSaved: (e: ExperimentDto) => void }) {
  const metrics = [e.primaryMetric, ...e.secondaryMetrics].filter((m): m is ExperimentMetric => Boolean(m));
  const [metric, setMetric] = useState<ExperimentMetric>(metrics[0]!);
  const current = e.results.find((r) => r.metric === metric);
  const [ov, setOv] = useState(String(current?.original?.visitors ?? ""));
  const [oc, setOc] = useState(String(current?.original?.conversions ?? ""));
  const [vv, setVv] = useState(String(current?.variant?.visitors ?? ""));
  const [vc, setVc] = useState(String(current?.variant?.conversions ?? ""));
  const [csv, setCsv] = useState("");
  const [csvError, setCsvError] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: () =>
      post<ExperimentDto>(`/api/experiments/${e.id}/results`, {
        metric,
        original: { visitors: Number(ov), conversions: Number(oc) },
        variant: { visitors: Number(vv), conversions: Number(vc) },
      }),
    onSuccess: onSaved,
  });
  const num = (v: string, set: (s: string) => void, label: string) => (
    <Field label={label}>{(p) => <Input {...p} type="number" min={0} inputMode="numeric" value={v} onChange={(ev) => set(ev.target.value)} required />}</Field>
  );
  return (
    <Card>
      <CardHeader title="Record results" description="Enter the totals from your testing tool. You can update them as the test runs." />
      <form
        className="space-y-4 px-5 py-4 sm:px-6"
        onSubmit={(ev) => {
          ev.preventDefault();
          m.mutate();
        }}
      >
        {metrics.length > 1 && (
          <label className="flex items-center gap-2 text-sm text-ink">
            Metric
            <select className="rounded-md border border-line bg-surface px-2 py-1" value={metric} onChange={(ev) => setMetric(ev.target.value as ExperimentMetric)}>
              {metrics.map((x) => (
                <option key={x} value={x}>
                  {METRIC_LABEL[x]}
                  {x === e.primaryMetric ? " (primary)" : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <fieldset className="grid grid-cols-2 gap-3 rounded-lg border border-line p-3">
            <legend className="px-1 text-sm font-medium text-ink">Original</legend>
            {num(ov, setOv, "Visitors")}
            {num(oc, setOc, "Converted")}
          </fieldset>
          <fieldset className="grid grid-cols-2 gap-3 rounded-lg border border-line p-3">
            <legend className="px-1 text-sm font-medium text-ink">With the change</legend>
            {num(vv, setVv, "Visitors")}
            {num(vc, setVc, "Converted")}
          </fieldset>
        </div>
        <details className="rounded-lg border border-line p-3 text-sm">
          <summary className="cursor-pointer font-medium text-ink">Or paste a CSV from your testing tool</summary>
          <p className="mt-2 text-ink-muted">One row per version: version, visitors, conversions. For example: original,12000,216 and variant,12000,276.</p>
          <textarea
            aria-label="Results CSV"
            className="mt-2 min-h-20 w-full rounded-lg border border-line bg-surface px-3 py-2 font-mono text-xs text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            value={csv}
            onChange={(ev) => setCsv(ev.target.value)}
            placeholder={"version,visitors,conversions\noriginal,12000,216\nvariant,12000,276"}
          />
          <Button
            variant="secondary"
            size="sm"
            className="mt-2"
            onClick={() => {
              const r = parseResultCsv(csv);
              if (!r.ok) return setCsvError(r.error);
              setCsvError(null);
              setOv(String(r.original.visitors));
              setOc(String(r.original.conversions));
              setVv(String(r.variant.visitors));
              setVc(String(r.variant.conversions));
            }}
          >
            Fill in from CSV
          </Button>
          {csvError && (
            <p className="mt-2 text-danger" role="alert">
              {csvError}
            </p>
          )}
        </details>
        {m.error && <Alert tone="danger">{errorMessage(m.error)}</Alert>}
        <Button type="submit" loading={m.isPending}>
          Save results
        </Button>
      </form>
    </Card>
  );
}

export function ResultBars({ r }: { r: ExperimentResultDto }) {
  if (!r.comparison || !r.original || !r.variant) return null;
  const c = r.comparison;
  const max = Math.max(c.controlRate, c.variantRate, 0.0001);
  const bar = (label: string, rate: number, counts: { visitors: number; conversions: number }, tone: string) => (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-ink-soft">{label}</span>
        <span className="font-semibold tabular-nums text-ink">{formatPct(rate, 2)}</span>
      </div>
      <div className="mt-1 h-3 rounded-full bg-sage-soft" aria-hidden>
        <div className={`h-3 rounded-full ${tone}`} style={{ width: `${(rate / max) * 100}%` }} />
      </div>
      <div className="mt-0.5 text-xs text-ink-muted">
        {formatNumber(counts.conversions)} of {formatNumber(counts.visitors)} visitors
      </div>
    </div>
  );
  return (
    <div className="space-y-3">
      {bar("Original", c.controlRate, r.original, "bg-sage")}
      {bar("With the change", c.variantRate, r.variant, c.outcome === "negative" ? "bg-amber" : "bg-growth")}
      <p className="text-sm text-ink-soft">
        {c.differencePp >= 0 ? "+" : ""}
        {formatPct(c.differencePp, 2).replace("%", "")} percentage points
        {c.relativeChangePct != null ? ` (${c.relativeChangePct >= 0 ? "+" : ""}${formatPct(c.relativeChangePct, 1)} relative)` : ""}. 95% range for the difference: {formatPct(c.ciLowPp, 2).replace("%", "")} to{" "}
        {formatPct(c.ciHighPp, 2).replace("%", "")} points
        {c.pValue != null ? (
          <>
            , <span className="whitespace-nowrap">p {c.pValue < 0.001 ? "< 0.001" : `= ${c.pValue.toFixed(3)}`}</span>
          </>
        ) : null}
        .
      </p>
      {c.reason && <p className="text-sm text-ink-muted">{c.reason}</p>}
    </div>
  );
}

function Results({ e }: { e: ExperimentDto }) {
  const any = e.results.some((r) => r.comparison);
  return (
    <Card>
      <CardHeader title="Results" description={e.isSimulated ? "Simulated results for the sample store." : "Worked out from the counts you recorded."} />
      <div className="space-y-6 px-5 py-4 sm:px-6">
        {!any ? (
          <p className="text-ink-muted">Waiting for results. Nothing is shown until you record visitors and conversions for both versions.</p>
        ) : (
          e.results
            .filter((r) => r.comparison)
            .map((r) => (
              <div key={r.metric}>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-ink">{METRIC_LABEL[r.metric]}</h3>
                  {r.primary ? <Pill tone="accent">Primary</Pill> : <Pill>Secondary</Pill>}
                  <Pill tone={OUTCOME[r.comparison!.outcome].tone}>{OUTCOME[r.comparison!.outcome].label}</Pill>
                </div>
                <ResultBars r={r} />
              </div>
            ))
        )}
      </div>
    </Card>
  );
}

function CompleteForm({ e, onSaved }: { e: ExperimentDto; onSaved: (e: ExperimentDto) => void }) {
  const [decision, setDecision] = useState<"ship" | "do_not_ship" | "retest">(e.outcome === "positive" ? "ship" : e.outcome === "negative" ? "do_not_ship" : "retest");
  const [learning, setLearning] = useState("");
  const m = useMutation({ mutationFn: () => post<ExperimentDto>(`/api/experiments/${e.id}/complete`, { decision, learning }), onSuccess: onSaved });
  const errs = fieldErrors(m.error);
  return (
    <Card>
      <CardHeader title="Finish and record what you learned" description="The learning is saved with the opportunity so the next decision starts from it." />
      <form
        className="space-y-4 px-5 py-4 sm:px-6"
        onSubmit={(ev) => {
          ev.preventDefault();
          m.mutate();
        }}
      >
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-ink">Decision</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(DECISION_LABEL) as (keyof typeof DECISION_LABEL)[]).map((d) => (
              <label key={d} className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm has-[:checked]:border-growth has-[:checked]:bg-mint">
                <input type="radio" name="decision" checked={decision === d} onChange={() => setDecision(d)} />
                {DECISION_LABEL[d]}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="What did you learn? (one line)" error={errs.learning}>
          {(p) => <Input {...p} value={learning} onChange={(ev) => setLearning(ev.target.value)} required maxLength={500} />}
        </Field>
        {m.error && !errs.learning && <Alert tone="danger">{errorMessage(m.error)}</Alert>}
        <Button type="submit" loading={m.isPending}>
          Complete experiment
        </Button>
      </form>
    </Card>
  );
}
