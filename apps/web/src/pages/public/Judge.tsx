import type { MeResponse, ProjectDetail, ProjectSummary, ReportSummary, StudySummary } from "@firstfive/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Logo } from "../../components/layouts";
import { VeloraProduct } from "../../components/storefront";
import { Button, ErrorState, LinkButton } from "../../components/ui";
import { api, ApiError, errorMessage, post } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { JUDGE_STEPS, JUDGE_STEP_COUNT, useJudgeProgress } from "./judge/progress";
import { ExploreStep, FeedbackStep, ImproveStep, ProblemStep, ShopperBehaviourStep, SourcesStep, TestStep, VeloraStep, type JudgeData } from "./judge/steps";

/** /judges and /tour were the old addresses; keep any ?step=N and #hash. */
export function JudgeRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={`/judge${search}${hash}`} replace />;
}

/** "For judges": a guided walkthrough of First Five on the visitor's own guest workspace. No login. */
export function JudgePage() {
  const { me, loading } = useAuth();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    document.title = "For judges | First Five";
  }, []);

  const start = async () => {
    setError(null);
    try {
      await post("/api/demo/session");
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
      await qc.invalidateQueries({ queryKey: ["me"] });
    } catch (err) {
      if (err instanceof ApiError && err.code === "rate_limited") setError("Lots of demo workspaces were opened from your network in the last hour. Please try again a little later.");
      else setError(errorMessage(err));
    }
  };

  useEffect(() => {
    if (loading || me || started.current) return;
    started.current = true;
    void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, me]);

  if (me) return <JudgeWorkspace me={me} />;
  return (
    <Centered>
      <VeloraProduct className="h-32 w-auto motion-safe:animate-pulse" />
      {error ? (
        <div className="mt-6 max-w-sm" role="alert">
          <p className="text-ink">{error}</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button onClick={() => void start()}>Try again</Button>
            <Link to="/" className="inline-flex items-center px-3 text-sm font-medium text-forest hover:underline">
              Back to home
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6" role="status" aria-live="polite">
          <p className="text-lg font-semibold text-obsidian">Opening the VELORA workspace</p>
          <p className="mt-1 text-sm text-ink-muted">No account needed.</p>
        </div>
      )}
    </Centered>
  );
}

function JudgeWorkspace({ me }: { me: MeResponse }) {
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
  if (failed)
    return (
      <Centered>
        <ErrorState message={errorMessage(failed)} onRetry={() => void projects.refetch()} />
      </Centered>
    );
  if (projects.data && !sample) {
    return (
      <Centered>
        <h1 className="text-xl font-semibold text-obsidian">The walkthrough runs on the VELORA demo workspace</h1>
        <p className="mt-2 max-w-md text-ink-soft">
          {me.user.isGuest
            ? "Your demo workspace isn't available any more. Open a fresh one to continue."
            : "You're signed in to an account without the VELORA workspace. Sign out, then open this page again."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <LinkButton to="/demo?next=/judge">Open the demo workspace</LinkButton>
          <LinkButton to="/app" variant="secondary">
            Explore the product
          </LinkButton>
        </div>
      </Centered>
    );
  }
  if (!project.data || !studies.data || !reports.data) {
    return (
      <Centered>
        <p role="status" className="text-ink-muted">
          Loading the VELORA workspace
        </p>
      </Centered>
    );
  }
  const study = studies.data.studies[0] ?? null;
  const report = study ? reports.data.reports.find((r) => r.studyId === study.id) ?? null : null;
  return <JudgeShell userId={me.user.id} project={project.data} studyId={study?.id ?? null} reportId={report?.id ?? null} />;
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 text-center">
      <Logo className="mb-10" />
      {children}
    </main>
  );
}

function JudgeShell({ userId, project, studyId, reportId }: { userId: string; project: ProjectDetail; studyId: string | null; reportId: string | null }) {
  const { progress, update } = useJudgeProgress(userId);
  const step = progress.step;
  const meta = JUDGE_STEPS[step - 1]!;
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const go = (n: number) => update({ step: Math.min(JUDGE_STEP_COUNT, Math.max(1, n)) });
  const restart = () => update({ step: 1 });

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const data: JudgeData = { project, studyId, reportId, progress, update, go };

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <style>{"@keyframes ff-judge-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}"}</style>
      <a href="#judge-step" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        Skip to the step
      </a>
      <header className="sticky top-0 z-30 border-b border-obsidian/10 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 sm:px-6">
          <Logo size="sm" />
          <span className="hidden h-5 w-px bg-obsidian/15 sm:block" aria-hidden />
          <span className="hidden text-sm font-semibold text-obsidian sm:inline">For judges</span>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={restart}
              aria-label="Start the walkthrough over"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-ink-soft hover:bg-obsidian/5 hover:text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Start over</span>
            </button>
            <Link
              to="/app"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-obsidian px-3.5 text-sm font-semibold text-ivory hover:bg-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              Explore the product
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
        <nav aria-label="Walkthrough steps" className="mx-auto max-w-[1320px] px-4 pb-3 sm:px-6">
          <ol className="grid grid-cols-8 gap-1.5">
            {JUDGE_STEPS.map((s, i) => {
              const n = i + 1;
              const state = n === step ? "current" : n < step ? "done" : "next";
              return (
                <li key={s.key} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => go(n)}
                    aria-label={`Step ${n}: ${s.name}`}
                    aria-current={state === "current" ? "step" : undefined}
                    className="group block w-full rounded-md pt-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span
                      className={clsx(
                        "block h-1 rounded-full transition-colors duration-300",
                        state === "current" ? "bg-forest" : state === "done" ? "bg-growth" : "bg-obsidian/10 group-hover:bg-obsidian/20",
                      )}
                      aria-hidden
                    />
                    <span className={clsx("mt-1.5 hidden truncate text-xs lg:block", state === "current" ? "font-semibold text-obsidian" : "text-ink-muted")}>
                      {n}. {s.short}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      <main id="judge-step" className="mx-auto max-w-[1320px] px-4 pb-32 pt-8 sm:px-6 lg:pt-12">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold tabular-nums text-forest">
            Step {step} of {JUDGE_STEP_COUNT}
          </p>
          <h1 ref={heading} tabIndex={-1} className="mt-2 text-3xl font-semibold tracking-tight text-obsidian [text-wrap:balance] focus:outline-none sm:text-[2.6rem] sm:leading-[1.1]">
            {meta.name}
          </h1>
          <p className="mt-3 text-base text-ink-soft" data-testid="judge-hint">
            {meta.hint}
          </p>
        </div>

        <div key={step} className="mt-8 min-w-0 motion-safe:animate-[ff-judge-in_300ms_ease-out]">
          {step === 1 && <VeloraStep data={data} />}
          {step === 2 && <SourcesStep data={data} />}
          {step === 3 && <ShopperBehaviourStep data={data} />}
          {step === 4 && <FeedbackStep data={data} />}
          {step === 5 && <ProblemStep data={data} />}
          {step === 6 && <ImproveStep data={data} />}
          {step === 7 && <TestStep data={data} />}
          {step === 8 && <ExploreStep onRestart={restart} />}
        </div>
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-obsidian/10 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-6">
          <Button variant="secondary" icon={ArrowLeft} onClick={() => go(step - 1)} disabled={step === 1}>
            Previous
          </Button>
          <span className="hidden text-sm text-ink-muted sm:block">
            {step < JUDGE_STEP_COUNT ? (
              <>
                Next: <span className="font-medium text-obsidian">{JUDGE_STEPS[step]!.name}</span>
              </>
            ) : (
              "You've reached the end"
            )}
          </span>
          {step < JUDGE_STEP_COUNT ? (
            <Button onClick={() => go(step + 1)}>
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          ) : (
            <Button variant="secondary" icon={RotateCcw} onClick={() => go(1)}>
              Back to step 1
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}
