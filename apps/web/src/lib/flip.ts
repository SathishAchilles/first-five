import { useLayoutEffect, useRef } from "react";
import { usePrefersReducedMotion } from "./motion";

/** Animates rows to their new place when the order changes (FLIP); does nothing under reduced motion. */
export function useFlip(orderKey: string) {
  const ref = useRef<HTMLOListElement>(null);
  const last = useRef(new Map<string, number>());
  const reduced = usePrefersReducedMotion();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rows = [...el.querySelectorAll<HTMLElement>("[data-flip-id]")];
    const next = new Map(rows.map((r) => [r.dataset.flipId!, r.getBoundingClientRect().top]));
    if (!reduced) {
      for (const r of rows) {
        const before = last.current.get(r.dataset.flipId!);
        const after = next.get(r.dataset.flipId!)!;
        if (before === undefined || before === after) continue;
        r.animate([{ transform: `translateY(${before - after}px)` }, { transform: "translateY(0)" }], { duration: 380, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" });
      }
    }
    last.current = next;
  }, [orderKey, reduced]);
  return ref;
}
