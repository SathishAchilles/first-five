/**
 * Voice notes on the in-task question card. The tester's recording goes to
 * object storage, its transcript becomes the prompt's answer (an
 * ff_prompt_answered event like any other), and the audio is deleted with the
 * session's event retention or as soon as its session goes away.
 *
 * No audio is ever orphaned: the voice_notes row is written before the object
 * and removed only after the object is confirmed deleted.
 */
import { randomUUID } from "node:crypto";
import { PROMPT_LIMITS, PROMPT_TRIGGERS, VOICE_LIMITS, VOICE_MIME_TYPES, type PromptTrigger, type VoiceMimeType, type VoiceNoteResponse } from "@firstfive/sdk-contract";
import { Prisma } from "@prisma/client";
import type { AppContext } from "../context";
import { AppError } from "../lib/errors";
import { sanitizeTranscript } from "../lib/url";
import { voiceEnabled } from "./prompts";
import { enqueueAnalytics, type ResolvedCredential } from "./sdk";
import { DEADLINE_GRACE_MS, reconcileExpired } from "./sessions";
import { promptOf } from "./timeline";

/** An upload still running after this long is dead; until then its object may still appear, so deleting waits. */
export const UPLOAD_SETTLE_MS = 10 * 60_000;
const MAX_DELETE_BACKOFF_MS = 6 * 3600_000;

type Live = ResolvedCredential & { session: NonNullable<ResolvedCredential["session"]> };

/** Everything that can be checked before reading the body. */
export function assertVoiceAllowed(ctx: AppContext, r: ResolvedCredential): asserts r is Live {
  if (r.credential.mode !== "live" || !r.session) throw new AppError(403, "credential_scope", "Not a live study credential.");
  if (!voiceEnabled(ctx, r.session.study)) throw new AppError(403, "voice_not_enabled", "Voice notes aren't enabled for this study.");
}

function requireAudio(contentType: string | undefined, body: unknown): { audio: Buffer; mimeType: VoiceMimeType } {
  const mimeType = VOICE_MIME_TYPES.find((m) => m === contentType?.split(";")[0]!.trim().toLowerCase());
  if (!mimeType || !Buffer.isBuffer(body)) throw new AppError(422, "unsupported", "This audio type isn't supported.");
  if (body.length > VOICE_LIMITS.maxBytes) throw new AppError(413, "payload_too_large", "The voice note is too large.");
  const looksRight =
    mimeType === "audio/webm"
      ? body.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
      : mimeType === "audio/ogg"
        ? body.subarray(0, 4).toString("latin1") === "OggS"
        : body.subarray(4, 8).toString("latin1") === "ftyp";
  if (!looksRight) throw new AppError(422, "unsupported", "The recording doesn't match its audio type.");
  return { audio: body, mimeType };
}

/** Holds off event ingest, session end and other uploads for this session until the transaction ends. */
async function lockSession(tx: Prisma.TransactionClient, sessionId: string) {
  await tx.$queryRaw`SELECT 1 FROM "study_sessions" WHERE "id" = ${sessionId}::uuid FOR UPDATE`;
  return tx.studySession.findUnique({ where: { id: sessionId } });
}

async function promptEvents(tx: Prisma.TransactionClient, sessionId: string, promptId: string) {
  const events = await tx.eventRecord.findMany({ where: { studySessionId: sessionId, properties: { path: ["prompt", "prompt_id"], equals: promptId } } });
  return {
    shown: events.find((e) => e.eventName === "ff_prompt_shown"),
    closed: events.some((e) => e.eventName === "ff_prompt_answered" || e.eventName === "ff_prompt_dismissed"),
  };
}

export async function storeVoiceNote(ctx: AppContext, r: Live, input: { promptId: string; contentType: string | undefined; body: unknown }): Promise<VoiceNoteResponse> {
  const { audio, mimeType } = requireAudio(input.contentType, input.body);
  const sessionId = r.session.id;
  await reconcileExpired(ctx, { sessionId });
  const receivedAt = new Date();
  const id = randomUUID();
  const objectKey = `${sessionId}/${id}.${mimeType.slice("audio/".length)}`;
  const purgeAfter = new Date(receivedAt.getTime() + ctx.config.EVENT_RETENTION_DAYS * 86_400_000);

  const notOpen = () => new AppError(409, "prompt_not_open", "This question isn't open any more.");
  await ctx.db.$transaction(async (tx) => {
    const s = await lockSession(tx, sessionId);
    if (!s || s.status !== "pending" || receivedAt.getTime() > s.deadlineAt.getTime() + DEADLINE_GRACE_MS) throw new AppError(410, "session_expired", "This test attempt has ended.");
    const prior = await tx.voiceNote.findMany({ where: { studySessionId: sessionId }, select: { promptId: true } });
    if (prior.some((n) => n.promptId === input.promptId)) throw new AppError(409, "voice_note_exists", "This question already has a voice note.");
    if (prior.length >= VOICE_LIMITS.maxNotesPerSession) throw new AppError(429, "rate_limited", "Too many voice notes for this attempt.");
    const prompt = await promptEvents(tx, sessionId, input.promptId);
    if (!prompt.shown || prompt.closed) throw notOpen();
    await tx.voiceNote.create({ data: { id, studySessionId: sessionId, promptId: input.promptId, objectKey, mimeType, byteSize: audio.length, purgeAfter } });
  });

  let putSettled = false;
  try {
    await ctx.providers.voiceStorage.put(objectKey, audio, mimeType);
    putSettled = true;
    const answer = await transcribe(ctx, r, audio, mimeType);
    if (!answer) throw new AppError(422, "voice_note_empty", "We couldn't make out any words in this voice note.");
    await ctx.db.$transaction(async (tx) => {
      const s = await lockSession(tx, sessionId);
      // The attempt may have ended normally meanwhile; a withdrawn or excluded one takes no answer.
      if (!s || s.status === "invalid") throw new AppError(410, "session_expired", "This test attempt has ended.");
      const { shown, closed } = await promptEvents(tx, sessionId, input.promptId);
      const prompt = shown && promptOf(shown);
      if (!shown || !prompt || closed || !PROMPT_TRIGGERS.includes(prompt.trigger as PromptTrigger)) throw notOpen();
      const kept = await tx.voiceNote.updateMany({ where: { id, status: "uploading" }, data: { status: "stored" } });
      if (kept.count !== 1) throw notOpen();
      const details = { prompt_id: input.promptId, trigger: prompt.trigger, step_index: prompt.stepIndex, answer_kind: "voice", answer };
      await tx.eventRecord.create({
        data: {
          eventId: id,
          projectId: r.project.id,
          mode: "live",
          studySessionId: sessionId,
          eventName: "ff_prompt_answered",
          // sorts right after the card it answers
          clientSequence: shown.clientSequence,
          clientTimestamp: receivedAt,
          receivedAt,
          pagePath: shown.pagePath,
          properties: { prompt: details },
          purgeAfter,
        },
      });
      await tx.studySession.update({ where: { id: sessionId }, data: { lastEventAt: receivedAt } });
      if (ctx.providers.analytics.configured) {
        await enqueueAnalytics(
          tx,
          ctx,
          r,
          [
            {
              raw: {
                schema_version: 1,
                event_id: id,
                event_name: "ff_prompt_answered",
                project_id: r.project.publicId,
                study_id: r.session.study.publicId,
                session_id: r.session.publicId,
                mode: "live",
                client_sequence: shown.clientSequence ?? 0,
                timestamp: receivedAt.toISOString(),
              },
              pagePath: shown.pagePath,
              label: null,
              timestamp: receivedAt,
              answer,
            },
          ],
          receivedAt,
        );
      }
    });
  } catch (err) {
    // A put that timed out may still land, so its object is deleted only once that has settled.
    await ctx.db.voiceNote.updateMany({ where: { id }, data: { status: "deleting", nextDeleteAt: new Date(Date.now() + (putSettled ? 0 : UPLOAD_SETTLE_MS)) } });
    scheduleVoiceDeletions(ctx);
    if (err instanceof AppError) throw err;
    ctx.log.warn({ err: (err as Error).message.slice(0, 300) }, "voice note failed");
    throw new AppError(503, "voice_unavailable", "The voice note couldn't be saved. Please type your answer.");
  }
  return { status: "answered", event_id: id };
}

async function transcribe(ctx: AppContext, r: Live, audio: Buffer, mimeType: string): Promise<string | null> {
  const run = await ctx.db.agentRun.create({
    data: { provider: "ux_director", kind: "voice_transcription", studyId: r.session.studyId, studySessionId: r.session.id, status: "running" },
  });
  try {
    const t = await ctx.providers.voiceTranscriber.transcribe(audio, mimeType);
    await ctx.db.agentRun.update({
      where: { id: run.id },
      data: { status: "completed", finishedAt: new Date(), details: { model: t.model, usage: t.usage } as unknown as Prisma.InputJsonValue },
    });
    return sanitizeTranscript(t.text, PROMPT_LIMITS.maxAnswerLength);
  } catch (err) {
    // The provider's message could echo what was said: keep the kind of failure only.
    await ctx.db.agentRun.update({ where: { id: run.id }, data: { status: "failed", finishedAt: new Date(), error: `Voice transcription failed (${(err as Error).name}).` } }).catch(() => undefined);
    throw new Error("Voice transcription failed.");
  }
}

// ───────────────────────────── Deletion ─────────────────────────────

/** Marks a session's notes for deletion (consent withdrawn). An upload still in flight is deleted once it has settled. */
export async function discardSessionVoiceNotes(tx: Prisma.TransactionClient, sessionId: string, now: Date) {
  const where = { studySessionId: sessionId };
  await tx.voiceNote.updateMany({ where: { ...where, status: "uploading" }, data: { status: "deleting", nextDeleteAt: new Date(now.getTime() + UPLOAD_SETTLE_MS) } });
  await tx.voiceNote.updateMany({ where: { ...where, status: "stored" }, data: { status: "deleting", nextDeleteAt: now } });
}

/**
 * Deletes the audio of notes that are marked for deletion, past retention, left
 * behind by a deleted session, study or account, or whose upload died. Failures
 * back off and are retried for ever; the row goes only after its object has.
 * Runs whether or not voice notes are still switched on.
 */
export async function sweepVoiceNotes(ctx: AppContext, limit = 200) {
  const storage = ctx.providers.voiceStorage;
  const now = new Date();
  const settled = new Date(now.getTime() - UPLOAD_SETTLE_MS);
  await ctx.db.voiceNote.updateMany({
    where: {
      OR: [
        { status: "stored", OR: [{ purgeAfter: { lt: now } }, { studySessionId: null }] },
        { status: "uploading", createdAt: { lt: settled } },
      ],
    },
    data: { status: "deleting", nextDeleteAt: now },
  });
  if (!storage.configured) return { deleted: 0, failed: 0, skipped: true };
  const due = await ctx.db.voiceNote.findMany({ where: { status: "deleting", nextDeleteAt: { lte: now } }, orderBy: { nextDeleteAt: "asc" }, take: limit });
  let deleted = 0;
  let failed = 0;
  for (const n of due) {
    try {
      await storage.remove(n.objectKey);
      await ctx.db.voiceNote.deleteMany({ where: { id: n.id } });
      deleted++;
    } catch (err) {
      failed++;
      const attempts = n.deleteAttempts + 1;
      await ctx.db.voiceNote.updateMany({
        where: { id: n.id },
        data: {
          deleteAttempts: attempts,
          lastError: (err as Error).message.slice(0, 300),
          nextDeleteAt: new Date(now.getTime() + Math.min(2 ** Math.min(attempts, 20) * 30_000, MAX_DELETE_BACKOFF_MS)),
        },
      });
    }
  }
  if (failed) ctx.log.warn({ failed }, "voice note deletion failed; will retry");
  return { deleted, failed, skipped: false };
}

/** Deletes what is due right away instead of waiting for the sweep (which is daily on serverless). */
export function scheduleVoiceDeletions(ctx: AppContext) {
  ctx.defer(sweepVoiceNotes(ctx).catch((err: Error) => ctx.log.warn({ err: err.message }, "voice note deletion failed")));
}
