import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ClaudeCopywriter, CopyError } from "./copywriter";

const schema = z.object({ seo: z.object({ title: z.object({ ka: z.string() }) }) });
const request = { schema, userMessage: "data", model: "claude-opus-5-5", effort: "medium" as const, maxTokens: 16000, signal: new AbortController().signal };

/** Fake Anthropic API: returns a canned message and records what was sent. No network, no key. */
function fakeApi(message: { text?: string; stop_reason?: string; status?: number }) {
  const sent: { url: string; headers: Headers; body: Record<string, unknown> }[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    sent.push({ url: String(input), headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) });
    if (message.status) {
      return new Response(JSON.stringify({ type: "error", error: { type: "api_error", message: "boom" } }), {
        status: message.status,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(
      JSON.stringify({
        id: "msg_1",
        type: "message",
        role: "assistant",
        model: "claude-opus-5-5",
        content: message.text === undefined ? [] : [{ type: "text", text: message.text }],
        stop_reason: message.stop_reason ?? "end_turn",
        stop_sequence: null,
        usage: { input_tokens: 1200, output_tokens: 800, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }) as typeof fetch;
  return { writer: new ClaudeCopywriter("test-key", { fetch: fetchImpl }), sent };
}

describe("ClaudeCopywriter", () => {
  it("sends structured output, effort, cache and refusal fallback, and parses the answer", async () => {
    const { writer, sent } = fakeApi({ text: JSON.stringify({ seo: { title: { ka: "სათაური" } } }) });
    const result = await writer.write(request);

    expect(result.copy).toEqual({ seo: { title: { ka: "სათაური" } } });
    expect(result.usage).toMatchObject({ model: "claude-opus-5-5", inputTokens: 1200, outputTokens: 800 });

    const { body, headers } = sent[0];
    expect(body).toMatchObject({ model: "claude-opus-5-5", max_tokens: 16000, fallbacks: "default" });
    expect(body.output_config).toMatchObject({ effort: "medium", format: { type: "json_schema" } });
    expect((body.system as { cache_control?: unknown }[])[0].cache_control).toEqual({ type: "ephemeral" });
    expect(headers.get("anthropic-beta")).toContain("server-side-fallback-2026-07-01");
    expect(body).not.toHaveProperty("thinking");
  });

  it("reports refusals and truncation with their token usage", async () => {
    await expect(fakeApi({ stop_reason: "refusal", text: "" }).writer.write(request)).rejects.toMatchObject({
      code: "refused",
      usage: { outputTokens: 800 },
    });
    await expect(fakeApi({ stop_reason: "max_tokens", text: "{" }).writer.write(request)).rejects.toMatchObject({
      code: "truncated",
    });
  });

  it("rejects answers that are not valid JSON or do not match the schema", async () => {
    await expect(fakeApi({ text: "not json" }).writer.write(request)).rejects.toMatchObject({ code: "invalid_output" });
    await expect(fakeApi({ text: JSON.stringify({ seo: {} }) }).writer.write(request)).rejects.toMatchObject({
      code: "invalid_output",
      usage: { inputTokens: 1200 },
    });
  });

  it("maps rejected credentials and API errors to stable codes", async () => {
    const auth = await fakeApi({ status: 401 }).writer.write(request).catch((e: unknown) => e);
    expect(auth).toBeInstanceOf(CopyError);
    expect(auth).toMatchObject({ code: "ai_unavailable" });
    const bad = await fakeApi({ status: 400 }).writer.write(request).catch((e: unknown) => e);
    expect(bad).toMatchObject({ code: "provider_error" });
  });

  it("stops when the time for the request is up, without trying again", async () => {
    let calls = 0;
    const silent = ((_url: unknown, init?: RequestInit) => {
      calls++;
      return new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError"))));
    }) as typeof fetch;
    const writer = new ClaudeCopywriter("test-key", { fetch: silent });
    await expect(writer.write({ ...request, signal: AbortSignal.timeout(50) })).rejects.toMatchObject({ code: "timed_out" });
    expect(calls).toBe(1);
  });
});
