import type { CustomerFeedbackItem, CustomerFeedbackResponse, ProjectDetail } from "@firstfive/shared";
import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { MessageSquareText } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { SampleDataNote } from "../../components/demo";
import { Card, CardHeader, EmptyState, ErrorState, Pill, Spinner } from "../../components/ui";
import { api, errorMessage } from "../../lib/api";
import { formatDateTime } from "../../lib/format";

type Filter = "all" | CustomerFeedbackItem["kind"];
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "in_task", label: "While shopping" },
  { key: "after_task", label: "After the visit" },
];

/** Every text answer shoppers gave, with where they came from and where they were. */
export function CustomerFeedbackTab({ project }: { project: ProjectDetail }) {
  const q = useQuery({ queryKey: ["feedback", project.id], queryFn: () => api<CustomerFeedbackResponse>(`/api/projects/${project.id}/feedback`) });
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(20);
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  const d = q.data!;
  const items = d.items.filter((i) => filter === "all" || i.kind === filter);
  const count = (k: Filter) => (k === "all" ? d.items.length : d.items.filter((i) => i.kind === k).length);

  return (
    <div className="space-y-6">
      {project.isSample && <SampleDataNote />}
      <Card>
        <CardHeader
          title="Customer feedback"
          description={
            <>
              What shoppers told us. While shopping, First Five asks “{d.inTaskQuestion}” when a shopper seems stuck; after the visit it asks a few short questions. Answering is
              optional, and one answer is a clue, not proof.
            </>
          }
        />
        <div className="flex flex-wrap gap-2 border-b border-line px-5 py-3 sm:px-6" role="group" aria-label="Show answers">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => {
                setFilter(f.key);
                setLimit(20);
              }}
              className={clsx(
                "rounded-full border px-3 py-1 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                filter === f.key ? "border-forest bg-forest text-white" : "border-line text-ink-soft hover:border-forest",
              )}
            >
              {f.label} <span className="tabular-nums opacity-80">{count(f.key)}</span>
            </button>
          ))}
        </div>
        {items.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title="No answers yet"
            description="Answers appear here as shoppers respond during or after their visit."
          />
        ) : (
          <ul className="divide-y divide-line">
            {items.slice(0, limit).map((i) => (
              <li key={i.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_14rem] sm:px-6">
                <div className="min-w-0">
                  <p className="text-ink">“{i.answer}”</p>
                  <p className="mt-1 text-xs text-ink-muted">{i.kind === "in_task" ? "While shopping" : "After the visit"} · {i.question}</p>
                </div>
                <div className="space-y-1 text-sm sm:text-right">
                  <Link to={`/app/tests/${i.studyId}/participants/${i.sessionId}`} className="font-medium text-growth-ink underline-offset-2 hover:underline">
                    {i.participantLabel}
                  </Link>
                  <div className="flex flex-wrap gap-1 sm:justify-end">
                    {i.channel && <Pill>{i.channel}</Pill>}
                    {i.sessionStatus === "completed" ? <Pill tone="success">Finished</Pill> : i.sessionStatus === "dropped" ? <Pill tone="warning">Left</Pill> : null}
                  </div>
                  <div className="text-xs text-ink-muted">
                    {i.step ? `At ${i.step} · ` : ""}
                    {formatDateTime(i.at)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {items.length > limit && (
          <div className="border-t border-line px-5 py-3 sm:px-6">
            <button type="button" className="text-sm font-medium text-growth-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" onClick={() => setLimit((l) => l + 40)}>
              Show more ({items.length - limit} left)
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}
