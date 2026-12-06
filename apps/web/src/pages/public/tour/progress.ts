import { useCallback, useEffect, useState } from "react";

export const TOUR_STAGES = [
  { key: "business", name: "Meet your demo business", hint: "Read about the store, then press Next." },
  { key: "channels", name: "Understand where customers come from", hint: "Switch between the three comparisons to see which channel brings buyers." },
  { key: "journey", name: "Follow a customer journey", hint: "Read the shopper's steps from top to bottom. Each one is marked Observed, The shopper said or Our interpretation." },
  { key: "problems", name: "Discover customer problems", hint: "Pick a problem, then press Show supporting sessions to read what shoppers said." },
  { key: "fix", name: "Decide what to fix", hint: "Press Why this rank on any item, then choose the one you want to test." },
  { key: "experiment", name: "Create an experiment", hint: "Press Create experiment, edit the hypothesis, pick a metric, then press Approve experiment." },
  { key: "results", name: "Understand experiment results", hint: "Compare the three past results. They are simulated, and one of them did not work." },
  { key: "app", name: "Explore the actual application", hint: "Press Explore the actual app to try everything yourself." },
] as const;

export const TOUR_STAGE_COUNT = TOUR_STAGES.length;

export interface TourProgress {
  /** 1-based stage number. */
  stage: number;
  /** Opportunity chosen in stage 5 for stage 6. */
  opportunityId?: string;
  /** Experiment created in stage 6. */
  experimentId?: string;
}

const keyFor = (userId: string) => `ff:tour:v1:${userId}`;

function load(userId: string): TourProgress {
  try {
    const raw = window.localStorage.getItem(keyFor(userId));
    if (!raw) return { stage: 1 };
    const p = JSON.parse(raw) as TourProgress;
    const stage = Number.isInteger(p.stage) && p.stage >= 1 && p.stage <= TOUR_STAGE_COUNT ? p.stage : 1;
    return { stage, opportunityId: typeof p.opportunityId === "string" ? p.opportunityId : undefined, experimentId: typeof p.experimentId === "string" ? p.experimentId : undefined };
  } catch {
    return { stage: 1 };
  }
}

/** Tour progress for one visitor, kept in this browser. Storage can be missing (private mode), so every access is guarded. */
export function useTourProgress(userId: string) {
  const [progress, setProgress] = useState<TourProgress>(() => load(userId));
  useEffect(() => setProgress(load(userId)), [userId]);
  useEffect(() => {
    try {
      window.localStorage.setItem(keyFor(userId), JSON.stringify(progress));
    } catch {
      // Progress just won't survive a refresh.
    }
  }, [userId, progress]);
  const update = useCallback((patch: Partial<TourProgress>) => setProgress((p) => ({ ...p, ...patch })), []);
  return { progress, update };
}
