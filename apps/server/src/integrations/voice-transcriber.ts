/** Speech to text for voice notes. The recording is data: spoken instructions are transcribed, never followed. */
import { z } from "zod/v4";
import type { AppConfig } from "../config";
import { GeminiModelClient } from "../ux-director/gemini-model";
import type { CallUsage } from "../ux-director/model";
import { VOICE_TRANSCRIPTION_SYSTEM } from "../ux-director/prompts";

export interface Transcript {
  /** Empty when nothing intelligible was said. */
  text: string;
  model: string;
  usage: CallUsage | null;
}

export interface VoiceTranscriber {
  readonly configured: boolean;
  transcribe(audio: Buffer, mimeType: string): Promise<Transcript>;
}

const TranscriptSchema = z.object({ transcript: z.string() });
const TIMEOUT_MS = 12_000;

export class GeminiVoiceTranscriber implements VoiceTranscriber {
  readonly configured: boolean;
  private client: Pick<GeminiModelClient, "call"> | null = null;

  constructor(
    private readonly config: Pick<AppConfig, "GEMINI_API_KEY" | "VOICE_TRANSCRIPTION_MODEL">,
    client?: Pick<GeminiModelClient, "call">,
  ) {
    this.configured = Boolean(config.GEMINI_API_KEY);
    this.client = client ?? null;
  }

  async transcribe(audio: Buffer, mimeType: string): Promise<Transcript> {
    if (!this.configured) throw new Error("Voice transcription isn't configured.");
    this.client ??= new GeminiModelClient(this.config.GEMINI_API_KEY!);
    const r = await this.client.call(
      {
        model: this.config.VOICE_TRANSCRIPTION_MODEL,
        effort: "low",
        maxTokens: 2000,
        system: VOICE_TRANSCRIPTION_SYSTEM,
        input: "Transcribe the attached recording.",
        schema: TranscriptSchema,
        timeoutMs: TIMEOUT_MS,
        // the tester is waiting on the card: one try, then they type instead
        maxRetries: 0,
      },
      // Gemini lists audio/webm and audio/ogg, and MP4 audio (Safari) as audio/m4a
      { mimeType: mimeType === "audio/mp4" ? "audio/m4a" : mimeType, data: audio.toString("base64") },
    );
    return { text: r.output.transcript, model: r.model, usage: r.usage };
  }
}

/** For tests. */
export class FakeVoiceTranscriber implements VoiceTranscriber {
  configured = true;
  calls = 0;
  respond: () => Promise<string> | string = () => "I was looking for the pricing page";

  async transcribe(): Promise<Transcript> {
    this.calls++;
    return { text: await this.respond(), model: "fake", usage: null };
  }
}
