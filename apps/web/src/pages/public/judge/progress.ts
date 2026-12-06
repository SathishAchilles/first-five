import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

export const JUDGE_STEPS = [
  { key: "velora", short: "Meet VELORA", name: "Meet VELORA", hint: "Pick a question the owner can't answer yet." },
  { key: "channels", short: "Sources", name: "Where shoppers come from", hint: "Switch between the three shoppers to compare where they came from." },
  { key: "behaviour", short: "Behaviour", name: "What shoppers do", hint: "Select each event to inspect it. Struggles are marked." },
  { key: "feedback", short: "Feedback", name: "What shoppers tell us", hint: "Show the question on the page, then answer it yourself." },
  { key: "problem", short: "The problem", name: "Find the problem", hint: "Pick a finding to see which action First Five recommends." },
  { key: "improve", short: "Improve", name: "Improve the shopping experience", hint: "Compare the two pages, then create and approve the experiment." },
  { key: "test", short: "Test", name: "Test and review", hint: "Read the results, then choose what you would do next." },
  { key: "explore", short: "Explore", name: "Explore First Five", hint: "Open the product, the deck or the video." },
] as const;

export const JUDGE_STEP_COUNT = JUDGE_STEPS.length;

export interface JudgeProgress {
  /** 1-based step number. */
  step: number;
  /** Experiment the judge created in step 6. */
  experimentId?: string;
}

const keyFor = (userId: string) => `ff:judge:v1:${userId}`;
const validStep = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= JUDGE_STEP_COUNT;

/** Forget the saved walkthrough (step, experiment and anything else kept for this visitor). */
export function clearJudgeProgress(userId: string) {
  try {
    window.localStorage.removeItem(keyFor(userId));
  } catch {
    // Nothing saved, nothing to clear.
  }
}

function load(userId: string): JudgeProgress {
  try {
    const raw = window.localStorage.getItem(keyFor(userId));
    if (!raw) return { step: 1 };
    const p = JSON.parse(raw) as JudgeProgress;
    return { step: validStep(p.step) ? p.step : 1, experimentId: typeof p.experimentId === "string" ? p.experimentId : undefined };
  } catch {
    return { step: 1 };
  }
}

/**
 * Walkthrough progress. The step lives in the URL (?step=N) so a link or a refresh lands on the same
 * step; it is also kept in this browser so coming back to /judge resumes. Storage can be missing
 * (private mode), so every access is guarded.
 */
export function useJudgeProgress(userId: string) {
  const [params, setParams] = useSearchParams();
  const [progress, setProgress] = useState<JudgeProgress>(() => {
    const saved = load(userId);
    const fromUrl = Number(params.get("step"));
    return validStep(fromUrl) ? { ...saved, step: fromUrl } : saved;
  });

  // Back and forward buttons change the URL; follow them.
  const urlStep = Number(params.get("step"));
  useEffect(() => {
    if (validStep(urlStep) && urlStep !== progress.step) setProgress((p) => ({ ...p, step: urlStep }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlStep]);

  useEffect(() => {
    try {
      window.localStorage.setItem(keyFor(userId), JSON.stringify(progress));
    } catch {
      // Progress just won't survive a refresh without the URL.
    }
    if (params.get("step") !== String(progress.step)) {
      const next = new URLSearchParams(params);
      next.set("step", String(progress.step));
      setParams(next, { replace: urlStep === 0 || !validStep(urlStep) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, progress]);

  const update = useCallback((patch: Partial<JudgeProgress>) => setProgress((p) => ({ ...p, ...patch })), []);
  return { progress, update };
}
