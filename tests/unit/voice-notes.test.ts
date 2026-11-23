import { describe, expect, it, vi } from "vitest";
import { loadConfig } from "../../apps/server/src/config";
import { SupabaseVoiceStorage } from "../../apps/server/src/integrations/voice-storage";
import { GeminiVoiceTranscriber } from "../../apps/server/src/integrations/voice-transcriber";
import { sanitizeTranscript } from "../../apps/server/src/lib/url";
import { VOICE_TRANSCRIPTION_SYSTEM } from "../../apps/server/src/ux-director/prompts";

const KEY = "storage-key-for-tests";
const base = { VOICE_STORAGE_URL: "https://ref.supabase.co/", VOICE_STORAGE_KEY: KEY, VOICE_STORAGE_BUCKET: "voice", isProduction: true };

function fakeFetch(handler: (url: string, init: RequestInit) => Response) {
  return vi.fn(async (url: unknown, init?: RequestInit) => handler(String(url), init ?? {})) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}
const ok = (isPublic: boolean) => fakeFetch((url) => (url.includes("/bucket/") ? Response.json({ public: isPublic }) : Response.json({})));

describe("voice config", () => {
  it("is off by default", () => {
    const c = loadConfig({ NODE_ENV: "test", DATABASE_URL: "postgresql://x", SESSION_SECRET: "x".repeat(32) });
    expect(c.VOICE_NOTES_ENABLED).toBe(false);
    expect(new SupabaseVoiceStorage(c).configured).toBe(false);
    expect(new GeminiVoiceTranscriber(c).configured).toBe(false);
  });
});

describe("Supabase voice storage", () => {
  it("needs url, key and bucket, and https in production", () => {
    expect(new SupabaseVoiceStorage(base).configured).toBe(true);
    for (const missing of ["VOICE_STORAGE_URL", "VOICE_STORAGE_KEY", "VOICE_STORAGE_BUCKET"] as const) {
      expect(new SupabaseVoiceStorage({ ...base, [missing]: undefined }).configured).toBe(false);
    }
    expect(new SupabaseVoiceStorage({ ...base, VOICE_STORAGE_URL: "http://ref.supabase.co" }).configured).toBe(false);
  });

  it("uploads without upsert, checking once that the bucket is private", async () => {
    const f = ok(false);
    const s = new SupabaseVoiceStorage(base, f);
    await s.put("a/b.webm", Buffer.from("x"), "audio/webm");
    await s.put("a/c.webm", Buffer.from("x"), "audio/webm");
    expect(f.mock.calls.map((c) => [(c[1] as RequestInit).method, c[0]])).toEqual([
      ["GET", "https://ref.supabase.co/storage/v1/bucket/voice"],
      ["POST", "https://ref.supabase.co/storage/v1/object/voice/a/b.webm"],
      ["POST", "https://ref.supabase.co/storage/v1/object/voice/a/c.webm"],
    ]);
    expect((f.mock.calls[1]![1] as RequestInit).headers).toMatchObject({ "content-type": "audio/webm", "x-upsert": "false", apikey: KEY });
  });

  it("refuses a public bucket before sending any audio", async () => {
    const f = ok(true);
    await expect(new SupabaseVoiceStorage(base, f).put("a/b.webm", Buffer.from("x"), "audio/webm")).rejects.toThrow("isn't private");
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("deletes by exact key", async () => {
    const f = ok(false);
    await new SupabaseVoiceStorage(base, f).remove("a/b.webm");
    expect(f.mock.calls[0]![0]).toBe("https://ref.supabase.co/storage/v1/object/voice");
    expect((f.mock.calls[0]![1] as RequestInit).body).toBe('{"prefixes":["a/b.webm"]}');
  });

  it("never puts the key or a response body in an error", async () => {
    const http = new SupabaseVoiceStorage(base, fakeFetch(() => new Response(`bad ${KEY}`, { status: 500 })));
    const net = new SupabaseVoiceStorage(base, fakeFetch(() => { throw new Error(`connect ${KEY}`); }));
    await expect(http.remove("a")).rejects.toThrow(/^Voice storage delete failed \(HTTP 500\)\.$/);
    await expect(net.remove("a")).rejects.toThrow(/^Voice storage delete failed \(network\)\.$/);
  });
});

describe("Gemini transcriber", () => {
  it("sends the recording as audio with the never-obey instructions", async () => {
    const call = vi.fn(async () => ({ output: { transcript: "hello" }, usage: {}, model: "m" }));
    const t = new GeminiVoiceTranscriber({ GEMINI_API_KEY: "k", VOICE_TRANSCRIPTION_MODEL: "gm" }, { call } as never);
    expect((await t.transcribe(Buffer.from("abc"), "audio/webm")).text).toBe("hello");
    const [req, media] = call.mock.calls[0] as unknown as [Record<string, unknown>, unknown];
    expect(req).toMatchObject({ model: "gm", system: VOICE_TRANSCRIPTION_SYSTEM, maxRetries: 0 });
    expect(media).toEqual({ mimeType: "audio/webm", data: Buffer.from("abc").toString("base64") });
    await t.transcribe(Buffer.from("abc"), "audio/mp4");
    expect((call.mock.calls[1] as unknown[])[1]).toMatchObject({ mimeType: "audio/m4a" });
  });
});

describe("transcript cleanup", () => {
  it("masks emails and spoken numbers, drops control characters and cuts to the limit", () => {
    expect(sanitizeTranscript("I'm a@b.com, card 4111 1111 1111 1111\n pin 9876\u0007", 280)).toBe("I'm • card • pin •");
    expect(sanitizeTranscript("x".repeat(400), 280)).toHaveLength(280);
    expect(sanitizeTranscript(" \n ", 280)).toBeNull();
    expect(sanitizeTranscript("3 plans and 12 months", 280)).toBe("3 plans and 12 months");
  });
});
