import { SAMPLE_DATA_LABEL, SIMULATED_RESULTS_LABEL } from "@firstfive/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Info } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError, errorMessage, post } from "../lib/api";
import { useAuth } from "../lib/auth";

/** Inline label for any screen showing the VELORA sample store. */
export function SampleDataNote({ simulated = false }: { simulated?: boolean }) {
  const { me } = useAuth();
  const { pathname } = useLocation();
  // In the app, guests already see the same sentence in the demo banner; the tour and other pages keep it.
  if (!simulated && me?.user.isGuest && pathname.startsWith("/app")) return null;
  return (
    <p className="flex items-start gap-2 rounded-lg border border-sage bg-ivory px-3 py-2 text-sm text-ink-soft" role="note">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
      <span>{simulated ? SIMULATED_RESULTS_LABEL : SAMPLE_DATA_LABEL}</span>
    </p>
  );
}

/** Shown on every app screen in a guest workspace: sample-data label, Reset sample store and the guided walkthrough. */
export function DemoBanner({ onResetting }: { onResetting?: (resetting: boolean) => void }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  const reset = useMutation({
    mutationFn: () => post("/api/demo/reset"),
    onSuccess: async () => {
      setConfirming(false);
      setDone(true);
      // The reset replaces the sample project, so its old id is gone. Take the old pages off screen
      // first, then drop (not refetch) every cached query so nothing asks for the old id again.
      onResetting?.(true);
      navigate("/app");
      await new Promise((r) => setTimeout(r, 0));
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
      onResetting?.(false);
    },
  });
  const resetError = reset.error
    ? reset.error instanceof ApiError && reset.error.status === 429
      ? "Too many resets this hour. Try again later."
      : `The sample store wasn't reset. ${errorMessage(reset.error)}`
    : null;
  return (
    <div className="border-b border-sage bg-ivory" role="region" aria-label="Sample store">
      <div className="mx-auto flex max-w-content flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 text-sm sm:px-6">
        <span className="inline-flex items-center gap-2 font-medium text-forest">
          {SAMPLE_DATA_LABEL}
        </span>
        <span className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1">
          {done && !confirming && <span className="font-medium text-growth-ink" role="status">Sample store reset.</span>}
          {confirming ? (
            <span className="inline-flex flex-wrap items-center gap-2" role="group" aria-label="Confirm reset">
              <span className="text-ink-soft">Undo all your changes?</span>
              <button type="button" className="rounded-md bg-forest px-2.5 py-1 font-medium text-white hover:bg-forest-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" onClick={() => reset.mutate()} disabled={reset.isPending}>
                {reset.isPending ? "Resetting…" : "Yes, reset"}
              </button>
              <button type="button" className="rounded-md px-2 py-1 text-ink-soft hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" onClick={() => { setConfirming(false); reset.reset(); }}>
                Cancel
              </button>
            </span>
          ) : (
            <button type="button" className="rounded-md px-2 py-1 font-medium text-forest hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" onClick={() => { setDone(false); reset.reset(); setConfirming(true); }}>
              Reset sample store
            </button>
          )}
          <Link to="/judge" className="rounded-md px-2 py-1 font-medium text-forest hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Guided walkthrough
          </Link>
        </span>
        {resetError && <p className="w-full text-danger" role="alert">{resetError}</p>}
      </div>
    </div>
  );
}
