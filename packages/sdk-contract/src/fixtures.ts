/**
 * Canonical examples of the in-task prompt contract. The SDK team can copy
 * these into its own tests; the server's contract tests parse them with the
 * schemas in index.ts so the two can't drift.
 */
import type { ExchangeResponse } from "./index";

const ids = {
  project_id: "ffp_abcdefgh12345678",
  study_id: "ffs_abcdefgh12345678",
  session_id: "ffx_abcdefgh12345678",
} as const;

const PROMPT_ID = "6f1c2a4e-8b3d-4c5e-9f10-2a3b4c5d6e7f";

/** Live study block from POST /api/sdk/exchange (and GET /api/sdk/session). */
export const STUDY_BLOCK_FIXTURE: NonNullable<ExchangeResponse["study"]> = {
  study_id: ids.study_id,
  session_id: ids.session_id,
  task: "Find the plan that fits you and sign up.",
  deadline_at: "2026-10-24T09:05:00Z",
  goal_type: "page_reached",
  intended_steps: [
    { step_index: 0, kind: "page", page_path: "/", label: "/" },
    { step_index: 1, kind: "page", page_path: "/pricing", label: "Pricing" },
    { step_index: 2, kind: "page", page_path: "/signup", label: "/signup" },
  ],
  prompts: {
    enabled: true,
    max_per_session: 2,
    cooldown_seconds: 60,
    stall_seconds: 20,
    rage_clicks: 3,
    rage_window_ms: 2000,
    back_and_forth_returns: 2,
    back_and_forth_window_seconds: 30,
    voice_enabled: false,
    one_tap_answers: [
      { step_index: 0, answers: ["Looking for pricing", "Looking for sign up", "Just exploring"] },
      { step_index: 1, answers: ["Comparing plans", "Looking for a free trial", "Looking for sign up"] },
      { step_index: 2, answers: [] },
    ],
  },
};

const live = { schema_version: 1, mode: "live", ...ids } as const;

/** The tester left the path (Pricing → Blog) and the card appeared. */
export const PROMPT_SHOWN_FIXTURE = {
  ...live,
  event_id: "0b9a8c7d-6e5f-4a3b-8c2d-1e0f9a8b7c6d",
  event_name: "ff_prompt_shown",
  client_sequence: 12,
  timestamp: "2026-10-24T09:01:10Z",
  page_path: "/blog",
  prompt: { prompt_id: PROMPT_ID, trigger: "off_path", step_index: 1 },
} as const;

/** The tester tapped a one-tap answer on that card. */
export const PROMPT_ANSWERED_FIXTURE = {
  ...live,
  event_id: "1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
  event_name: "ff_prompt_answered",
  client_sequence: 13,
  timestamp: "2026-10-24T09:01:16Z",
  page_path: "/blog",
  prompt: { prompt_id: PROMPT_ID, trigger: "off_path", step_index: 1, answer_kind: "one_tap", answer: "Looking for pricing" },
} as const;

/** The tester closed a card without answering. */
export const PROMPT_DISMISSED_FIXTURE = {
  ...live,
  event_id: "2d3e4f5a-6b7c-4d8e-9f0a-1b2c3d4e5f6a",
  event_name: "ff_prompt_dismissed",
  client_sequence: 20,
  timestamp: "2026-10-24T09:02:40Z",
  page_path: "/pricing",
  prompt: { prompt_id: "3e4f5a6b-7c8d-4e9f-8a1b-2c3d4e5f6a7b", trigger: "stall", step_index: 1 },
} as const;

/** A third trigger after two cards: no card was shown, the trigger is still recorded. */
export const PROMPT_SUPPRESSED_FIXTURE = {
  ...live,
  event_id: "4f5a6b7c-8d9e-4f0a-9b1c-2d3e4f5a6b7c",
  event_name: "ff_prompt_suppressed",
  client_sequence: 31,
  timestamp: "2026-10-24T09:03:30Z",
  page_path: "/blog",
  prompt: { prompt_id: "5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d", trigger: "off_path", step_index: 1, suppressed_reason: "max_per_session" },
} as const;

/** A stall while the "End the test?" confirmation was open: held back, still recorded. */
export const PROMPT_SUPPRESSED_PANEL_BUSY_FIXTURE = {
  ...live,
  event_id: "6b7c8d9e-0f1a-4b2c-9d3e-4f5a6b7c8d9e",
  event_name: "ff_prompt_suppressed",
  client_sequence: 40,
  timestamp: "2026-10-24T09:04:10Z",
  page_path: "/pricing",
  prompt: { prompt_id: "7c8d9e0f-1a2b-4c3d-8e4f-5a6b7c8d9e0f", trigger: "stall", step_index: 1, suppressed_reason: "panel_busy" },
} as const;
