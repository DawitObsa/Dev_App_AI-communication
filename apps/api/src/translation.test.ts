import { afterEach, describe, expect, it, vi } from "vitest";
import { LibreTranslateAdapter } from "./translation.js";

afterEach(() => vi.restoreAllMocks());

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
