import type { TranslationUsagePolicy } from "@uac/contracts";
import { getDirectionCapabilities, type LanguageCode, type TranslationCapabilityOverride } from "@uac/language-registry";
import type { AppConfig } from "./config.js";
import { createGoogleTranslationAdapter } from "./google-translation.js";

export type TranslationInput = { sourceLanguage: LanguageCode; targetLanguage: LanguageCode; text: string };
export type TranslationExecutionContext = { usageKey?: string };

export type TranslationResult = {
  status: "translated";
  text: string;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  provider: string;
  model?: string;
  confidence?: number;
  latencyMs: number;
};

export type ProviderTranslationResult = Omit<TranslationResult, "status" | "latencyMs"> & {
  status?: "translated";
  latencyMs?: number;
};

export type TranslationErrorCode =
  | "unsupported_language_pair"
  | "translation_request_too_large"
  | "translation_rate_limited"
  | "translation_usage_limited"
  | "provider_timeout"
  | "provider_invalid_response"
  | "provider_unavailable"
  | "provider_rate_limited"
  | "provider_authentication_failed";

type ProviderErrorCode = Exclude<TranslationErrorCode, "unsupported_language_pair" | "translation_request_too_large" | "translation_rate_limited" | "translation_usage_limited">;

export type TranslationPolicy = TranslationUsagePolicy & {
  timeoutMs: number;
  maxAttempts: number;
  circuitBreakerFailureThreshold: number;
  circuitBreakerOpenMs: number;
};

export const DEFAULT_TRANSLATION_POLICY: Readonly<TranslationPolicy> = {
  maxInputCharacters: 20_000,
  maxRequestsPerMinute: 20,
  maxCharactersPerMinute: 100_000,
  timeoutMs: 15_000,
  maxAttempts: 2,
  circuitBreakerFailureThreshold: 3,
  circuitBreakerOpenMs: 30_000,
};

export interface Translator {
  readonly id?: string;
  getCapabilities?(): readonly TranslationCapabilityOverride[];
  supports?(sourceLanguage: LanguageCode, targetLanguage: LanguageCode): boolean;
  translate(input: TranslationInput, context?: TranslationExecutionContext): Promise<ProviderTranslationResult>;
}

export class TranslationError extends Error {
  readonly name: string = "TranslationError";

  constructor(readonly code: TranslationErrorCode, message: string, readonly httpStatus: number, readonly retryable = false) {
    super(message);
  }
}

export class TranslationProviderError extends TranslationError {
  readonly name: string = "TranslationProviderError";

  constructor(code: ProviderErrorCode, message: string, httpStatus = 502, retryable = code === "provider_timeout" || code === "provider_unavailable") {
    super(code, message, httpStatus, retryable);
  }
}

type UsageWindow = { startedAt: number; requests: number; characters: number };
type CircuitState = { failures: number; openUntil: number };

function withTimeout<T>(operation: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new TranslationProviderError("provider_timeout", "Translation provider timed out", 504)), timeoutMs);
    operation.then((value) => { clearTimeout(timeout); resolve(value); }, (error) => { clearTimeout(timeout); reject(error); });
  });
}

function normalizeProviderResult(result: ProviderTranslationResult, input: TranslationInput, provider: Translator, latencyMs: number): TranslationResult {
  if (!result || typeof result.text !== "string" || result.text.trim().length === 0) {
    throw new TranslationProviderError("provider_invalid_response", "Translation provider returned an invalid response");
  }
  if (result.sourceLanguage !== input.sourceLanguage || result.targetLanguage !== input.targetLanguage) {
    throw new TranslationProviderError("provider_invalid_response", "Translation provider returned mismatched language metadata");
  }
  return {
    status: "translated",
    text: result.text,
    sourceLanguage: input.sourceLanguage,
    targetLanguage: input.targetLanguage,
    provider: result.provider || provider.id || "unknown-provider",
    ...(result.model ? { model: result.model } : {}),
    ...(result.confidence === undefined ? {} : { confidence: result.confidence }),
    latencyMs,
  };
}

export class TranslationOrchestrator implements Translator {
  readonly id = "translation-orchestrator";
  private readonly providers: readonly Translator[];
  private readonly policy: Readonly<TranslationPolicy>;
  private readonly usage = new Map<string, UsageWindow>();
  private readonly circuits = new Map<Translator, CircuitState>();

  constructor(provider: Translator | readonly Translator[], policy: TranslationPolicy = DEFAULT_TRANSLATION_POLICY) {
    this.providers = Array.isArray(provider) ? provider : [provider];
    this.policy = policy;
  }

  supports(sourceLanguage: LanguageCode, targetLanguage: LanguageCode): boolean {
    return this.providers.some((provider) => !provider.supports || provider.supports(sourceLanguage, targetLanguage));
  }

  capabilityOverrides(): TranslationCapabilityOverride[] {
    return this.providers.flatMap((provider) => provider.getCapabilities?.() ?? []);
  }

  async translate(input: TranslationInput, context: TranslationExecutionContext = {}): Promise<TranslationResult> {
    if (input.text.length > this.policy.maxInputCharacters) {
      throw new TranslationError("translation_request_too_large", "Translation request exceeds the maximum input size.", 413);
    }
    if (!getDirectionCapabilities(input.sourceLanguage, input.targetLanguage)) {
      throw new TranslationError("unsupported_language_pair", "This language direction is not supported.", 422);
    }
    this.consumeUsage(context.usageKey ?? "global", input.text.length);
    const provider = this.selectProvider(input.sourceLanguage, input.targetLanguage);
    const startedAt = Date.now();
    let lastError: TranslationError | undefined;
    for (let attempt = 0; attempt < this.policy.maxAttempts; attempt += 1) {
      try {
        const result = await withTimeout(provider.translate(input, context), this.policy.timeoutMs);
        const normalized = normalizeProviderResult(result, input, provider, Date.now() - startedAt);
        this.resetCircuit(provider);
        return normalized;
      } catch (error) {
        lastError = error instanceof TranslationError ? error : new TranslationProviderError("provider_unavailable", "Translation provider could not be reached");
        if (!lastError.retryable || attempt + 1 >= this.policy.maxAttempts) {
          this.recordFailure(provider);
          throw lastError;
        }
      }
    }
    if (lastError) throw lastError;
    throw new TranslationProviderError("provider_unavailable", "Translation provider could not be reached");
  }

  private selectProvider(sourceLanguage: LanguageCode, targetLanguage: LanguageCode): Translator {
    for (const provider of this.providers) {
      const circuit = this.circuits.get(provider);
      if (circuit && circuit.openUntil > Date.now()) continue;
      if (!provider.supports || provider.supports(sourceLanguage, targetLanguage)) return provider;
    }
    if (this.providers.some((provider) => provider.supports?.(sourceLanguage, targetLanguage) === false)) {
      throw new TranslationError("unsupported_language_pair", "This provider does not support the requested language direction.", 422);
    }
    throw new TranslationProviderError("provider_unavailable", "No translation provider is currently available", 503, true);
  }

  private consumeUsage(key: string, characters: number) {
    const now = Date.now();
    const current = this.usage.get(key);
    const window = !current || now - current.startedAt >= 60_000 ? { startedAt: now, requests: 0, characters: 0 } : current;
    if (window.requests >= this.policy.maxRequestsPerMinute) throw new TranslationError("translation_rate_limited", "Translation request rate limit exceeded.", 429, true);
    if (window.characters + characters > this.policy.maxCharactersPerMinute) throw new TranslationError("translation_usage_limited", "Translation usage limit exceeded.", 429, true);
    window.requests += 1;
    window.characters += characters;
    this.usage.set(key, window);
  }

  private recordFailure(provider: Translator) {
    const current = this.circuits.get(provider) ?? { failures: 0, openUntil: 0 };
    current.failures += 1;
    if (current.failures >= this.policy.circuitBreakerFailureThreshold) current.openUntil = Date.now() + this.policy.circuitBreakerOpenMs;
    this.circuits.set(provider, current);
  }

  private resetCircuit(provider: Translator) {
    this.circuits.delete(provider);
  }
}

type LibreTranslateResponse = { translatedText?: unknown; detectedLanguage?: { language?: unknown } };

export class LibreTranslateAdapter implements Translator {
  readonly id = "libretranslate-compatible";

  constructor(private readonly endpoint: string, private readonly apiKey?: string, private readonly timeoutMs = 15_000) {}

  supports(sourceLanguage: LanguageCode, targetLanguage: LanguageCode): boolean {
    return Boolean(getDirectionCapabilities(sourceLanguage, targetLanguage));
  }

  async translate(input: TranslationInput): Promise<ProviderTranslationResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(`${this.endpoint.replace(/\/$/, "")}/translate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ q: input.text, source: input.sourceLanguage, target: input.targetLanguage, format: "text", ...(this.apiKey ? { api_key: this.apiKey } : {}) }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const code = response.status === 429 ? "provider_rate_limited" : "provider_unavailable";
        throw new TranslationProviderError(code, `Translation provider returned HTTP ${response.status}`, response.status === 429 ? 429 : 502, response.status === 429 || response.status >= 500);
      }
      const body = await response.json() as LibreTranslateResponse;
      if (typeof body.translatedText !== "string" || body.translatedText.trim().length === 0) throw new TranslationProviderError("provider_invalid_response", "Translation provider returned an invalid response");
      return { text: body.translatedText, sourceLanguage: input.sourceLanguage, targetLanguage: input.targetLanguage, provider: this.id, model: typeof body.detectedLanguage?.language === "string" ? body.detectedLanguage.language : undefined };
    } catch (error) {
      if (error instanceof TranslationProviderError) throw error;
      if (error instanceof Error && error.name === "AbortError") throw new TranslationProviderError("provider_timeout", "Translation provider timed out", 504, true);
      throw new TranslationProviderError("provider_unavailable", "Translation provider could not be reached", 502, true);
    } finally {
      clearTimeout(timeout);
    }
  }
}

export function createTranslator(config: AppConfig): Translator | null {
  if (config.googleTranslateEnabled && config.googleTranslateProjectId) {
    return createGoogleTranslationAdapter({ projectId: config.googleTranslateProjectId, location: config.googleTranslateLocation });
  }
  return config.translationProviderUrl ? new LibreTranslateAdapter(config.translationProviderUrl, config.translationProviderApiKey) : null;
}
