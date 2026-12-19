import { afterEach, describe, expect, it, vi } from "vitest";
import { LibreTranslateAdapter, TranslationOrchestrator, TranslationProviderError, type Translator } from "./translation.js";

afterEach(() => vi.restoreAllMocks());

const DEFAULT_POLICY = { maxInputCharacters: 20_000, maxRequestsPerMinute: 20, maxCharactersPerMinute: 100_000, timeoutMs: 15_000, maxAttempts: 2, circuitBreakerFailureThreshold: 3, circuitBreakerOpenMs: 30_000 } as const;

describe("LibreTranslate-compatible adapter", () => {
  it("returns structured translated text from a configured endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ translatedText: "Akkam" }) });
    vi.stubGlobal("fetch", fetchMock);
    const result = await new LibreTranslateAdapter("http://translator.test", "server-only-key").translate({ sourceLanguage: "ar", targetLanguage: "om", text: "Hello" });
    expect(result).toMatchObject({ text: "Akkam", sourceLanguage: "ar", targetLanguage: "om", provider: "libretranslate-compatible" });
    expect(fetchMock.mock.calls[0][1].body).toContain("server-only-key");
  });

  it("turns provider failures into a safe error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await expect(new LibreTranslateAdapter("http://translator.test").translate({ sourceLanguage: "ar", targetLanguage: "om", text: "Hello" })).rejects.toThrow("HTTP 503");
  });
});
describe("provider-neutral translation orchestration", () => {
  const input = { sourceLanguage: "om" as const, targetLanguage: "ar" as const, text: "Akkam jirtu?" };

  function provider(overrides: Partial<Translator> = {}): Translator {
    return {
      id: "mock-provider",
      supports: () => true,
      translate: async (request) => ({ text: "كيف حالك؟", sourceLanguage: request.sourceLanguage, targetLanguage: request.targetLanguage, provider: "mock-provider" }),
      ...overrides,
    };
  }

  it("returns a structured result from a supported provider", async () => {
    const result = await new TranslationOrchestrator(provider()).translate(input, { usageKey: "test-user" });
    expect(result).toMatchObject({ status: "translated", text: "كيف حالك؟", sourceLanguage: "om", targetLanguage: "ar", provider: "mock-provider" });
    expect(result.latencyMs).toEqual(expect.any(Number));
  });

  it("rejects an unsupported provider direction explicitly", async () => {
    const service = new TranslationOrchestrator(provider({ supports: () => false }));
    await expect(service.translate(input)).rejects.toMatchObject({ code: "unsupported_language_pair", httpStatus: 422 });
  });

  it("converts a provider timeout into a bounded structured error", async () => {
    const service = new TranslationOrchestrator(provider({ translate: () => new Promise(() => undefined) }), { maxInputCharacters: 100, maxRequestsPerMinute: 10, maxCharactersPerMinute: 1_000, timeoutMs: 5, maxAttempts: 1, circuitBreakerFailureThreshold: 3, circuitBreakerOpenMs: 30_000 });
    await expect(service.translate(input)).rejects.toMatchObject({ code: "provider_timeout", httpStatus: 504 });
  });

  it("rejects an invalid provider response instead of fabricating text", async () => {
    const service = new TranslationOrchestrator(provider({ translate: async (request) => ({ text: "", sourceLanguage: request.sourceLanguage, targetLanguage: request.targetLanguage, provider: "mock-provider" }) }));
    await expect(service.translate(input)).rejects.toMatchObject({ code: "provider_invalid_response", httpStatus: 502 });
  });

  it("surfaces unavailable providers without returning a translation", async () => {
    const service = new TranslationOrchestrator(provider({ translate: async () => { throw new TranslationProviderError("provider_unavailable", "mock unavailable"); } }), { ...DEFAULT_POLICY, maxAttempts: 1 });
    await expect(service.translate(input)).rejects.toMatchObject({ code: "provider_unavailable", httpStatus: 502 });
  });

  it("enforces request size, usage and request-rate limits", async () => {
    const service = new TranslationOrchestrator(provider(), { maxInputCharacters: 5, maxRequestsPerMinute: 1, maxCharactersPerMinute: 5, timeoutMs: 50, maxAttempts: 1, circuitBreakerFailureThreshold: 3, circuitBreakerOpenMs: 30_000 });
    await expect(service.translate({ ...input, text: "too long" })).rejects.toMatchObject({ code: "translation_request_too_large", httpStatus: 413 });
    const first = await service.translate({ ...input, text: "Hi" }, { usageKey: "same-user" });
    expect(first.status).toBe("translated");
    await expect(service.translate({ ...input, text: "Hi" }, { usageKey: "same-user" })).rejects.toMatchObject({ code: "translation_rate_limited", httpStatus: 429 });
  });

  it("performs only bounded retries and opens the circuit after repeated failures", async () => {
    let attempts = 0;
    const retrying = new TranslationOrchestrator(provider({ translate: async (request) => {
      attempts += 1;
      if (attempts === 1) throw new TranslationProviderError("provider_unavailable", "temporary failure");
      return { text: "retry succeeded", sourceLanguage: request.sourceLanguage, targetLanguage: request.targetLanguage, provider: "mock-provider" };
    } }), { ...DEFAULT_POLICY, maxAttempts: 2 });
    await expect(retrying.translate(input)).resolves.toMatchObject({ text: "retry succeeded" });
    expect(attempts).toBe(2);

    let circuitCalls = 0;
    const circuit = new TranslationOrchestrator(provider({ translate: async () => { circuitCalls += 1; throw new TranslationProviderError("provider_unavailable", "down"); } }), { ...DEFAULT_POLICY, maxAttempts: 1, circuitBreakerFailureThreshold: 1 });
    await expect(circuit.translate(input)).rejects.toMatchObject({ code: "provider_unavailable" });
    await expect(circuit.translate(input)).rejects.toMatchObject({ code: "provider_unavailable", httpStatus: 503 });
    expect(circuitCalls).toBe(1);
  });
});
