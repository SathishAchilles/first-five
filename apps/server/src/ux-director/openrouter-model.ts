/**
 * OpenRouter alternative to ModelClient for UX Director steps, behind
 * UX_DIRECTOR_PROVIDER=openrouter. Same contract as the Gemini client:
 * schema-constrained JSON (zod v4 → JSON Schema, re-validated locally),
 * bounded retries on 429/5xx/network errors, and usage/duration capture.
 * Uses OpenRouter's OpenAI-compatible chat completions endpoint. Defaults to
 * google/gemini-3.8-flash (fast enough for the 10 second guest timeout).
 */
import { z } from "zod/v4";
import { emptyUsage, ModelCallError, type CallUsage, type ModelRequest, type ModelResult } from "./model";

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const schemaCache = new WeakMap<z.ZodType, unknown>();

function jsonSchema(schema: z.ZodType): unknown {
  let cached = schemaCache.get(schema);
  if (!cached) {
    const { $schema: _ignored, ...rest } = z.toJSONSchema(schema) as Record<string, unknown>;
    cached = rest;
    schemaCache.set(schema, cached);
  }
  return cached;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface ChatResponse {
  model?: string;
  choices?: { finish_reason?: string; message?: { content?: string | null } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number; prompt_tokens_details?: { cached_tokens?: number } };
  error?: { message?: string; code?: number | string };
}

export class OpenRouterModelClient {
  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async call<S extends z.ZodType>(req: ModelRequest<S>): Promise<ModelResult<z.infer<S>>> {
    const started = Date.now();
    const maxRetries = req.maxRetries ?? 2;
    const body = {
      model: req.model,
      max_tokens: req.maxTokens,
      messages: [
        { role: "system", content: req.system },
        { role: "user", content: [req.prefix, req.input].filter(Boolean).join("\n\n") },
      ],
      response_format: { type: "json_schema", json_schema: { name: "output", strict: true, schema: jsonSchema(req.schema) } },
      // Low effort steps skip extended reasoning so short answers come back quickly.
      ...(req.effort === "low" ? {} : { reasoning: { effort: req.effort } }),
    };

    let data: ChatResponse | undefined;
    for (let attempt = 0; ; attempt++) {
      let status: number | undefined;
      try {
        const res = await this.fetchImpl(ENDPOINT, {
          method: "POST",
          headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json", "X-Title": "First Five" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(req.timeoutMs),
        });
        status = res.status;
        const json = (await res.json().catch(() => ({}))) as ChatResponse;
        if (!res.ok || json.error) {
          const retryable = status === 429 || status >= 500;
          if (retryable && attempt < maxRetries) {
            await sleep(500 * 2 ** attempt);
            continue;
          }
          const usage = { ...emptyUsage(), duration_ms: Date.now() - started, calls: 1 };
          throw new ModelCallError(`Model API error ${status}: ${json.error?.message ?? res.statusText}`, retryable, usage);
        }
        data = json;
        break;
      } catch (err) {
        if (err instanceof ModelCallError) throw err;
        if (attempt < maxRetries) {
          await sleep(500 * 2 ** attempt);
          continue;
        }
        const usage = { ...emptyUsage(), duration_ms: Date.now() - started, calls: 1 };
        throw new ModelCallError(`Model API error ${status ?? "connection"}: ${(err as Error).message}`, true, usage);
      }
    }

    const cached = data.usage?.prompt_tokens_details?.cached_tokens ?? 0;
    const usage: CallUsage = {
      input_tokens: (data.usage?.prompt_tokens ?? 0) - cached,
      output_tokens: data.usage?.completion_tokens ?? 0,
      cache_read_input_tokens: cached,
      cache_creation_input_tokens: 0,
      duration_ms: Date.now() - started,
      calls: 1,
    };
    const choice = data.choices?.[0];
    if (choice?.finish_reason === "length") throw new ModelCallError(`The model ran out of output tokens (max_tokens ${req.maxTokens}).`, true, usage);
    if (choice?.finish_reason === "content_filter") throw new ModelCallError("The model declined this request.", false, usage);
    const text = choice?.message?.content;
    if (!text) throw new ModelCallError("The model returned no structured output.", true, usage);
    let raw: unknown;
    try {
      raw = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    } catch (err) {
      throw new ModelCallError(`Model output couldn't be parsed: ${(err as Error).message}`, true, usage);
    }
    const parsed = req.schema.safeParse(raw);
    if (!parsed.success) throw new ModelCallError(`Model output couldn't be parsed: ${parsed.error.message}`, true, usage);
    return { output: parsed.data as z.infer<S>, usage, model: data.model ?? req.model };
  }
}
