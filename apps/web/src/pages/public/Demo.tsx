import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Logo } from "../../components/layouts";
import { SerumBottle } from "../../components/storefront";
import { Button } from "../../components/ui";
import { ApiError, errorMessage, post } from "../../lib/api";
import { useAuth } from "../../lib/auth";

/** Only same-site app paths; anything else falls back to the app home. */
export function safeAppPath(next: string | null, fallback = "/app") {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}

/** Starts (or reuses) a no-login demo workspace, then opens the app. */
export function DemoPage() {
  const { me, loading } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const next = safeAppPath(params.get("next"));
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const start = async () => {
    setError(null);
    try {
      await post("/api/demo/session");
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
      await qc.invalidateQueries({ queryKey: ["me"] });
      navigate(next, { replace: true });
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

  if (!loading && me) return <Navigate to={next} replace />;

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
          <p className="text-lg font-semibold text-forest">Preparing your demo store</p>
          <p className="mt-1 text-sm text-ink-muted">Skin & Co. is a sample store. All its data is fictional. No sign-up needed.</p>
        </div>
      )}
    </main>
  );
}
