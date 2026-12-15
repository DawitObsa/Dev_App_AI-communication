import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_HOST: z.string().default("127.0.0.1"),
  API_PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  API_STORAGE: z.enum(["memory", "mongo"]).default("memory"),
  MONGODB_URI: z.string().optional(),
  WEB_ORIGIN: z.string().url().default("http://localhost:3000"),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform((value: "true" | "false") => value === "true"),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1_000).default(20),
  TRANSLATION_PROVIDER_URL: z.preprocess((value) => value === "" ? undefined : value, z.string().url().optional()),
  TRANSLATION_PROVIDER_API_KEY: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
});

export type AppConfig = {
  nodeEnv: "development" | "test" | "production";
  host: string;
  port: number;
  storage: "memory" | "mongo";
  mongoUri?: string;
  webOrigin: string;
  cookieSecure: boolean;
  sessionTtlMs: number;
  authRateLimitMax: number;
  translationProviderUrl?: string;
  translationProviderApiKey?: string;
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
  return {
    nodeEnv: parsed.NODE_ENV,
    host: parsed.API_HOST,
    port: parsed.API_PORT,
    storage: parsed.API_STORAGE,
    mongoUri: parsed.MONGODB_URI,
    webOrigin: parsed.WEB_ORIGIN,
    cookieSecure: parsed.COOKIE_SECURE,
    sessionTtlMs: parsed.SESSION_TTL_DAYS * 24 * 60 * 60 * 1_000,
    authRateLimitMax: parsed.AUTH_RATE_LIMIT_MAX,
    translationProviderUrl: parsed.TRANSLATION_PROVIDER_URL,
    translationProviderApiKey: parsed.TRANSLATION_PROVIDER_API_KEY,
  };
}
