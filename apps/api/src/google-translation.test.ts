import { describe, expect, it, vi } from "vitest";
import { TranslationOrchestrator } from "./translation.js";
import { GoogleTranslationAdapter } from "./google-translation.js";

const input = { sourceLanguage: "om" as const, targetLanguage: "ar" as const, text: "Akkam jirtu?" };
const authFactory = async () => ({ getAccessToken: async () => ({ token: "test-token" }) });

describe("Google Cloud Translation NMT adapter", () => {
  it("translates through the Advanced API shape without exposing credentials", async () => {
    const fetchImpl = vi.fn(async (url: URL | RequestInfo, init?: RequestInit) => {
      expect(String(url)).toBe("https://translation.googleapis.com/v3/projects/test-project/locations/global:translateText");
      expect(init?.headers).toMatchObject({ authorization: "Bearer test-token" });
      expect(JSON.parse(String(init?.body))).toMatchObject({ sourceLanguageCode: "om", targetLanguageCode: "ar", mimeType: "text/plain" });
      return new Response(JSON.stringify({ translations: [{ translatedText: "كيف حالك؟", model: "projects/test-project/locations/global/models/general/nmt" }] }), { status: 200 });
    });
    const result = await new GoogleTranslationAdapter({ projectId: "test-project", authFactory, fetchImpl }).translate(input);
    expect(result).toMatchObject({ text: "كيف حالك؟", provider: "google-cloud-translation-nmt" });
  });

  it("rejects unsupported directions before a provider request", async () => {
    const fetchImpl = vi.fn();
    const adapter = new GoogleTranslationAdapter({ projectId: "test-project", authFactory, fetchImpl });
    expect(adapter.supports("om", "om")).toBe(false);
    await expect(new TranslationOrchestrator(adapter).translate({ ...input, sourceLanguage: "fr", targetLanguage: "fr" })).rejects.toMatchObject({ code: "unsupported_language_pair" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("maps an authentication failure without retrying it", async () => {
    const fetchImpl = vi.fn();
    const adapter = new GoogleTranslationAdapter({ projectId: "test-project", authFactory: async () => { throw new Error("ADC unavailable"); }, fetchImpl });
    await expect(adapter.translate(input)).rejects.toMatchObject({ code: "provider_authentication_failed", retryable: false });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("bounds a provider request timeout", async () => {
    const adapter = new GoogleTranslationAdapter({ projectId: "test-project", timeoutMs: 10, authFactory, fetchImpl: async () => new Promise<Response>(() => undefined) });
    await expect(adapter.translate(input)).rejects.toMatchObject({ code: "provider_timeout" });
  });

  it("rejects a successful HTTP response with an invalid payload", async () => {
    const adapter = new GoogleTranslationAdapter({ projectId: "test-project", authFactory, fetchImpl: async () => new Response(JSON.stringify({ translations: [] }), { status: 200 }) });
    await expect(adapter.translate(input)).rejects.toMatchObject({ code: "provider_invalid_response" });
  });
});
