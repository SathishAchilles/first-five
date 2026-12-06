import type { OpportunityDto, OpportunityRatingValue, OpportunityStatusValue, ProjectDetail } from "@firstfive/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { ChevronDown, FlaskConical, Lightbulb, Plus } from "lucide-react";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { SampleDataNote } from "../../components/demo";
import { Alert, Button, Card, CardHeader, EmptyState, ErrorState, Field, Input, LinkButton, Pill, Spinner } from "../../components/ui";
import { api, errorMessage, fieldErrors, patch, post } from "../../lib/api";
import { usePrefersReducedMotion } from "../../lib/motion";

const RATINGS: OpportunityRatingValue[] = ["low", "medium", "high"];
const STATUS_LABEL: Record<OpportunityStatusValue, string> = { open: "Open", planned: "Planned", testing: "Testing", fixed: "Fixed", dismissed: "Dismissed" };
const EVIDENCE_LABEL = { supported: "Strong evidence", limited: "Some evidence", inconclusive: "Weak evidence" } as const;
const OUTCOME_TONE = { positive: "success", negative: "danger", inconclusive: "neutral" } as const;

export function OpportunitiesTab({ project }: { project: ProjectDetail }) {
  const qc = useQueryClient();
  const key = ["opportunities", project.id];
  const q = useQuery({ queryKey: key, queryFn: () => api<{ opportunities: OpportunityDto[] }>(`/api/projects/${project.id}/opportunities`) });
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<Pick<OpportunityDto, "impact" | "effort" | "status">> }) => patch<OpportunityDto>(`/api/opportunities/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
  const listRef = useFlip(q.data?.opportunities.map((o) => o.id).join(",") ?? "");

  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  const items = q.data!.opportunities;

  return (
    <div className="space-y-6">
      {project.isSample && <SampleDataNote />}
      <Card>
        <CardHeader
          title="What to fix first"
          description="Ranked by how many sessions are affected, the likely impact on buying, how much effort it takes and how strong the evidence is. First Five doesn't estimate revenue for these."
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
          <ol ref={listRef} className="divide-y divide-line">
            {items.map((o) => {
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
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        <span className="font-medium text-amber-ink">
                          {o.affectedCount} of {o.totalSessions} sessions
                        </span>
                        <span className="text-ink-soft">{EVIDENCE_LABEL[o.evidenceStrength]}</span>
                        <RatingSelect label="Impact" value={o.impact} onChange={(v) => update.mutate({ id: o.id, body: { impact: v } })} />
                        <RatingSelect label="Effort" value={o.effort} onChange={(v) => update.mutate({ id: o.id, body: { effort: v } })} />
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:justify-end">
                      <span className="text-sm text-ink-muted">
                        Priority <span className="font-semibold tabular-nums text-ink">{o.priority.score}</span>
                      </span>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-growth-ink hover:bg-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        aria-expanded={expanded}
                        aria-controls={`opp-${o.id}`}
                        onClick={() => setOpen(expanded ? null : o.id)}
                      >
                        Why this rank <ChevronDown className={clsx("h-4 w-4 transition-transform", expanded && "rotate-180")} aria-hidden />
                      </button>
                    </div>
                  </div>
                  {expanded && <Details o={o} projectId={project.id} onStatus={(status) => update.mutate({ id: o.id, body: { status } })} />}
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </div>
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

function Details({ o, projectId, onStatus }: { o: OpportunityDto; projectId: string; onStatus: (s: OpportunityStatusValue) => void }) {
  const p = o.priority;
  return (
    <div id={`opp-${o.id}`} className="space-y-4 border-t border-line bg-ivory px-5 py-4 text-sm sm:px-6">
      <div>
        <h4 className="font-semibold text-ink">How the priority is worked out</h4>
        <p className="mt-1 text-ink-soft">
          Reach {p.reachPct}% ({o.affectedCount} of {o.totalSessions} sessions) × impact {p.impactWeight} × evidence {p.evidenceWeight} ÷ effort {p.effortWeight} ={" "}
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
          <h4 className="font-semibold text-ink">Supporting sessions</h4>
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
        <LinkButton to={`/app/websites/${projectId}/experiments/new?opportunity=${o.id}`} icon={FlaskConical} size="sm">
          Design an experiment
        </LinkButton>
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

/** Animates rows to their new place when the order changes (FLIP); does nothing under reduced motion. */
function useFlip(orderKey: string) {
  const ref = useRef<HTMLOListElement>(null);
  const last = useRef(new Map<string, number>());
  const reduced = usePrefersReducedMotion();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rows = [...el.querySelectorAll<HTMLElement>("[data-flip-id]")];
    const next = new Map(rows.map((r) => [r.dataset.flipId!, r.getBoundingClientRect().top]));
    if (!reduced) {
      for (const r of rows) {
        const before = last.current.get(r.dataset.flipId!);
        const after = next.get(r.dataset.flipId!)!;
        if (before === undefined || before === after) continue;
        r.animate([{ transform: `translateY(${before - after}px)` }, { transform: "translateY(0)" }], { duration: 380, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" });
      }
    }
    last.current = next;
  }, [orderKey, reduced]);
  return ref;
}
