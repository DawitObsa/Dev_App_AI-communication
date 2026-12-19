import { LANGUAGE_OPTIONS, type LanguageCode } from "@uac/contracts";
import { getDirectionCapabilities } from "@uac/language-registry";
import { TranslationProviderError, type ProviderTranslationResult, type TranslationInput, type Translator } from "./translation.js";

type AccessTokenResult = { token?: string | null } | string | null;
export type GoogleAuthClient = { getAccessToken(): Promise<AccessTokenResult> };
export type GoogleAuthFactory = () => Promise<GoogleAuthClient>;
export type GoogleFetch = typeof fetch;

export type GoogleTranslationAdapterOptions = {
  projectId: string;
  location?: string;
  timeoutMs?: number;
  authFactory?: GoogleAuthFactory;
  fetchImpl?: GoogleFetch;
};

const GOOGLE_SUPPORTED_LANGUAGES = new Set<LanguageCode>(LANGUAGE_OPTIONS.map((language) => language.code));

async function createApplicationDefaultAuthClient(): Promise<GoogleAuthClient> {
  const { GoogleAuth } = await import("google-auth-library");
  const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-platform"] });
  return auth.getClient() as Promise<GoogleAuthClient>;
}

function bounded<T>(operation: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new TranslationProviderError("provider_timeout", "Google Cloud Translation timed out", 504, true)), timeoutMs);
    operation.then((value) => { clearTimeout(timer); resolve(value); }, (error) => { clearTimeout(timer); reject(error); });
  });
}

type GoogleTranslateResponse = {
  translations?: Array<{ translatedText?: unknown; model?: unknown }>;
};

export class GoogleTranslationAdapter implements Translator {
  readonly id = "google-cloud-translation-nmt";
  private readonly projectId: string;
  private readonly location: string;
  private readonly timeoutMs: number;
  private readonly authFactory: GoogleAuthFactory;
  private readonly fetchImpl: GoogleFetch;
  private authClientPromise?: Promise<GoogleAuthClient>;

  constructor(options: GoogleTranslationAdapterOptions) {
    this.projectId = options.projectId;
    this.location = options.location ?? "global";
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.authFactory = options.authFactory ?? createApplicationDefaultAuthClient;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  supports(sourceLanguage: LanguageCode, targetLanguage: LanguageCode): boolean {
    return sourceLanguage !== targetLanguage && GOOGLE_SUPPORTED_LANGUAGES.has(sourceLanguage) && GOOGLE_SUPPORTED_LANGUAGES.has(targetLanguage) && Boolean(getDirectionCapabilities(sourceLanguage, targetLanguage));
  }

  async translate(input: TranslationInput): Promise<ProviderTranslationResult> {
    if (!this.supports(input.sourceLanguage, input.targetLanguage)) {
      throw new TranslationProviderError("provider_unavailable", "Google Cloud Translation does not support this language direction", 503, false);
    }

    let accessToken: string;
    try {
      this.authClientPromise ??= this.authFactory();
      const authClient = await bounded(this.authClientPromise, this.timeoutMs);
      const tokenResult = await bounded(authClient.getAccessToken(), this.timeoutMs);
      const token = typeof tokenResult === "string" ? tokenResult : tokenResult?.token ?? null;
      if (!token) throw new TranslationProviderError("provider_authentication_failed", "Google Cloud Translation authentication failed", 502, false);
      accessToken = token;
    } catch (error) {
      if (error instanceof TranslationProviderError) throw error;
      throw new TranslationProviderError("provider_authentication_failed", "Google Cloud Translation authentication failed", 502, false);
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    const parent = `projects/${this.projectId}/locations/${this.location}`;
    try {
      const response = await bounded(this.fetchImpl(`https://translation.googleapis.com/v3/${parent}:translateText`, {
        method: "POST",
        headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
        body: JSON.stringify({ contents: [input.text], mimeType: "text/plain", sourceLanguageCode: input.sourceLanguage, targetLanguageCode: input.targetLanguage, model: `${parent}/models/general/nmt` }),
        signal: controller.signal,
      }), this.timeoutMs);
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) throw new TranslationProviderError("provider_authentication_failed", "Google Cloud Translation authentication failed", 502, false);
        if (response.status === 429) throw new TranslationProviderError("provider_rate_limited", "Google Cloud Translation rate limit exceeded", 429, true);
        throw new TranslationProviderError("provider_unavailable", `Google Cloud Translation returned HTTP ${response.status}`, 502, response.status >= 500);
      }
      let body: GoogleTranslateResponse;
      try {
        body = await response.json() as GoogleTranslateResponse;
      } catch {
        throw new TranslationProviderError("provider_invalid_response", "Google Cloud Translation returned invalid JSON");
      }
      const translation = body.translations?.[0];
      if (!translation || typeof translation.translatedText !== "string" || translation.translatedText.trim().length === 0) {
        throw new TranslationProviderError("provider_invalid_response", "Google Cloud Translation returned no translated text");
      }
      return {
        text: translation.translatedText,
        sourceLanguage: input.sourceLanguage,
        targetLanguage: input.targetLanguage,
        provider: this.id,
        model: typeof translation.model === "string" ? translation.model : `${parent}/models/general/nmt`,
      };
    } catch (error) {
      if (error instanceof TranslationProviderError) throw error;
      if (error instanceof Error && error.name === "AbortError") throw new TranslationProviderError("provider_timeout", "Google Cloud Translation timed out", 504, true);
      throw new TranslationProviderError("provider_unavailable", "Google Cloud Translation could not be reached", 502, true);
    } finally {
      clearTimeout(timeout);
    }
  }
}

export function createGoogleTranslationAdapter(options: GoogleTranslationAdapterOptions): GoogleTranslationAdapter {
  return new GoogleTranslationAdapter(options);
}
