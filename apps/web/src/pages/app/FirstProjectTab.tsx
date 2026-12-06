import type { ProjectSummary, StudySummary } from "@firstfive/shared";
import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { ErrorState, Spinner } from "../../components/ui";
import { api, errorMessage } from "../../lib/api";

export type WorkspaceTab = "overview" | "acquisition" | "feedback" | "opportunities" | "experiments";

function useFirstProject() {
  const q = useQuery({ queryKey: ["projects"], queryFn: () => api<{ projects: ProjectSummary[] }>("/api/projects") });
  const projects = q.data?.projects ?? [];
  return { q, target: projects.find((p) => p.isSample) ?? projects[0] };
}

/** Top-level workspace sections: open that tab on the store (the sample store first when there is one). */
export function FirstProjectTab({ tab }: { tab: WorkspaceTab }) {
  const { q, target } = useFirstProject();
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  return <Navigate to={target ? `/app/websites/${target.id}/${tab}` : "/app/websites"} replace />;
}

/** Shopper journeys: straight to the sessions when the store has one study, otherwise the study list. */
export function ShopperJourneysRedirect() {
  const { q, target } = useFirstProject();
  const studies = useQuery({
    queryKey: ["project-studies", target?.id],
    queryFn: () => api<{ studies: StudySummary[] }>(`/api/projects/${target!.id}/studies`),
    enabled: Boolean(target),
  });
  if (q.isLoading || (target && studies.isLoading)) return <Spinner />;
  if (q.error || studies.error) return <ErrorState message={errorMessage(q.error ?? studies.error)} onRetry={() => (q.error ? q.refetch() : studies.refetch())} />;
  const list = studies.data?.studies ?? [];
  if (!target) return <Navigate to="/app/websites" replace />;
  return <Navigate to={list.length === 1 ? `/app/tests/${list[0]!.id}/participants` : "/app/tests"} replace />;
}
