import type { AppConfig } from "./config.js";

export type TranslationInput = { sourceLanguage: string; targetLanguage: string; text: string };
export type TranslationResult = { text: string; sourceLanguage: string; targetLanguage: string; provider: string; model?: string; confidence?: number };

export interface Translator {
  translate(input: TranslationInput): Promise<TranslationResult>;
}

export class TranslationProviderError extends Error {
  readonly code = "translation_provider_error";
  constructor(message: string) { super(message); this.name = "TranslationProviderError"; }
}

type LibreTranslateResponse = { translatedText?: unknown; detectedLanguage?: { language?: unknown } };

export class LibreTranslateAdapter implements Translator {
  constructor(private readonly endpoint: string, private readonly apiKey?: string, private readonly timeoutMs = 15_000) {}

  async translate(input: TranslationInput): Promise<TranslationResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(`${this.endpoint.replace(/\/$/, "")}/translate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ q: input.text, source: input.sourceLanguage, target: input.targetLanguage, format: "text", ...(this.apiKey ? { api_key: this.apiKey } : {}) }),
        signal: controller.signal,
      });
      if (!response.ok) throw new TranslationProviderError(`Translation provider returned HTTP ${response.status}`);
      const body = await response.json() as LibreTranslateResponse;
      if (typeof body.translatedText !== "string" || body.translatedText.trim().length === 0) throw new TranslationProviderError("Translation provider returned an invalid response");
      return { text: body.translatedText, sourceLanguage: input.sourceLanguage, targetLanguage: input.targetLanguage, provider: "libretranslate-compatible", model: typeof body.detectedLanguage?.language === "string" ? body.detectedLanguage.language : undefined };
    } catch (error) {
      if (error instanceof TranslationProviderError) throw error;
      if (error instanceof Error && error.name === "AbortError") throw new TranslationProviderError("Translation provider timed out");
      throw new TranslationProviderError("Translation provider could not be reached");
    } finally {
      clearTimeout(timeout);
    }
  }
}

export function createTranslator(config: AppConfig): Translator | null {
  return config.translationProviderUrl ? new LibreTranslateAdapter(config.translationProviderUrl, config.translationProviderApiKey) : null;
}
