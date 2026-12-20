import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_HOST: z.string().optional(),
  // Render supplies PORT. API_PORT remains the local/deployment fallback.
  PORT: z.coerce.number().int().min(1).max(65_535).optional(),
  API_PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  API_STORAGE: z.enum(["memory", "mongo"]).default("memory"),
  MONGODB_URI: z.string().optional(),
  WEB_ORIGIN: z.string().url().default("http://localhost:3000"),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform((value: "true" | "false") => value === "true"),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1_000).default(20),
  DATA_RETENTION_DAYS: z.coerce.number().int().min(0).max(3_650).default(0),
  DATA_RETENTION_CLEANUP_ENABLED: z.enum(["true", "false"]).default("false").transform((value: "true" | "false") => value === "true"),
  DATA_RETENTION_BATCH_SIZE: z.coerce.number().int().min(1).max(1_000).default(100),
  TRANSLATION_PROVIDER_URL: z.preprocess((value) => value === "" ? undefined : value, z.string().url().optional()),
  TRANSLATION_PROVIDER_API_KEY: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
  GOOGLE_TRANSLATE_ENABLED: z.enum(["true", "false"]).default("false").transform((value: "true" | "false") => value === "true"),
  GOOGLE_TRANSLATE_PROJECT_ID: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
  GOOGLE_TRANSLATE_LOCATION: z.string().min(1).default("global"),
});

export type AppConfig = {
  nodeEnv: "development" | "test" | "production";
  host: string;
  port: number;
  storage: "memory" | "mongo";
  mongoUri?: string;
  webOrigin: string;
  cookieSecure: boolean;
  cookieSameSite: "lax" | "strict" | "none";
  sessionTtlMs: number;
  authRateLimitMax: number;
  dataRetentionDays: number | null;
  retentionCleanupEnabled: boolean;
  retentionBatchSize: number;
  translationProviderUrl?: string;
  translationProviderApiKey?: string;
  googleTranslateEnabled: boolean;
  googleTranslateProjectId?: string;
  googleTranslateLocation: string;
};

export function loadConfig(environment: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = environmentSchema.parse(environment);
  if (parsed.API_STORAGE === "mongo" && !parsed.MONGODB_URI) {
    throw new Error("MONGODB_URI is required when API_STORAGE=mongo");
  }
  if (parsed.NODE_ENV === "production") {
    if (parsed.API_STORAGE !== "mongo") throw new Error("API_STORAGE=mongo is required in production");
    if (!parsed.COOKIE_SECURE) throw new Error("COOKIE_SECURE=true is required in production");
    if (!parsed.WEB_ORIGIN.startsWith("https://")) throw new Error("WEB_ORIGIN must use HTTPS in production");
  }
  if (parsed.COOKIE_SAME_SITE === "none" && !parsed.COOKIE_SECURE) {
    throw new Error("COOKIE_SECURE=true is required when COOKIE_SAME_SITE=none");
  }
  if (parsed.DATA_RETENTION_CLEANUP_ENABLED && parsed.DATA_RETENTION_DAYS === 0) {
    throw new Error("DATA_RETENTION_DAYS must be greater than zero when cleanup is enabled");
  }
  if (parsed.GOOGLE_TRANSLATE_ENABLED && !parsed.GOOGLE_TRANSLATE_PROJECT_ID) {
    throw new Error("GOOGLE_TRANSLATE_PROJECT_ID is required when GOOGLE_TRANSLATE_ENABLED=true");
  }
  const host = parsed.API_HOST ?? (parsed.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
  return {
    nodeEnv: parsed.NODE_ENV,
    host,
    port: parsed.PORT ?? parsed.API_PORT,
    storage: parsed.API_STORAGE,
    mongoUri: parsed.MONGODB_URI,
    webOrigin: parsed.WEB_ORIGIN,
    cookieSecure: parsed.COOKIE_SECURE,
    cookieSameSite: parsed.COOKIE_SAME_SITE,
    sessionTtlMs: parsed.SESSION_TTL_DAYS * 24 * 60 * 60 * 1_000,
    authRateLimitMax: parsed.AUTH_RATE_LIMIT_MAX,
    dataRetentionDays: parsed.DATA_RETENTION_DAYS === 0 ? null : parsed.DATA_RETENTION_DAYS,
    retentionCleanupEnabled: parsed.DATA_RETENTION_CLEANUP_ENABLED,
    retentionBatchSize: parsed.DATA_RETENTION_BATCH_SIZE,
    translationProviderUrl: parsed.TRANSLATION_PROVIDER_URL,
    translationProviderApiKey: parsed.TRANSLATION_PROVIDER_API_KEY,
    googleTranslateEnabled: parsed.GOOGLE_TRANSLATE_ENABLED,
    googleTranslateProjectId: parsed.GOOGLE_TRANSLATE_PROJECT_ID,
    googleTranslateLocation: parsed.GOOGLE_TRANSLATE_LOCATION,
  };
}
