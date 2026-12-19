import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

describe("API environment configuration", () => {
  it("keeps local development on the memory store by default", () => {
    const config = loadConfig({});
    expect(config.nodeEnv).toBe("development");
    expect(config.storage).toBe("memory");
    expect(config.cookieSecure).toBe(false);
    expect(config.googleTranslateEnabled).toBe(false);
  });

  it("requires MongoDB and secure HTTPS cookies for production", () => {
    expect(() => loadConfig({ NODE_ENV: "production", API_STORAGE: "memory", COOKIE_SECURE: "true", WEB_ORIGIN: "https://app.example.com" })).toThrow("API_STORAGE=mongo");
    expect(() => loadConfig({ NODE_ENV: "production", API_STORAGE: "mongo", MONGODB_URI: "mongodb://test", COOKIE_SECURE: "false", WEB_ORIGIN: "https://app.example.com" })).toThrow("COOKIE_SECURE=true");
    expect(() => loadConfig({ NODE_ENV: "production", API_STORAGE: "mongo", MONGODB_URI: "mongodb://test", COOKIE_SECURE: "true", WEB_ORIGIN: "http://localhost:3000" })).toThrow("WEB_ORIGIN must use HTTPS");
  });

  it("accepts a credential-free production-shaped configuration", () => {
    const config = loadConfig({ NODE_ENV: "production", API_STORAGE: "mongo", MONGODB_URI: "mongodb://test", COOKIE_SECURE: "true", WEB_ORIGIN: "https://app.example.com" });
    expect(config.nodeEnv).toBe("production");
    expect(config.storage).toBe("mongo");
    expect(config.cookieSecure).toBe(true);
  });

  it("keeps retention cleanup disabled unless an explicit positive policy is configured", () => {
    expect(loadConfig({}).dataRetentionDays).toBeNull();
    expect(loadConfig({ DATA_RETENTION_DAYS: "30", DATA_RETENTION_CLEANUP_ENABLED: "true" })).toMatchObject({ dataRetentionDays: 30, retentionCleanupEnabled: true, retentionBatchSize: 100 });
    expect(() => loadConfig({ DATA_RETENTION_CLEANUP_ENABLED: "true" })).toThrow("DATA_RETENTION_DAYS");
  });

  it("requires a project identifier only when Google Translation is explicitly enabled", () => {
    expect(() => loadConfig({ GOOGLE_TRANSLATE_ENABLED: "true" })).toThrow("GOOGLE_TRANSLATE_PROJECT_ID");
    expect(loadConfig({ GOOGLE_TRANSLATE_ENABLED: "true", GOOGLE_TRANSLATE_PROJECT_ID: "project-id" })).toMatchObject({ googleTranslateEnabled: true, googleTranslateLocation: "global" });
  });
});
