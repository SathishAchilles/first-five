/**
 * First Five SDK ⇄ Render API contract, version 1.
 *
 * This package defines the wire contract only. The browser SDK itself is
 * developed in a separate codebase and is NOT implemented here.
 * See docs/integrations/SDK_INTEGRATION.md for the narrative specification.
 */
import { z } from "zod";

export const SDK_CONTRACT_VERSION = 1 as const;

// ───────────────────────────── Platforms (contract v1.1) ─────────────────────────────

/** Where the SDK runs. Batches without `platform` are treated as "web". */
export const SDK_PLATFORMS = ["web", "ios", "android"] as const;
export type SdkPlatform = (typeof SDK_PLATFORMS)[number];

/** Header a native app sends in place of a browser Origin; value: `<ios|android>:<bundle or application id>`. */
export const SDK_APP_HEADER = "x-firstfive-app";

/** Additive revision within SDK_CONTRACT_VERSION, reported by /api/sdk/config so SDKs can feature-detect. */
export const SDK_CONTRACT_REVISION = 2 as const;

/** Header carrying the scoped SDK credential obtained from /api/sdk/exchange. */
export const SDK_AUTH_HEADER = "authorization"; // value: `Bearer <credential>`

/** URL fragment keys the SDK reads on the customer website. */
export const HANDOFF_FRAGMENT_KEYS = {
  setup: "ff_setup",
  live: "ff_launch",
} as const;

/** Script tag attributes in the generated installation snippet. */
export const SNIPPET_ATTRIBUTES = {
  project: "data-firstfive-project",
  api: "data-firstfive-api",
} as const;

export const SDK_ENDPOINTS = {
  config: { method: "GET", path: "/api/sdk/config" },
  exchange: { method: "POST", path: "/api/sdk/exchange" },
  session: { method: "GET", path: "/api/sdk/session" },
  events: { method: "POST", path: "/api/sdk/events" },
  voiceNotes: { method: "POST", path: "/api/sdk/voice-notes" },
  end: { method: "POST", path: "/api/sdk/session/end" },
  setupFinish: { method: "POST", path: "/api/sdk/setup/finish" },
  pair: { method: "POST", path: "/api/sdk/pair" },
} as const;

export const SDK_LIMITS = {
  maxEventsPerBatch: 50,
  maxBodyBytes: 64 * 1024,
  maxLabelLength: 80,
  maxPathLength: 512,
  maxPropertyKeys: 10,
  maxPropertyValueLength: 120,
  maxClockSkewSeconds: 300,
  /** Grace window after the deadline for events that occurred before it. */
  deadlineGraceSeconds: 15,
} as const;

// ───────────────────────────── Events ─────────────────────────────

export const SDK_EVENT_NAMES = [
  "ff_page_viewed",
  "ff_element_clicked",
  "ff_form_submitted",
  "ff_custom_event",
  "ff_activity",
  "ff_client_error",
  "ff_element_discovered",
  "ff_goal_reached",
  "ff_prompt_shown",
  "ff_prompt_answered",
  "ff_prompt_dismissed",
  "ff_prompt_suppressed",
] as const;
export type SdkEventName = (typeof SDK_EVENT_NAMES)[number];

/** Events accepted only in setup mode. */
export const SETUP_ONLY_EVENTS: readonly SdkEventName[] = ["ff_element_discovered"];

// ───────────────────────────── In-task prompts ─────────────────────────────

/**
 * In-task question events: live mode only, and only when the study has prompts on.
 * ff_prompt_suppressed records a trigger that got no card because a guardrail held it back.
 */
export const PROMPT_EVENTS: readonly SdkEventName[] = ["ff_prompt_shown", "ff_prompt_answered", "ff_prompt_dismissed", "ff_prompt_suppressed"];

/** What made the SDK ask. "stuck" is the tester tapping "I'm stuck". */
export const PROMPT_TRIGGERS = ["off_path", "stall", "rage_click", "dead_click", "back_and_forth", "form_error", "stuck"] as const;
export type PromptTrigger = (typeof PROMPT_TRIGGERS)[number];

export const PROMPT_ANSWER_KINDS = ["one_tap", "text", "voice"] as const;
export type PromptAnswerKind = (typeof PROMPT_ANSWER_KINDS)[number];

/** Why a trigger got no card (ff_prompt_suppressed): a guardrail held the question back. */
export const PROMPT_SUPPRESSED_REASONS = ["max_per_session", "cooldown", "typing", "sensitive_field", "panel_busy"] as const;
export type PromptSuppressedReason = (typeof PROMPT_SUPPRESSED_REASONS)[number];

export const PROMPT_LIMITS = {
  maxAnswerLength: 280,
  maxOneTapAnswers: 4,
} as const;

/**
 * Voice notes on the in-task card: POST /api/sdk/voice-notes?prompt_id=<uuid> with the raw
 * recording as the body and its type as Content-Type. Only while `prompts.voice_enabled` is true.
 * The byte cap is the server's own limit: a client's claimed duration is never trusted.
 */
export const VOICE_LIMITS = {
  maxSeconds: 30,
  maxBytes: 1024 * 1024,
  maxNotesPerSession: 6,
} as const;

/** Accepted recording types, without codec parameters. Audio only. */
export const VOICE_MIME_TYPES = ["audio/webm", "audio/ogg", "audio/mp4"] as const;
export type VoiceMimeType = (typeof VOICE_MIME_TYPES)[number];

/** 201: the note is stored and its transcript recorded as the prompt's answer. The SDK sends no answered event itself. */
export interface VoiceNoteResponse {
  status: "answered";
  event_id: string;
}

/**
 * Carried by the four prompt events. `step_index` points into
 * `study.intended_steps` (the step the tester had reached), or null before the
 * tester started the intended path. The event's page_path and timestamp say
 * where and when.
 */
export const PromptDetailsSchema = z
  .object({
    prompt_id: z.string().uuid(),
    trigger: z.enum(PROMPT_TRIGGERS),
    step_index: z.number().int().min(0).max(50).nullable(),
    answer_kind: z.enum(PROMPT_ANSWER_KINDS).optional(),
    answer: z.string().trim().min(1).max(PROMPT_LIMITS.maxAnswerLength).optional(),
    suppressed_reason: z.enum(PROMPT_SUPPRESSED_REASONS).optional(),
  })
  .strict();
export type PromptDetails = z.infer<typeof PromptDetailsSchema>;

export const SdkModeSchema = z.enum(["setup", "live"]);
export type SdkMode = z.infer<typeof SdkModeSchema>;

export const ELEMENT_TYPES = ["button", "link", "submit", "role_button", "form", "custom", "other"] as const;

/** Property keys that must never be sent; the server rejects them. */
export const FORBIDDEN_PROPERTY_PATTERN =
  /pass(word)?|pwd|otp|token|secret|card|cvv|cvc|iban|ssn|aadhaar|pan_?number|email|phone|address|dob|birth|value|input/i;

const safeKey = z.string().regex(/^[a-z][a-z0-9_]{0,39}$/, "property keys must be snake_case, ≤40 chars");
const safeValue = z.union([
  z.string().max(SDK_LIMITS.maxPropertyValueLength),
  z.number().finite(),
  z.boolean(),
]);

export const SafePropertiesSchema = z
  .record(safeKey, safeValue)
  .refine((o) => Object.keys(o).length <= SDK_LIMITS.maxPropertyKeys, {
    message: `at most ${SDK_LIMITS.maxPropertyKeys} properties`,
  })
  .refine((o) => Object.keys(o).every((k) => !FORBIDDEN_PROPERTY_PATTERN.test(k)), {
    message: "property key looks sensitive and is not allowed",
  });

export const SdkEventSchema = z
  .object({
    schema_version: z.literal(1),
    event_id: z.string().uuid(),
    event_name: z.enum(SDK_EVENT_NAMES),
    project_id: z.string().regex(/^ffp_[a-z0-9]{8,40}$/),
    study_id: z.string().regex(/^ffs_[a-z0-9]{8,40}$/).optional(),
    session_id: z.string().regex(/^ffx_[a-z0-9]{8,40}$/).optional(),
    mode: SdkModeSchema,
    client_sequence: z.number().int().min(0).max(1_000_000),
    timestamp: z.string().datetime({ offset: true }),
    page_path: z.string().min(1).max(SDK_LIMITS.maxPathLength).startsWith("/").optional(),
    element_id: z.string().min(1).max(120).optional(),
    element_type: z.enum(ELEMENT_TYPES).optional(),
    element_label: z.string().max(200).optional(),
    custom_event_name: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/).optional(),
    properties: SafePropertiesSchema.optional(),
    prompt: PromptDetailsSchema.optional(),
  })
  .strict()
  .superRefine((e, ctx) => {
    const isPrompt = PROMPT_EVENTS.includes(e.event_name);
    if (!isPrompt) {
      if (e.prompt) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["prompt"], message: "prompt is only allowed on prompt events" });
      return;
    }
    if (!e.prompt) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["prompt"], message: `prompt is required for ${e.event_name}` });
      return;
    }
    const answered = e.event_name === "ff_prompt_answered";
    const hasAnswer = e.prompt.answer_kind !== undefined && e.prompt.answer !== undefined;
    const anyAnswer = e.prompt.answer_kind !== undefined || e.prompt.answer !== undefined;
    if (answered && !hasAnswer) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["prompt"], message: "answer_kind and answer are required for ff_prompt_answered" });
    if (!answered && anyAnswer) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["prompt"], message: "answer_kind and answer are only allowed on ff_prompt_answered" });
    const suppressed = e.event_name === "ff_prompt_suppressed";
    if (suppressed && e.prompt.suppressed_reason === undefined) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["prompt"], message: "suppressed_reason is required for ff_prompt_suppressed" });
    }
    if (!suppressed && e.prompt.suppressed_reason !== undefined) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["prompt"], message: "suppressed_reason is only allowed on ff_prompt_suppressed" });
    }
  });
export type SdkEvent = z.infer<typeof SdkEventSchema>;

export const EventBatchRequestSchema = z
  .object({
    schema_version: z.literal(1),
    sdk_version: z.string().max(40).optional(),
    /** Contract v1.1: omitted means "web". */
    platform: z.enum(SDK_PLATFORMS).optional(),
    app_version: z.string().max(40).optional(),
    events: z.array(z.unknown()).min(1).max(SDK_LIMITS.maxEventsPerBatch),
  })
  .strict();
export type EventBatchRequest = { schema_version: 1; sdk_version?: string; platform?: SdkPlatform; app_version?: string; events: SdkEvent[] };

export const EVENT_REJECTION_CODES = [
  "invalid_schema",
  "wrong_project",
  "wrong_study",
  "wrong_session",
  "wrong_mode",
  "setup_only_event",
  "clock_skew",
  "after_deadline",
  "session_finalized",
  "custom_event_not_allowed",
  /** Prompt event for a study whose builder turned in-task questions off. */
  "prompts_off",
  /** Voice answer while voice notes aren't enabled for the study. */
  "voice_not_enabled",
  "wrong_platform",
  /** Voice answers come only from POST /api/sdk/voice-notes, never as an event. */
  "voice_upload_required",
] as const;
export type EventRejectionCode = (typeof EVENT_REJECTION_CODES)[number];

export interface EventBatchResponse {
  /** Newly stored event IDs. */
  accepted: string[];
  /** Event IDs already stored earlier — acknowledged, never double-counted. Do not retry. */
  duplicates: string[];
  /** Permanently rejected events. Do not retry. */
  rejected: { event_id: string | null; code: EventRejectionCode; message: string }[];
  /** Live mode only: authoritative goal state after this batch committed. */
  goal: { verified: boolean; verified_event_id: string | null } | null;
  session_status: SessionStatus | null;
}

// ───────────────────────────── Sessions ─────────────────────────────

export type SessionStatus = "pending" | "completed" | "dropped" | "invalid";

export const ExchangeRequestSchema = z
  .object({
    project_id: z.string().regex(/^ffp_[a-z0-9]{8,40}$/),
    ticket: z.string().min(20).max(200),
    sdk_version: z.string().max(40).optional(),
  })
  .strict();
export type ExchangeRequest = z.infer<typeof ExchangeRequestSchema>;

/** One step of the study's intended path, in order: start page, milestones, goal. */
export interface IntendedStep {
  step_index: number;
  kind: "page" | "element" | "custom_event";
  page_path?: string;
  element_id?: string;
  custom_event_name?: string;
  label: string;
}

/** In-task question settings. Thresholds live here so they can be tuned per study without an SDK release. */
export interface PromptsConfig {
  enabled: boolean;
  max_per_session: number;
  cooldown_seconds: number;
  stall_seconds: number;
  rage_clicks: number;
  rage_window_ms: number;
  back_and_forth_returns: number;
  back_and_forth_window_seconds: number;
  voice_enabled: boolean;
  /** Up to PROMPT_LIMITS.maxOneTapAnswers per intended step; empty when none were generated. */
  one_tap_answers: { step_index: number; answers: string[] }[];
}

export const PROMPT_DEFAULTS = {
  max_per_session: 2,
  cooldown_seconds: 60,
  stall_seconds: 20,
  rage_clicks: 3,
  rage_window_ms: 2000,
  back_and_forth_returns: 2,
  back_and_forth_window_seconds: 30,
  voice_enabled: false,
} as const satisfies Omit<PromptsConfig, "enabled" | "one_tap_answers">;
/** Contract v1.1: an app redeems the 8-character pairing code shown to the participant instead of a link ticket. Returns ExchangeResponse. */
export const PairRequestSchema = z
  .object({
    project_id: z.string().regex(/^ffp_[a-z0-9]{8,40}$/),
    code: z.string().regex(/^[0-9A-HJKMNP-TV-Z]{8}$/),
    sdk_version: z.string().max(40).optional(),
  })
  .strict();
export type PairRequest = z.infer<typeof PairRequestSchema>;

export interface ExchangeResponse {
  credential: string;
  mode: SdkMode;
  expires_at: string;
  project_id: string;
  /** Live mode only. */
  study?: {
    study_id: string;
    session_id: string;
    task: string;
    deadline_at: string;
    goal_type: "element_clicked" | "page_reached" | "custom_event";
    intended_steps: IntendedStep[];
    prompts: PromptsConfig;
  };
  /** Setup mode only. */
  setup?: { setup_session_id: string; expires_at: string };
}

export interface SessionStateResponse {
  mode: SdkMode;
  project_id: string;
  expires_at: string;
  study?: ExchangeResponse["study"] & {
    status: SessionStatus;
    goal_verified: boolean;
    server_time: string;
  };
  setup?: { setup_session_id: string; status: "active" | "finished" | "expired" };
}

export const END_REASONS = ["finished", "gave_up", "consent_withdrawn"] as const;
export const EndRequestSchema = z
  .object({
    reason: z.enum(END_REASONS),
    /** C3: highest client_sequence the SDK assigned; the server waits briefly for late events. */
    last_client_sequence: z.number().int().min(0).max(1_000_000).optional(),
  })
  .strict();

/** How long /session/end waits for events up to last_client_sequence to arrive (C3). */
export const END_FLUSH_GRACE_MS = 10_000;

export interface SetupFinishResponse {
  status: "finished";
  /** First Five page showing this website's discovery results. */
  return_url: string;
}
export type EndRequest = z.infer<typeof EndRequestSchema>;

export interface EndResponse {
  session_status: SessionStatus;
  final_reason: string | null;
  /** First-party First Five URL with a one-time feedback handoff in the fragment. Null when consent was withdrawn. */
  feedback_url: string | null;
}

export interface SdkConfigResponse {
  project_id: string;
  status: "active";
  contract_version: typeof SDK_CONTRACT_VERSION;
  contract_revision: number;
  api_base_url: string;
  allowed_origins: string[];
  event_allowlist: readonly SdkEventName[];
  allowed_custom_events: string[];
  limits: typeof SDK_LIMITS;
}

// ───────────────────────────── Errors ─────────────────────────────

export const SDK_ERROR_CODES = {
  invalid_request: 400,
  unauthenticated: 401,
  origin_not_allowed: 403,
  credential_scope: 403,
  not_found: 404,
  state_conflict: 409,
  ticket_expired: 410,
  ticket_consumed: 410,
  session_expired: 410,
  payload_too_large: 413,
  unsupported: 422,
  rate_limited: 429,
  /** Voice upload while voice notes are off for the study. */
  voice_not_enabled: 403,
  /** Voice upload for a prompt that wasn't shown, or was already answered or dismissed. */
  prompt_not_open: 409,
  voice_note_exists: 409,
  /** Nothing intelligible was said, so there is no answer to store. */
  voice_note_empty: 422,
  voice_unavailable: 503,
} as const;
export type SdkErrorCode = keyof typeof SDK_ERROR_CODES;

export interface SdkErrorResponse {
  error: { code: SdkErrorCode | string; message: string };
}
