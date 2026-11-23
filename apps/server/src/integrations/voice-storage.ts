/**
 * Object storage for voice-note audio, kept out of Postgres. Error messages
 * carry a status code only: never the key, a response body or the object path.
 */
import type { AppConfig } from "../config";

export interface VoiceStorage {
  readonly configured: boolean;
  put(objectKey: string, audio: Buffer, mimeType: string): Promise<void>;
  /** Succeeds when the object is already gone. */
  remove(objectKey: string): Promise<void>;
}

export class VoiceStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VoiceStorageError";
  }
}

const TIMEOUT_MS = 10_000;

type StorageConfig = Pick<AppConfig, "VOICE_STORAGE_URL" | "VOICE_STORAGE_KEY" | "VOICE_STORAGE_BUCKET" | "isProduction">;

/** Supabase Storage REST API, private bucket. */
export class SupabaseVoiceStorage implements VoiceStorage {
  readonly configured: boolean;
  private readonly base: string;
  private bucketChecked = false;

  constructor(
    private readonly config: StorageConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.base = (config.VOICE_STORAGE_URL ?? "").replace(/\/+$/, "");
    const safeUrl = config.isProduction ? /^https:\/\//.test(this.base) : /^https?:\/\//.test(this.base);
    this.configured = Boolean(safeUrl && config.VOICE_STORAGE_KEY && config.VOICE_STORAGE_BUCKET);
  }

  async put(objectKey: string, audio: Buffer, mimeType: string): Promise<void> {
    await this.requirePrivateBucket();
    await this.send("upload", `object/${this.bucket}/${objectKey}`, {
      method: "POST",
      headers: { "content-type": mimeType, "x-upsert": "false", "cache-control": "no-store" },
      body: new Uint8Array(audio),
    });
  }

  async remove(objectKey: string): Promise<void> {
    // The bulk delete answers 200 with the objects it removed, so a missing object is not an error.
    await this.send("delete", `object/${this.bucket}`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prefixes: [objectKey] }),
    });
  }

  private get bucket(): string {
    return encodeURIComponent(this.config.VOICE_STORAGE_BUCKET ?? "");
  }

  private async requirePrivateBucket(): Promise<void> {
    if (this.bucketChecked) return;
    const res = await this.send("bucket check", `bucket/${this.bucket}`, { method: "GET" });
    const body = (await res.json().catch(() => null)) as { public?: unknown } | null;
    if (body?.public !== false) throw new VoiceStorageError("Voice storage bucket isn't private.");
    this.bucketChecked = true;
  }

  private async send(what: string, path: string, init: RequestInit): Promise<Response> {
    if (!this.configured) throw new VoiceStorageError("Voice storage isn't configured.");
    const key = this.config.VOICE_STORAGE_KEY!;
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.base}/storage/v1/${path}`, {
        ...init,
        headers: { ...init.headers, apikey: key, authorization: `Bearer ${key}` },
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new VoiceStorageError(`Voice storage ${what} failed (network).`);
    }
    if (!res.ok) throw new VoiceStorageError(`Voice storage ${what} failed (HTTP ${res.status}).`);
    return res;
  }
}

/** For tests. */
export class InMemoryVoiceStorage implements VoiceStorage {
  configured = true;
  readonly objects = new Map<string, { audio: Buffer; mimeType: string }>();
  failPut = false;
  failRemove = false;

  async put(objectKey: string, audio: Buffer, mimeType: string): Promise<void> {
    if (this.failPut) throw new VoiceStorageError("Voice storage upload failed (HTTP 500).");
    this.objects.set(objectKey, { audio, mimeType });
  }

  async remove(objectKey: string): Promise<void> {
    if (this.failRemove) throw new VoiceStorageError("Voice storage delete failed (HTTP 500).");
    this.objects.delete(objectKey);
  }
}
