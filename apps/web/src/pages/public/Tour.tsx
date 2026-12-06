import type { MeResponse, ProjectDetail, ProjectSummary, ReportSummary, StudySummary } from "@firstfive/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { ArrowLeft, ArrowRight, LogOut, MousePointerClick, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../../components/layouts";
import { SerumBottle } from "../../components/storefront";
import { Button, ErrorState, LinkButton, buttonClass } from "../../components/ui";
import { api, ApiError, errorMessage, post } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { TOUR_STAGES, TOUR_STAGE_COUNT, useTourProgress } from "./tour/progress";
import {
  BusinessStage,
  ChannelsStage,
  ClosingStage,
  ExperimentStage,
  JourneyStage,
  OpportunitiesStage,
  ProblemsStage,
  ResultsStage,
  featuredSession,
  useReport,
  type TourData,
} from "./tour/stages";

/** Guided tour of the visitor's own demo workspace. Starts a no-login demo store when there is no session. */
export function TourPage() {
  const { me, loading } = useAuth();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    document.title = "Guided tour | First Five, conversion optimisation for ecommerce";
  }, []);

  const start = async () => {
    setError(null);
    try {
      await post("/api/demo/session");
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
      await qc.invalidateQueries({ queryKey: ["me"] });
    } catch (err) {
      if (err instanceof ApiError && err.code === "rate_limited") setError("Lots of demo stores were opened from your network in the last hour. Please try again a little later.");
      else setError(errorMessage(err));
    }
  };

  useEffect(() => {
    if (loading || me || started.current) return;
    started.current = true;
    void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, me]);

  if (me) return <TourWorkspace me={me} />;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 text-center">
      <Logo className="mb-10" />
      <SerumBottle className="h-28 w-auto motion-safe:animate-pulse" label={false} />
      {error ? (
        <div className="mt-6 max-w-sm" role="alert">
          <p className="text-ink">{error}</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button onClick={() => void start()}>Try again</Button>
            <Link to="/" className="inline-flex items-center px-3 text-sm font-medium text-growth-ink hover:underline">
              Back to home
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6" role="status" aria-live="polite">
          <p className="text-lg font-semibold text-forest">Preparing your guided tour</p>
          <p className="mt-1 text-sm text-ink-muted">Skin & Co. is a sample store. All its data is fictional. No sign-up needed.</p>
        </div>
      )}
    </main>
  );
}

function TourWorkspace({ me }: { me: MeResponse }) {
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => api<{ projects: ProjectSummary[] }>("/api/projects") });
  const sample = projects.data?.projects.find((p) => p.isSample);
  const project = useQuery({ queryKey: ["project", sample?.id], queryFn: () => api<ProjectDetail>(`/api/projects/${sample!.id}`), enabled: Boolean(sample) });
  const studies = useQuery({
    queryKey: ["project-studies", sample?.id],
    queryFn: () => api<{ studies: StudySummary[] }>(`/api/projects/${sample!.id}/studies`),
    enabled: Boolean(sample),
  });
  const reports = useQuery({ queryKey: ["reports"], queryFn: () => api<{ reports: ReportSummary[] }>("/api/reports"), enabled: Boolean(sample) });

  const failed = projects.error ?? project.error ?? studies.error ?? reports.error;
  if (failed) return <Centered><ErrorState message={errorMessage(failed)} onRetry={() => void projects.refetch()} /></Centered>;
  if (projects.data && !sample) {
    return (
      <Centered>
        <h1 className="text-xl font-semibold text-forest">The guided tour runs on the Skin & Co. demo store</h1>
        <p className="mt-2 max-w-md text-ink-soft">
          {me.user.isGuest
            ? "Your demo store isn't available any more. Open a fresh one to take the tour."
            : "You're signed in to a builder account without the demo store. Sign out, then open the demo store to take the tour."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <LinkButton to="/demo?next=/tour">Open the demo store</LinkButton>
          <LinkButton to="/app" variant="secondary">
            Go to the app
          </LinkButton>
        </div>
      </Centered>
    );
  }
  if (!project.data || !studies.data || !reports.data) {
    return (
      <Centered>
        <p role="status" className="text-ink-muted">
          Loading your demo store
        </p>
      </Centered>
    );
  }
  const study = studies.data.studies[0] ?? null;
  const report = study ? reports.data.reports.find((r) => r.studyId === study.id) ?? null : null;
  return <TourShell userId={me.user.id} project={project.data} studyId={study?.id ?? null} reportId={report?.id ?? null} />;
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 text-center">
      <Logo className="mb-8" />
      {children}
    </main>
  );
}

function TourShell({ userId, project, studyId, reportId }: { userId: string; project: ProjectDetail; studyId: string | null; reportId: string | null }) {
  const { progress, update } = useTourProgress(userId);
  const stage = progress.stage;
  const meta = TOUR_STAGES[stage - 1]!;
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const report = useReport(reportId);
  const session = featuredSession(report.data);

  const go = (n: number) => update({ stage: Math.min(TOUR_STAGE_COUNT, Math.max(1, n)) });
  const restart = () => update({ stage: 1 });

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [stage]);

  const base = `/app/websites/${project.id}`;
  const exitTo = [
    base,
    `${base}/acquisition`,
    studyId ? (session ? `/app/tests/${studyId}/participants/${session.id}` : `/app/tests/${studyId}/participants`) : "/app/tests",
    reportId ? `/app/reports/${reportId}` : "/app/reports",
    `${base}/opportunities`,
    progress.experimentId ? `${base}/experiments/${progress.experimentId}` : `${base}/experiments`,
    `${base}/experiments`,
    "/app",
  ][stage - 1]!;

  const data: TourData = { project, studyId, reportId, progress, update };

  return (
    <div className="min-h-screen bg-ivory">
      <a href="#tour-stage" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        Skip to the stage
      </a>
      <header className="sticky top-0 z-30 border-b border-sage/60 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-4 sm:px-6">
          <Logo size="sm" />
          <span className="hidden text-sm font-semibold text-ink-soft sm:inline">Guided tour</span>
          <Link to={exitTo} className={buttonClass("primary", "sm", "ml-auto")}>
            <LogOut className="h-4 w-4" aria-hidden />
            Exit to app
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1240px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10 lg:py-10">
        <nav aria-label="Tour stages" className="min-w-0">
          {/* Small screens: numbered steps. Large screens: the full list. */}
          <ol className="grid grid-cols-8 gap-1 lg:hidden">
            {TOUR_STAGES.map((s, i) => (
              <li key={s.key}>
                <button
                  type="button"
                  onClick={() => go(i + 1)}
                  aria-label={`Stage ${i + 1}: ${s.name}`}
                  aria-current={stage === i + 1 ? "step" : undefined}
                  className={clsx(
                    "flex h-9 w-full items-center justify-center rounded-md text-sm font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    stage === i + 1 ? "bg-forest text-white" : i + 1 < stage ? "bg-sage text-forest" : "bg-sage-soft text-ink-soft",
                  )}
                >
                  {i + 1}
                </button>
              </li>
            ))}
          </ol>
          <ol className="hidden space-y-1 lg:block">
            {TOUR_STAGES.map((s, i) => (
              <li key={s.key}>
                <button
                  type="button"
                  onClick={() => go(i + 1)}
                  aria-label={`Stage ${i + 1}: ${s.name}`}
                  aria-current={stage === i + 1 ? "step" : undefined}
                  className={clsx(
                    "flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    stage === i + 1 ? "bg-forest text-white" : "text-ink hover:bg-sage-soft",
                  )}
                >
                  <span
                    className={clsx(
                      "mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                      stage === i + 1 ? "bg-white text-forest" : i + 1 < stage ? "bg-growth text-white" : "bg-sage-soft text-ink-soft",
                    )}
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <span className="font-medium">{s.name}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex items-center justify-between gap-2 lg:mt-6">
            <div className="h-1.5 flex-1 rounded-full bg-sage-soft lg:hidden" aria-hidden>
              <div className="h-1.5 rounded-full bg-growth" style={{ width: `${(stage / TOUR_STAGE_COUNT) * 100}%` }} />
            </div>
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={restart}>
              Restart tour
            </Button>
          </div>
        </nav>

        <main id="tour-stage" className="min-w-0">
          <p className="text-sm font-semibold text-growth-ink">
            Stage {stage} of {TOUR_STAGE_COUNT}
          </p>
          <h1 ref={heading} tabIndex={-1} className="mt-1 text-2xl font-semibold tracking-tight text-forest focus:outline-none sm:text-3xl">
            {meta.name}
          </h1>
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-sage bg-surface px-3 py-2 text-sm text-ink" data-testid="tour-hint">
            <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0 text-growth-ink" aria-hidden />
            <span>{meta.hint}</span>
          </p>

          <div className="mt-6 min-w-0">
            {stage === 1 && <BusinessStage />}
            {stage === 2 && <ChannelsStage project={project} />}
            {stage === 3 && <JourneyStage reportId={reportId} />}
            {stage === 4 && <ProblemsStage reportId={reportId} studyId={studyId} />}
            {stage === 5 && <OpportunitiesStage data={data} />}
            {stage === 6 && <ExperimentStage data={data} />}
            {stage === 7 && <ResultsStage data={data} />}
            {stage === 8 && <ClosingStage onRestart={restart} />}
          </div>

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-sage/60 pt-5">
            <Button variant="secondary" icon={ArrowLeft} onClick={() => go(stage - 1)} disabled={stage === 1}>
              Previous
            </Button>
            {stage < TOUR_STAGE_COUNT && (
              <Button onClick={() => go(stage + 1)}>
                Next
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
