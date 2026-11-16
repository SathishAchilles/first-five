/** Schema-level contract tests for the SDK event format (no SDK involved). */
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { EventBatchRequestSchema, PROMPT_DEFAULTS, PairRequestSchema, SdkEventSchema } from "../../packages/sdk-contract/src";
import { PROMPT_ANSWERED_FIXTURE, PROMPT_DISMISSED_FIXTURE, PROMPT_SHOWN_FIXTURE, PROMPT_SUPPRESSED_FIXTURE, PROMPT_SUPPRESSED_PANEL_BUSY_FIXTURE, STUDY_BLOCK_FIXTURE } from "../../packages/sdk-contract/src/fixtures";

const valid = {
  schema_version: 1,
  event_id: randomUUID(),
  event_name: "ff_element_clicked",
  project_id: "ffp_abcdefgh12345678",
  study_id: "ffs_abcdefgh12345678",
  session_id: "ffx_abcdefgh12345678",
  mode: "live",
  client_sequence: 17,
  timestamp: "2026-10-24T09:00:00Z",
  page_path: "/signup",
  element_id: "create_account",
  element_type: "button",
  element_label: "Create Account",
};

describe("SDK event schema v1", () => {
  it("accepts the canonical example", () => {
    expect(SdkEventSchema.safeParse(valid).success).toBe(true);
  });
  it("rejects unknown fields (allowlist)", () => {
    expect(SdkEventSchema.safeParse({ ...valid, input_value: "secret" }).success).toBe(false);
  });
  it("rejects sensitive-looking property keys", () => {
    for (const key of ["password", "email", "card_number", "otp_code", "input_value"]) {
      expect(SdkEventSchema.safeParse({ ...valid, properties: { [key]: "x" } }).success, key).toBe(false);
    }
    expect(SdkEventSchema.safeParse({ ...valid, properties: { plan: "pro", step: 2 } }).success).toBe(true);
  });
  it("requires a UUID event_id and known event names", () => {
    expect(SdkEventSchema.safeParse({ ...valid, event_id: "123" }).success).toBe(false);
    expect(SdkEventSchema.safeParse({ ...valid, event_name: "keypress" }).success).toBe(false);
  });
  it("rejects paths that are not absolute", () => {
    expect(SdkEventSchema.safeParse({ ...valid, page_path: "https://x.com/a" }).success).toBe(false);
  });
  it("bounds batch size", () => {
    expect(EventBatchRequestSchema.safeParse({ schema_version: 1, events: [] }).success).toBe(false);
    expect(EventBatchRequestSchema.safeParse({ schema_version: 1, events: Array(51).fill(valid) }).success).toBe(false);
    expect(EventBatchRequestSchema.safeParse({ schema_version: 1, events: Array(50).fill(valid) }).success).toBe(true);
  });
});

describe("in-task prompt events", () => {
  it("accepts the prompt event fixtures", () => {
    for (const f of [PROMPT_SHOWN_FIXTURE, PROMPT_ANSWERED_FIXTURE, PROMPT_DISMISSED_FIXTURE, PROMPT_SUPPRESSED_FIXTURE, PROMPT_SUPPRESSED_PANEL_BUSY_FIXTURE]) {
      expect(SdkEventSchema.safeParse(f).success, f.event_name).toBe(true);
    }
  });
  it("requires prompt on prompt events and rejects it elsewhere", () => {
    const { prompt: _p, ...noPrompt } = PROMPT_SHOWN_FIXTURE;
    expect(SdkEventSchema.safeParse(noPrompt).success).toBe(false);
    expect(SdkEventSchema.safeParse({ ...valid, prompt: PROMPT_SHOWN_FIXTURE.prompt }).success).toBe(false);
  });
  it("requires an answer only on ff_prompt_answered", () => {
    const { answer: _a, ...noAnswer } = PROMPT_ANSWERED_FIXTURE.prompt;
    expect(SdkEventSchema.safeParse({ ...PROMPT_ANSWERED_FIXTURE, prompt: noAnswer }).success).toBe(false);
    expect(SdkEventSchema.safeParse({ ...PROMPT_SHOWN_FIXTURE, prompt: PROMPT_ANSWERED_FIXTURE.prompt }).success).toBe(false);
  });
  it("bounds the answer at 280 characters and checks trigger and kind", () => {
    const withAnswer = (answer: string) => ({ ...PROMPT_ANSWERED_FIXTURE, prompt: { ...PROMPT_ANSWERED_FIXTURE.prompt, answer_kind: "text", answer } });
    expect(SdkEventSchema.safeParse(withAnswer("x".repeat(280))).success).toBe(true);
    expect(SdkEventSchema.safeParse(withAnswer("x".repeat(281))).success).toBe(false);
    expect(SdkEventSchema.safeParse({ ...PROMPT_SHOWN_FIXTURE, prompt: { ...PROMPT_SHOWN_FIXTURE.prompt, trigger: "boredom" } }).success).toBe(false);
    expect(SdkEventSchema.safeParse({ ...PROMPT_SHOWN_FIXTURE, prompt: { ...PROMPT_SHOWN_FIXTURE.prompt, step_index: null } }).success).toBe(true);
    expect(SdkEventSchema.safeParse({ ...PROMPT_SHOWN_FIXTURE, prompt: { ...PROMPT_SHOWN_FIXTURE.prompt, extra: 1 } }).success).toBe(false);
  });
  it("requires suppressed_reason only on ff_prompt_suppressed, without an answer", () => {
    const { suppressed_reason: _r, ...noReason } = PROMPT_SUPPRESSED_FIXTURE.prompt;
    expect(SdkEventSchema.safeParse({ ...PROMPT_SUPPRESSED_FIXTURE, prompt: noReason }).success).toBe(false);
    expect(SdkEventSchema.safeParse({ ...PROMPT_SUPPRESSED_FIXTURE, prompt: { ...PROMPT_SUPPRESSED_FIXTURE.prompt, suppressed_reason: "bored" } }).success).toBe(false);
    expect(SdkEventSchema.safeParse({ ...PROMPT_SUPPRESSED_FIXTURE, prompt: { ...PROMPT_SUPPRESSED_FIXTURE.prompt, answer_kind: "text", answer: "x" } }).success).toBe(false);
    for (const f of [PROMPT_SHOWN_FIXTURE, PROMPT_ANSWERED_FIXTURE, PROMPT_DISMISSED_FIXTURE]) {
      expect(SdkEventSchema.safeParse({ ...f, prompt: { ...f.prompt, suppressed_reason: "cooldown" } }).success, f.event_name).toBe(false);
    }
    for (const reason of ["max_per_session", "cooldown", "typing", "sensitive_field", "panel_busy"]) {
      expect(SdkEventSchema.safeParse({ ...PROMPT_SUPPRESSED_FIXTURE, prompt: { ...PROMPT_SUPPRESSED_FIXTURE.prompt, suppressed_reason: reason } }).success, reason).toBe(true);
    }
  });
  it("ships the documented defaults in the study block fixture", () => {
    expect(STUDY_BLOCK_FIXTURE.prompts).toMatchObject(PROMPT_DEFAULTS);
    expect(STUDY_BLOCK_FIXTURE.prompts.one_tap_answers.every((s) => s.answers.length <= 4)).toBe(true);
  });
});

describe("SDK contract v1.1 additions", () => {
  it("still accepts a web batch without platform or app_version", () => {
    const parsed = EventBatchRequestSchema.safeParse({ schema_version: 1, sdk_version: "1.0.0", events: [valid] });
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.platform).toBeUndefined();
  });
  it("accepts an app batch and bounds its fields", () => {
    expect(EventBatchRequestSchema.safeParse({ schema_version: 1, platform: "android", app_version: "2.3.1 (41)", events: [valid] }).success).toBe(true);
    expect(EventBatchRequestSchema.safeParse({ schema_version: 1, platform: "windows", events: [valid] }).success).toBe(false);
    expect(EventBatchRequestSchema.safeParse({ schema_version: 1, platform: "ios", app_version: "x".repeat(41), events: [valid] }).success).toBe(false);
  });
  it("accepts only 8-character Crockford pairing codes", () => {
    const base = { project_id: "ffp_abcdefgh12345678" };
    expect(PairRequestSchema.safeParse({ ...base, code: "7KQ2M9XA" }).success).toBe(true);
    for (const code of ["7KQ2M9X", "7KQ2M9XAB", "7KQ2M9XI", "7KQ2M9XO", "7KQ2M9XU", "7KQ2M9XL"]) {
      expect(PairRequestSchema.safeParse({ ...base, code }).success, code).toBe(false);
    }
    expect(PairRequestSchema.safeParse({ ...base, code: "7KQ2M9XA", ticket: "x" }).success).toBe(false);
  });
});
