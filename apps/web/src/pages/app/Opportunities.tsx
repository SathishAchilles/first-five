import { ACTION_LABELS, type OpportunityDto, type OpportunityRatingValue, type OpportunityStatusValue, type ProjectDetail } from "@firstfive/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { evidenceCount } from "../../components/status";
import clsx from "clsx";
import { ChevronDown, FlaskConical, Lightbulb, Plus, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ProductPageMock } from "../../components/storefront";
import { SampleDataNote } from "../../components/demo";
import { Alert, Button, Card, CardHeader, EmptyState, ErrorState, Field, Input, LinkButton, Pill, Spinner } from "../../components/ui";
import { ApiError, api, errorMessage, fieldErrors, patch, post } from "../../lib/api";
import { useFlip } from "../../lib/flip";
import { AI_WRITTEN_LABEL, modelName } from "../../lib/format";

const RATINGS: OpportunityRatingValue[] = ["low", "medium", "high"];
const STATUS_LABEL: Record<OpportunityStatusValue, string> = { open: "Open", planned: "Planned", testing: "Testing", fixed: "Fixed", dismissed: "Dismissed" };
const EVIDENCE_LABEL = { supported: "Strong evidence", limited: "Some evidence", inconclusive: "Weak evidence" } as const;
const OUTCOME_TONE = { positive: "success", negative: "danger", inconclusive: "neutral" } as const;
type Action = OpportunityDto["action"];
const ACTIONS = Object.keys(ACTION_LABELS) as Action[];
/** The honest next step for findings that aren't a page change. First Five doesn't act on these for you. */
const NEXT_STEP: Record<Exclude<Action, "improve_page">, string> = {
  review_ads: "Next step: compare the ad's message with the product page and update the ad in your ad account. First Five doesn't change your ads.",
  review_offer: "Next step: decide whether to change the price, size or delivery terms. That's a business decision, so First Five doesn't design a page test for it.",
  keep_investigating: "Next step: ask more shoppers in your next shopper journey before changing anything.",
};

export function OpportunitiesTab({ project }: { project: ProjectDetail }) {
  const qc = useQueryClient();
  const key = ["opportunities", project.id];
  const q = useQuery({ queryKey: key, queryFn: () => api<{ opportunities: OpportunityDto[] }>(`/api/projects/${project.id}/opportunities`) });
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<Pick<OpportunityDto, "impact" | "effort" | "status" | "action">> }) => patch<OpportunityDto>(`/api/opportunities/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
  const listRef = useFlip(q.data?.opportunities.map((o) => o.id).join(",") ?? "");

  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  const items = q.data!.opportunities;
  const isDone = (o: OpportunityDto) => o.status === "fixed" || o.status === "dismissed";
  const active = items.filter((o) => !isDone(o));
  const done = items.filter(isDone);
  const renderRow = (o: OpportunityDto) => {
    const expanded = open === o.id;
    return (
      <li key={o.id} data-flip-id={o.id} className="bg-surface">
        <div className="grid gap-3 px-5 py-4 sm:grid-cols-[2.5rem_1fr_auto] sm:items-center sm:px-6">
          <div className="text-2xl font-semibold tabular-nums text-forest" aria-label={`Rank ${o.rank}`}>
            {o.rank}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-ink">{o.title}</h3>
              <Pill tone={o.status === "fixed" ? "success" : o.status === "testing" ? "accent" : "neutral"}>{STATUS_LABEL[o.status]}</Pill>
              {o.ownerAdded && <Pill>Added by you</Pill>}
            </div>
            <p className="mt-0.5 text-sm text-ink-muted">{o.problem}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-medium text-amber-ink">{evidenceCount(o, project.isSample)}</span>
                <span className="text-ink-soft">{EVIDENCE_LABEL[o.evidenceStrength]}</span>
              </span>
              {/* The three controls sit on their own line in every row and wrap together. */}
              <span className="flex w-full flex-wrap items-center gap-x-4 gap-y-1">
                <ActionSelect value={o.action} onChange={(action) => update.mutate({ id: o.id, body: { action } })} />
                <RatingSelect label="Impact" value={o.impact} onChange={(v) => update.mutate({ id: o.id, body: { impact: v } })} />
                <RatingSelect label="Effort" value={o.effort} onChange={(v) => update.mutate({ id: o.id, body: { effort: v } })} />
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:justify-end">
            <span className="whitespace-nowrap text-sm text-ink-muted">
              Priority <span className="font-semibold tabular-nums text-ink">{o.priority.score}</span>
            </span>
            <Link
              to={`/app/websites/${project.id}/opportunities/${o.id}`}
              className="whitespace-nowrap rounded-md bg-obsidian px-3 py-1.5 text-sm font-semibold text-ivory hover:bg-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Review opportunity
            </Link>
            <button
              type="button"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-sm font-medium text-growth-ink hover:bg-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              aria-expanded={expanded}
              aria-controls={`opp-${o.id}`}
              onClick={() => setOpen(expanded ? null : o.id)}
            >
              Why this rank <ChevronDown className={clsx("h-4 w-4 transition-transform", expanded && "rotate-180")} aria-hidden />
            </button>
          </div>
        </div>
        {expanded && <Details o={o} projectId={project.id} isSample={project.isSample} onStatus={(status) => update.mutate({ id: o.id, body: { status } })} />}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      {project.isSample && <SampleDataNote />}
      <Card>
        <CardHeader
          title="What to fix first"
          description="Ranked by how many shoppers are affected, the likely impact on buying, how much effort it takes and how strong the evidence is. Not every problem needs a website change: each one has a recommended action you can change."
          action={
            <Button variant="secondary" size="sm" icon={Plus} onClick={() => setAdding((a) => !a)} aria-expanded={adding}>
              Add your own
            </Button>
          }
        />
        {adding && <AddForm projectId={project.id} onDone={() => setAdding(false)} />}
        {update.error && (
          <div className="px-5 pt-4 sm:px-6">
            <Alert tone="danger">{errorMessage(update.error)}</Alert>
          </div>
        )}
        {items.length === 0 ? (
          <EmptyState
            icon={Lightbulb}
            title="No opportunities yet"
            description="When a report is approved, each finding with a suggested fix becomes an opportunity here. You can also add your own."
          />
        ) : (
          <>
            {/* The server already ranks open work first and finished work last; the UI keeps that order. */}
            <ol ref={listRef} className="divide-y divide-line">
              {active.map(renderRow)}
            </ol>
            {done.length > 0 && (
              <div className="border-t border-line">
                <h3 className="bg-canvas px-5 py-2 text-xs font-semibold uppercase tracking-wide text-ink-muted sm:px-6">Already done</h3>
                <ol className="divide-y divide-line opacity-75">{done.map(renderRow)}</ol>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

function ActionSelect({ value, onChange }: { value: Action; onChange: (a: Action) => void }) {
  return (
    <label className="inline-flex items-center gap-1 text-ink-soft">
      <span>Do next</span>
      <select
        aria-label="Recommended action"
        className={clsx(
          "rounded-full border px-2 py-0.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          value === "improve_page" ? "border-accent/40 bg-accent-soft text-accent-ink" : "border-line bg-surface text-ink",
        )}
        value={value}
        onChange={(e) => onChange(e.target.value as Action)}
      >
        {ACTIONS.map((a) => (
          <option key={a} value={a}>
            {ACTION_LABELS[a].action}
          </option>
        ))}
      </select>
    </label>
  );
}

function RatingSelect({ label, value, onChange }: { label: string; value: OpportunityRatingValue; onChange: (v: OpportunityRatingValue) => void }) {
  return (
    <label className="inline-flex items-center gap-1 text-ink-soft">
      {label}
      <select
        className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        value={value}
        onChange={(e) => onChange(e.target.value as OpportunityRatingValue)}
      >
        {RATINGS.map((r) => (
          <option key={r} value={r}>
            {r[0]!.toUpperCase() + r.slice(1)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Details({ o, projectId, isSample, onStatus }: { o: OpportunityDto; projectId: string; isSample: boolean; onStatus: (s: OpportunityStatusValue) => void }) {
  const p = o.priority;
  const label = ACTION_LABELS[o.action];
  return (
    <div id={`opp-${o.id}`} className="space-y-4 border-t border-line bg-ivory px-5 py-4 text-sm sm:px-6">
      <div>
        <h4 className="font-semibold text-ink">Recommended action: {label.action}</h4>
        <p className="mt-1 text-ink-soft">
          {label.finding}. {label.detail} You can change it with “Do next” above.
        </p>
      </div>
      <ExplainWithAi opportunityId={o.id} />
      <div>
        <h4 className="font-semibold text-ink">How the priority is worked out</h4>
        <p className="mt-1 text-ink-soft">
          Reach {p.reachPct}% ({evidenceCount(o, isSample)} in the evidence) × impact {p.impactWeight} × evidence {p.evidenceWeight} ÷ effort {p.effortWeight} ={" "}
          <span className="font-semibold text-ink">{p.score}</span>
        </p>
        <p className="mt-1 text-ink-muted">Impact and effort start as suggestions. Change them if you know better and the list re-ranks.</p>
      </div>
      {o.suggestion && (
        <div>
          <h4 className="font-semibold text-ink">Suggested fix</h4>
          <p className="mt-1 text-ink-soft">{o.suggestion}</p>
        </div>
      )}
      {o.quotes.length > 0 && (
        <div>
          <h4 className="font-semibold text-ink">What shoppers said</h4>
          <ul className="mt-1 space-y-1">
            {o.quotes.slice(0, 5).map((q) => (
              <li key={q.responseId} className="text-ink-soft">
                “{q.text}”{q.step ? <span className="text-ink-muted"> · at {q.step}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
      {o.supportingSessions.length > 0 && o.studyId && (
        <div>
          <h4 className="font-semibold text-ink">Shoppers in the evidence</h4>
          <div className="mt-1 flex flex-wrap gap-2">
            {o.supportingSessions.slice(0, 8).map((s) => (
              <Link key={s.id} to={`/app/tests/${o.studyId}/participants/${s.id}`} className="rounded-md border border-line bg-surface px-2 py-1 text-ink hover:border-accent">
                {s.label}
              </Link>
            ))}
            {o.supportingSessions.length > 8 && <span className="self-center text-ink-muted">and {o.supportingSessions.length - 8} more</span>}
          </div>
        </div>
      )}
      {o.learning && (
        <div>
          <h4 className="font-semibold text-ink">What we learned</h4>
          <p className="mt-1 text-ink-soft">{o.learning}</p>
        </div>
      )}
      {o.experiments.length > 0 && (
        <div>
          <h4 className="font-semibold text-ink">Experiments</h4>
          <ul className="mt-1 space-y-1">
            {o.experiments.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-2">
                <Link to={`/app/websites/${projectId}/experiments/${e.id}`} className="font-medium text-growth-ink underline-offset-2 hover:underline">
                  {e.name}
                </Link>
                {e.outcome ? <Pill tone={OUTCOME_TONE[e.outcome]}>{e.outcome[0]!.toUpperCase() + e.outcome.slice(1)}</Pill> : <Pill>Waiting for results</Pill>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {o.action === "improve_page" ? (
          <LinkButton to={`/app/websites/${projectId}/experiments/new?opportunity=${o.id}`} icon={FlaskConical} size="sm">
            Design an experiment
          </LinkButton>
        ) : (
          <p className="w-full text-ink-soft">{NEXT_STEP[o.action]}</p>
        )}
        <label className="inline-flex items-center gap-2 text-ink-soft">
          Status
          <select
            className="rounded-md border border-line bg-surface px-1.5 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            value={o.status}
            onChange={(e) => onStatus(e.target.value as OpportunityStatusValue)}
          >
            {(Object.keys(STATUS_LABEL) as OpportunityStatusValue[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}

function AddForm({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [problem, setProblem] = useState("");
  const m = useMutation({
    mutationFn: () => post<OpportunityDto>(`/api/projects/${projectId}/opportunities`, { title, problem }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["opportunities", projectId] });
      onDone();
    },
  });
  const errs = fieldErrors(m.error);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    m.mutate();
  };
  return (
    <form onSubmit={submit} className="grid gap-3 border-b border-line bg-ivory px-5 py-4 sm:grid-cols-2 sm:px-6">
      <Field label="What to change" error={errs.title}>
        {(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Show delivery costs on the product page" required />}
      </Field>
      <Field label="The problem it fixes" error={errs.problem}>
        {(p) => <Input {...p} value={problem} onChange={(e) => setProblem(e.target.value)} placeholder="Shoppers are surprised by delivery at checkout" required />}
      </Field>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" loading={m.isPending}>
          Add opportunity
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}


type Explanation = { text: string; source: "ai" | "template"; model?: string };

/** Asks First Five's AI to explain the evidence behind this opportunity. Hidden if the server doesn't offer it. */
function ExplainWithAi({ opportunityId }: { opportunityId: string }) {
  const [unavailable, setUnavailable] = useState(false);
  const m = useMutation({
    mutationFn: () => post<Explanation>(`/api/opportunities/${opportunityId}/explain`),
    onError: (e) => {
      if (e instanceof ApiError && (e.status === 404 || e.status === 405 || e.status === 501)) setUnavailable(true);
    },
  });
  if (unavailable) return null;
  return (
    <div>
      {!m.data && (
        <Button variant="secondary" size="sm" icon={Sparkles} loading={m.isPending} onClick={() => m.mutate()}>
          {m.isPending ? "Explaining…" : "Explain this with AI"}
        </Button>
      )}
      {m.error && !unavailable && (
        <p className="mt-2 text-danger" role="alert">
          Couldn't get an explanation. {errorMessage(m.error)}
        </p>
      )}
      {m.data && (
        <div className="rounded-lg border border-sage bg-surface p-3" aria-live="polite">
          <div className="flex items-center gap-1.5 text-xs font-medium text-forest">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            {m.data.source === "ai" ? AI_WRITTEN_LABEL : "Summary from the evidence"}
          </div>
          {m.data.source === "ai" && m.data.model && <p className="mt-0.5 text-xs text-ink-muted">Model: {modelName(m.data.model)}</p>}
          <p className="mt-1.5 whitespace-pre-line text-ink">{m.data.text}</p>
        </div>
      )}
    </div>
  );
}

/** Which drawn page version shows the proposed change, for the sample store's page fixes. */
function previewFor(o: OpportunityDto): "ingredients" | "delivery" | null {
  const t = `${o.title} ${o.suggestion ?? ""}`.toLowerCase();
  if (t.includes("ingredient")) return "ingredients";
  if (t.includes("delivery")) return "delivery";
  return null;
}

/**
 * One opportunity in one place: the problem, what shoppers did, what they said,
 * First Five's reading of it, the recommended action, the proposed change and
 * where its experiment stands. Observation, shopper words and interpretation are labelled apart.
 */
export function OpportunityDetail({ project }: { project: ProjectDetail }) {
  const { opportunityId } = useParams();
  const qc = useQueryClient();
  const key = ["opportunities", project.id];
  const q = useQuery({ queryKey: key, queryFn: () => api<{ opportunities: OpportunityDto[] }>(`/api/projects/${project.id}/opportunities`) });
  const update = useMutation({
    mutationFn: (body: Partial<Pick<OpportunityDto, "status" | "action">>) => patch<OpportunityDto>(`/api/opportunities/${opportunityId}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  const o = q.data!.opportunities.find((x) => x.id === opportunityId);
  const back = (
    <Link to={`/app/websites/${project.id}/opportunities`} className="text-sm font-medium text-growth-ink hover:underline">
      ← All opportunities
    </Link>
  );
  if (!o) return <EmptyState icon={Lightbulb} title="Opportunity not found" description="It may have been removed or the sample store was reset." action={back} />;
  const label = ACTION_LABELS[o.action];
  const preview = o.action === "improve_page" ? previewFor(o) : null;
  const section = "rounded-xl border border-line bg-surface p-5";
  const kicker = "text-xs font-semibold uppercase tracking-wide";
  return (
    <div className="space-y-5">
      {back}
      {project.isSample && <SampleDataNote />}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={o.status === "fixed" ? "success" : o.status === "testing" ? "accent" : "neutral"}>{STATUS_LABEL[o.status]}</Pill>
          <span className="text-sm text-ink-soft">{EVIDENCE_LABEL[o.evidenceStrength]}</span>
        </div>
        <h2 className="mt-2 text-2xl font-semibold text-ink">{o.title}</h2>
        <p className="mt-1 max-w-3xl text-ink-soft">{o.problem}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className={section} aria-labelledby="obs">
          <h3 id="obs" className={clsx(kicker, "text-ink-muted")}>What shoppers did · observed</h3>
          <p className="mt-2 text-lg font-semibold text-amber-ink">{evidenceCount(o, project.isSample)}</p>
          {o.step && <p className="mt-1 text-sm text-ink-soft">Where it happened: {o.step}</p>}
          {o.supportingSessions.length > 0 && o.studyId && (
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              {o.supportingSessions.slice(0, 6).map((s) => (
                <Link key={s.id} to={`/app/tests/${o.studyId}/participants/${s.id}`} className="rounded-md border border-line px-2 py-1 text-ink hover:border-accent">
                  {s.label}
                </Link>
              ))}
              {o.supportingSessions.length > 6 && <span className="self-center text-ink-muted">and {o.supportingSessions.length - 6} more</span>}
            </div>
          )}
        </section>
        <section className={section} aria-labelledby="said">
          <h3 id="said" className={clsx(kicker, "text-coral-ink")}>What shoppers said · their words</h3>
          {o.quotes.length > 0 ? (
            <ul className="mt-2 space-y-2 text-sm">
              {o.quotes.slice(0, 4).map((x) => (
                <li key={x.responseId} className="text-ink">
                  “{x.text}”
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">No shopper answers are linked to this yet.</p>
          )}
        </section>
        <section className={section} aria-labelledby="interp">
          <h3 id="interp" className={clsx(kicker, "text-forest")}>First Five's interpretation</h3>
          <p className="mt-2 text-sm text-ink">
            {label.finding}. {label.detail}
          </p>
          <div className="mt-3 text-sm">
            <ExplainWithAi opportunityId={o.id} />
          </div>
        </section>
      </div>

      <section className={section} aria-labelledby="rec">
        <h3 id="rec" className={clsx(kicker, "text-ink-muted")}>Recommended action</h3>
        <p className="mt-1 text-lg font-semibold text-ink">{label.action}</p>
        {o.suggestion && <p className="mt-1 text-ink-soft">{o.suggestion}</p>}
        {preview && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-medium text-ink-soft">Current page</p>
              <ProductPageMock variant="original" />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-ink-soft">Proposed improvement</p>
              <ProductPageMock variant={preview} highlight />
            </div>
          </div>
        )}
        {o.action !== "improve_page" && <p className="mt-2 text-sm text-ink-soft">{NEXT_STEP[o.action]}</p>}
      </section>

      <section className={section} aria-labelledby="exp">
        <h3 id="exp" className={clsx(kicker, "text-ink-muted")}>Experiment</h3>
        {o.experiments.length > 0 ? (
          <ul className="mt-2 space-y-1">
            {o.experiments.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-2">
                <Link to={`/app/websites/${project.id}/experiments/${e.id}`} className="font-medium text-growth-ink underline-offset-2 hover:underline">
                  {e.name}
                </Link>
                {e.outcome ? <Pill tone={OUTCOME_TONE[e.outcome]}>{e.outcome[0]!.toUpperCase() + e.outcome.slice(1)}</Pill> : <Pill>Waiting for results</Pill>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">No experiment yet.</p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          {o.action === "improve_page" && o.experiments.length === 0 && (
            <LinkButton to={`/app/websites/${project.id}/experiments/new?opportunity=${o.id}`} icon={FlaskConical} size="sm">
              Design an experiment
            </LinkButton>
          )}
          <label className="inline-flex items-center gap-2 text-ink-soft">
            Status
            <select
              className="rounded-md border border-line bg-surface px-1.5 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              value={o.status}
              onChange={(e) => update.mutate({ status: e.target.value as OpportunityStatusValue })}
            >
              {(Object.keys(STATUS_LABEL) as OpportunityStatusValue[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
    </div>
  );
}
