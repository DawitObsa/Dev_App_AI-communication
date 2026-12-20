import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

describe("API environment configuration", () => {
  it("keeps local development on the memory store by default", () => {
    const config = loadConfig({});
    expect(config.nodeEnv).toBe("development");
    expect(config.host).toBe("127.0.0.1");
    expect(config.port).toBe(4000);
    expect(config.storage).toBe("memory");
    expect(config.cookieSecure).toBe(false);
    expect(config.cookieSameSite).toBe("lax");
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
    expect(config.host).toBe("0.0.0.0");
    expect(config.storage).toBe("mongo");
    expect(config.cookieSecure).toBe(true);
  });

  it("accepts strict and secure none cookie policies", () => {
    expect(loadConfig({ COOKIE_SAME_SITE: "strict" }).cookieSameSite).toBe("strict");
    expect(loadConfig({ COOKIE_SAME_SITE: "none", COOKIE_SECURE: "true" }).cookieSameSite).toBe("none");
  });

  it("rejects insecure none and invalid cookie policies", () => {
    expect(() => loadConfig({ COOKIE_SAME_SITE: "none" })).toThrow("COOKIE_SECURE=true");
    expect(() => loadConfig({ COOKIE_SAME_SITE: "invalid" })).toThrow();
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

  it("uses PORT before API_PORT and keeps API_PORT as the fallback", () => {
    expect(loadConfig({ PORT: "8080" }).port).toBe(8080);
    expect(loadConfig({ API_PORT: "4321" }).port).toBe(4321);
    expect(loadConfig({ PORT: "8080", API_PORT: "4321" }).port).toBe(8080);
  });

  it("rejects invalid and out-of-range PORT and API_PORT values", () => {
    expect(() => loadConfig({ PORT: "not-a-port" })).toThrow();
    expect(() => loadConfig({ PORT: "" })).toThrow();
    expect(() => loadConfig({ PORT: "4000.5" })).toThrow();
    expect(() => loadConfig({ PORT: "-1" })).toThrow();
    expect(() => loadConfig({ PORT: "0" })).toThrow();
    expect(() => loadConfig({ PORT: "65536" })).toThrow();
    expect(() => loadConfig({ API_PORT: "not-a-port" })).toThrow();
    expect(() => loadConfig({ API_PORT: "" })).toThrow();
    expect(() => loadConfig({ API_PORT: "4000.5" })).toThrow();
    expect(() => loadConfig({ API_PORT: "-1" })).toThrow();
    expect(() => loadConfig({ API_PORT: "0" })).toThrow();
    expect(() => loadConfig({ API_PORT: "65536" })).toThrow();
  });
});
