import clsx from "clsx";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import type { ReactNode } from "react";

/** The 105-second product demo (unlisted on YouTube); VITE_DEMO_VIDEO_URL overrides it. vercel.json's CSP allows this host in frame-src. */
export const DEMO_VIDEO_URL: string | undefined = import.meta.env.VITE_DEMO_VIDEO_URL || "https://www.youtube-nocookie.com/embed/oRaEJBMUy5I";
export const DEMO_VIDEO_WATCH_URL = "https://youtu.be/oRaEJBMUy5I";

export function Section({
  id,
  eyebrow,
  title,
  children,
  intro,
  tone = "ivory",
  className,
}: {
  id?: string;
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
  tone?: "ivory" | "white" | "forest";
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      className={clsx(
        "scroll-mt-20 px-4 py-20 sm:px-8 sm:py-28",
        tone === "white" && "bg-surface",
        tone === "ivory" && "bg-ivory",
        tone === "forest" && "bg-forest text-ivory",
        className,
      )}
    >
      <div className="mx-auto max-w-[1180px]">
        <div className="max-w-2xl">
          {eyebrow && <p className={clsx("mb-3 text-[13px] font-semibold uppercase tracking-[0.14em]", tone === "forest" ? "text-sage" : "text-growth-ink")}>{eyebrow}</p>}
          <h2 id={id ? `${id}-title` : undefined} className={clsx("text-[30px] font-semibold leading-[1.15] tracking-tight sm:text-[40px]", tone === "forest" ? "text-ivory" : "text-forest")}>
            {title}
          </h2>
          {intro && <p className={clsx("mt-4 text-[17px] leading-relaxed", tone === "forest" ? "text-sage" : "text-ink-soft")}>{intro}</p>}
        </div>
        {children && <div className="mt-12">{children}</div>}
      </div>
    </section>
  );
}

/** Small honest label for illustrative, sample or simulated content. */
export function Tag({ children, tone = "sample" }: { children: ReactNode; tone?: "sample" | "planned" | "live" }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
        tone === "sample" && "bg-amber-soft text-amber-ink",
        tone === "planned" && "bg-sage-soft text-ink-soft",
        tone === "live" && "bg-mint text-growth-ink",
      )}
    >
      {children}
    </span>
  );
}

const ctl =
  "inline-flex h-9 w-9 items-center justify-center rounded-full border border-sage bg-surface text-forest hover:bg-sage-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40";

export function StoryControls({
  label,
  step,
  total,
  playing,
  play,
  pause,
  next,
  prev,
  replay,
  className,
}: {
  label: string;
  step: number;
  total: number;
  playing: boolean;
  play: () => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  replay: () => void;
  className?: string;
}) {
  return (
    <div className={clsx("flex items-center gap-2", className)} role="group" aria-label={`${label} controls`}>
      <button type="button" className={ctl} onClick={prev} disabled={step === 0} aria-label="Previous step">
        <SkipBack className="h-4 w-4" aria-hidden />
      </button>
      {playing ? (
        <button type="button" className={ctl} onClick={pause} aria-label="Pause">
          <Pause className="h-4 w-4" aria-hidden />
        </button>
      ) : (
        <button type="button" className={ctl} onClick={play} aria-label="Play">
          <Play className="h-4 w-4" aria-hidden />
        </button>
      )}
      <button type="button" className={ctl} onClick={next} disabled={step >= total - 1} aria-label="Next step">
        <SkipForward className="h-4 w-4" aria-hidden />
      </button>
      <button type="button" className={ctl} onClick={replay} aria-label="Replay">
        <RotateCcw className="h-4 w-4" aria-hidden />
      </button>
      <span className="ml-1 text-[13px] tabular-nums text-ink-muted" aria-live="polite">
        Step {step + 1} of {total}
      </span>
    </div>
  );
}
