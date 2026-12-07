import { ArrowRight, ExternalLink } from "lucide-react";
import { useEffect } from "react";
import { Link, Navigate } from "react-router-dom";
import { Logo } from "../../components/layouts";
import { DECK_URL, DEMO_VIDEO_WATCH_URL } from "./landing/kit";

export const SOURCE_URL = "https://github.com/SathishAchilles/first-five/tree/feat/ecommerce-landing-guest-demo";

/** Old judge links land on the entry page. */
export function JudgeRedirect() {
  return <Navigate to="/judge" replace />;
}

/** For judges: one compact entry point. The demo and the product do the explaining. */
export function JudgePage() {
  useEffect(() => {
    document.title = "For judges | First Five";
  }, []);
  const material = "inline-flex items-center gap-1.5 rounded-md text-[15px] font-medium text-forest underline decoration-sage underline-offset-4 hover:decoration-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="mx-auto flex w-full max-w-[1080px] items-center justify-between px-4 py-5 sm:px-8">
        <Logo />
        <span className="text-[14px] text-ink-muted">The Builders</span>
      </header>
      <main className="mx-auto w-full max-w-[1080px] flex-1 px-4 pb-10 pt-4 sm:px-8 sm:pt-8">
        <h1 className="text-[44px] font-semibold leading-[1.02] tracking-[-0.04em] text-obsidian sm:text-[60px]">Experience First Five.</h1>
        <p className="mt-3 text-[20px] text-forest">More sales. Less guesswork.</p>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <section className="rounded-2xl bg-obsidian p-7 text-ivory sm:p-9" aria-labelledby="demo-title">
            <h2 id="demo-title" className="text-[26px] font-semibold leading-tight tracking-[-0.02em] [text-wrap:balance] sm:text-[32px]">
              See how one shopper's feedback can change an online store.
            </h2>
            <p className="mt-3 text-[17px] text-sage">Experience both sides of the product in one short interactive demo.</p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                to="/tour"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-growth px-6 text-[15px] font-semibold text-obsidian hover:bg-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-growth focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian"
              >
                Start interactive demo <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <span className="text-[14px] text-slate">No login required.</span>
            </div>
          </section>

          <section className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-7" aria-labelledby="product-title">
            <div>
              <h2 id="product-title" className="text-[22px] font-semibold text-obsidian">
                Explore the actual product
              </h2>
              <p className="mt-2 text-[16px] text-ink-soft">Go directly to the application.</p>
            </div>
            <Link to="/app" className="mt-6 inline-flex items-center gap-2 text-[15px] font-semibold text-forest hover:text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              Open First Five <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </section>
        </div>

        <nav aria-label="Submission materials" className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-line pt-6">
          <span className="text-[14px] text-ink-muted">Submission materials</span>
          <a href={DECK_URL} target="_blank" rel="noreferrer" className={material}>
            Pitch deck <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
          <a href={DEMO_VIDEO_WATCH_URL} target="_blank" rel="noreferrer" className={material}>
            Product video <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
          <a href={SOURCE_URL} target="_blank" rel="noreferrer" className={material}>
            Source code <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        </nav>
      </main>
      <footer className="mx-auto w-full max-w-[1080px] px-4 py-5 text-[13px] text-ink-muted sm:px-8">Hasmitha Rangaswamy &amp; Sathish Babu</footer>
    </div>
  );
}
