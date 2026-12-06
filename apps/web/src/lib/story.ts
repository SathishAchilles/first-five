import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { usePrefersReducedMotion } from "./motion";

export interface StoryState {
  step: number;
  playing: boolean;
  total: number;
}

export type StoryAction =
  | { type: "play" }
  | { type: "pause" }
  | { type: "next" }
  | { type: "prev" }
  | { type: "replay" }
  | { type: "goto"; step: number }
  | { type: "tick" }
  | { type: "end" };

/** Pure state machine behind every scripted demonstration: steps 0..total-1, stops at the end. */
export function storyReducer(s: StoryState, a: StoryAction): StoryState {
  const last = s.total - 1;
  const clamp = (n: number) => Math.max(0, Math.min(last, n));
  switch (a.type) {
    case "play":
      return { ...s, playing: true, step: s.step >= last ? 0 : s.step };
    case "pause":
      return { ...s, playing: false };
    case "next":
      return { ...s, playing: false, step: clamp(s.step + 1) };
    case "prev":
      return { ...s, playing: false, step: clamp(s.step - 1) };
    case "replay":
      return { ...s, playing: true, step: 0 };
    case "goto":
      return { ...s, playing: false, step: clamp(a.step) };
    case "end":
      return { ...s, playing: false, step: last };
    case "tick":
      if (!s.playing) return s;
      return s.step >= last ? { ...s, playing: false } : { ...s, step: s.step + 1 };
  }
}

/**
 * Plays a scripted demonstration once it scrolls into view. Under reduced
 * motion it shows the final step at once and never autoplays; the controls
 * always work.
 */
export function useStoryPlayer(total: number, stepMs = 1600) {
  const reduced = usePrefersReducedMotion();
  const [state, dispatch] = useReducer(storyReducer, { step: 0, playing: false, total });
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (reduced) {
      dispatch({ type: "end" });
      return;
    }
    const el = ref.current;
    if (!el || seen || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          dispatch({ type: "play" });
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, seen]);

  useEffect(() => {
    if (!state.playing) return;
    const t = window.setTimeout(() => dispatch({ type: "tick" }), stepMs);
    return () => window.clearTimeout(t);
  }, [state.playing, state.step, stepMs]);

  const controls = {
    play: useCallback(() => dispatch({ type: "play" }), []),
    pause: useCallback(() => dispatch({ type: "pause" }), []),
    next: useCallback(() => dispatch({ type: "next" }), []),
    prev: useCallback(() => dispatch({ type: "prev" }), []),
    replay: useCallback(() => (reduced ? dispatch({ type: "goto", step: 0 }) : dispatch({ type: "replay" })), [reduced]),
    goto: useCallback((step: number) => dispatch({ type: "goto", step }), []),
  };
  return { ref, step: state.step, playing: state.playing, total, reduced, ...controls };
}
