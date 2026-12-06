import { describe, expect, it } from "vitest";
import { storyReducer, type StoryState } from "../../apps/web/src/lib/story";

const s0: StoryState = { step: 0, playing: false, total: 4 };

describe("storyReducer", () => {
  it("plays forward on ticks and stops at the last step", () => {
    let s = storyReducer(s0, { type: "play" });
    for (let i = 0; i < 10; i++) s = storyReducer(s, { type: "tick" });
    expect(s).toEqual({ step: 3, playing: false, total: 4 });
  });

  it("ignores ticks while paused", () => {
    expect(storyReducer({ ...s0, step: 1 }, { type: "tick" }).step).toBe(1);
  });

  it("manual stepping pauses and clamps", () => {
    const s = storyReducer({ ...s0, playing: true }, { type: "next" });
    expect(s).toEqual({ step: 1, playing: false, total: 4 });
    expect(storyReducer(s0, { type: "prev" }).step).toBe(0);
    expect(storyReducer({ ...s0, step: 3 }, { type: "next" }).step).toBe(3);
    expect(storyReducer(s0, { type: "goto", step: 99 }).step).toBe(3);
  });

  it("replay restarts from the beginning, and play at the end restarts too", () => {
    expect(storyReducer({ ...s0, step: 3 }, { type: "replay" })).toEqual({ step: 0, playing: true, total: 4 });
    expect(storyReducer({ ...s0, step: 3 }, { type: "play" }).step).toBe(0);
  });

  it("end jumps to the final state (reduced motion)", () => {
    expect(storyReducer({ ...s0, playing: true }, { type: "end" })).toEqual({ step: 3, playing: false, total: 4 });
  });
});
