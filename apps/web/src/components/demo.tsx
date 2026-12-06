import { SAMPLE_DATA_LABEL, SIMULATED_RESULTS_LABEL } from "@firstfive/shared";
import { Info } from "lucide-react";

/** Inline label for any screen showing the Skin & Co. sample store. */
export function SampleDataNote({ simulated = false }: { simulated?: boolean }) {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-sage bg-ivory px-3 py-2 text-sm text-ink-soft" role="note">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
      <span>{simulated ? SIMULATED_RESULTS_LABEL : SAMPLE_DATA_LABEL}</span>
    </p>
  );
}
