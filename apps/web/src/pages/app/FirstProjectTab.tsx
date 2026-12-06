import type { ProjectSummary } from "@firstfive/shared";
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

/** Shopper journeys: the list of followed shopper visits on the store (the sample store first). */
export function ShopperJourneysRedirect() {
  const { q, target } = useFirstProject();
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  return <Navigate to={target ? `/app/websites/${target.id}/tests` : "/app/websites"} replace />;
}
