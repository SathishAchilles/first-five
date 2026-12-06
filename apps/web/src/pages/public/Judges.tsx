import { ArrowRight, Compass, ExternalLink, MonitorPlay, MousePointerClick } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { buttonClass } from "../../components/ui";
import { DEMO_VIDEO_URL, DEMO_VIDEO_WATCH_URL } from "./landing/kit";

const REPO_URL: string | undefined = import.meta.env.VITE_REPO_URL || undefined;
const DECK_URL: string | undefined = import.meta.env.VITE_DECK_URL || undefined;

function Option({ id, icon: Icon, title, children, action }: { id?: string; icon: typeof Compass; title: string; children: ReactNode; action: ReactNode }) {
  return (
    <article id={id} aria-labelledby={id ? `${id}-title` : undefined} className="flex min-w-0 scroll-mt-24 flex-col rounded-2xl border border-sage bg-surface p-6 shadow-card">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint text-forest">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <h2 id={id ? `${id}-title` : undefined} className="mt-4 text-xl font-semibold text-forest">
        {title}
      </h2>
      <div className="mt-2 flex-1 text-[15px] leading-relaxed text-ink-soft">{children}</div>
      <div className="mt-6">{action}</div>
    </article>
  );
}

/** For hackathon judges: three ways in, with no account or setup. */
export function JudgesPage() {
  useEffect(() => {
    document.title = "For judges | First Five, conversion optimisation for ecommerce";
  }, []);
  return (
    <div className="bg-ivory px-4 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-[1180px]">
        <div className="max-w-2xl">
          <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.14em] text-growth-ink">For judges</p>
          <h1 className="text-[34px] font-semibold leading-[1.1] tracking-tight text-forest sm:text-[48px]">See what First Five can do.</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">Take a guided tour or explore the product yourself. No account or setup needed.</p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          <Option
            id="video"
            icon={MonitorPlay}
            title="Watch the product demo"
            action={
              DEMO_VIDEO_URL ? null : (
                <Link to="/tour" className={buttonClass("secondary", "md")}>
                  Take the guided tour instead
                </Link>
              )
            }
          >
            {DEMO_VIDEO_URL ? (
              <>
                <p>A short walkthrough of the product from first click to experiment results.</p>
                <div className="mt-4 aspect-video overflow-hidden rounded-xl border border-line bg-forest">
                  <iframe
                    src={DEMO_VIDEO_URL}
                    title="First Five product demo"
                    className="h-full w-full"
                    loading="lazy"
                    allow="encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
                <a
                  href={DEMO_VIDEO_WATCH_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-growth-ink underline-offset-2 hover:underline"
                >
                  Watch on YouTube <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              </>
            ) : (
              <>
                <p className="inline-flex rounded-full bg-amber-soft px-2.5 py-0.5 text-[12px] font-semibold text-amber-ink">Video coming soon</p>
                <p className="mt-2">The recorded demo isn't ready yet. The guided tour shows the same story on the real product.</p>
              </>
            )}
          </Option>

          <Option
            icon={Compass}
            title="Take the guided tour"
            action={
              <Link to="/tour" className={buttonClass("primary", "md")}>
                Start the guided tour <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            }
          >
            <p>Eight short stages on a sample store, from where shoppers come from to what to fix and how to test it. It takes about three to five minutes.</p>
          </Option>

          <Option
            icon={MousePointerClick}
            title="Explore the actual product"
            action={
              <Link to="/app" className={buttonClass("secondary", "md")}>
                Open the app <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            }
          >
            <p>Open the full app with your own copy of the Skin & Co. sample store. Change anything you like. It's yours and nobody else sees it.</p>
          </Option>
        </div>

        {(REPO_URL || DECK_URL) && (
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
            {REPO_URL && (
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="font-semibold text-growth-ink underline-offset-2 hover:underline">
                Source code
              </a>
            )}
            {DECK_URL && (
              <a href={DECK_URL} target="_blank" rel="noreferrer" className="font-semibold text-growth-ink underline-offset-2 hover:underline">
                Presentation deck
              </a>
            )}
          </div>
        )}

        <p className="mt-10 text-sm text-ink-muted">Skin & Co. is a fictional store. Its data, feedback and experiment results are samples made for the demo.</p>
      </div>
    </div>
  );
}
