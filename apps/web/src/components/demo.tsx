import { SAMPLE_DATA_LABEL, SIMULATED_RESULTS_LABEL } from "@firstfive/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Info } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { errorMessage, post } from "../lib/api";
import { useAuth } from "../lib/auth";

/** Inline label for any screen showing the Skin & Co. sample store. */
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

/** Shown on every app screen in a guest workspace: sample-data label, Reset Demo, tour and builder sign-in. */
export function DemoBanner() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  const reset = useMutation({
    mutationFn: () => post("/api/demo/reset"),
    onSuccess: async () => {
      setConfirming(false);
      setDone(true);
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
      navigate("/app/websites");
    },
  });
  return (
    <div className="border-b border-sage bg-ivory" role="region" aria-label="Demo store">
      <div className="mx-auto flex max-w-content flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 text-sm sm:px-6">
        <span className="inline-flex items-center gap-2 font-medium text-forest">
          <span className="rounded-full bg-amber-soft px-2 py-0.5 text-xs font-semibold text-amber-ink">Demo</span>
          {SAMPLE_DATA_LABEL}
        </span>
        <span className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1">
          {done && !confirming && <span className="text-growth-ink" role="status">Demo reset.</span>}
          {confirming ? (
            <span className="inline-flex items-center gap-2" role="group" aria-label="Confirm reset">
              <span className="text-ink-soft">Undo all your changes?</span>
              <button type="button" className="rounded-md bg-forest px-2.5 py-1 font-medium text-white hover:bg-forest-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" onClick={() => reset.mutate()} disabled={reset.isPending}>
                {reset.isPending ? "Resetting…" : "Yes, reset"}
              </button>
              <button type="button" className="rounded-md px-2 py-1 text-ink-soft hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </span>
          ) : (
            <button type="button" className="rounded-md px-2 py-1 font-medium text-forest hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" onClick={() => { setDone(false); setConfirming(true); }}>
              Reset demo
            </button>
          )}
          <Link to="/tour" className="rounded-md px-2 py-1 font-medium text-forest hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Guided tour
          </Link>
          <Link to="/login" className="rounded-md px-2 py-1 font-medium text-forest hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Builder sign in
          </Link>
        </span>
        {reset.error && <p className="w-full text-danger" role="alert">{errorMessage(reset.error)}</p>}
      </div>
    </div>
  );
}
