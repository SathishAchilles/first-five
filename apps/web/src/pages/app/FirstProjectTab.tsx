import type { ProjectSummary } from "@firstfive/shared";
import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { ErrorState, Spinner } from "../../components/ui";
import { api, errorMessage } from "../../lib/api";

/** Top-level Acquisition / Opportunities / Experiments: open that tab on the store (the sample store first when there is one). */
export function FirstProjectTab({ tab }: { tab: "acquisition" | "opportunities" | "experiments" }) {
  const q = useQuery({ queryKey: ["projects"], queryFn: () => api<{ projects: ProjectSummary[] }>("/api/projects") });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  const projects = q.data!.projects;
  const target = projects.find((p) => p.isSample) ?? projects[0];
  return <Navigate to={target ? `/app/websites/${target.id}/${tab}` : "/app/websites"} replace />;
}
