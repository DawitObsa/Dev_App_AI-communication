import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import type { AppConfig } from "./config.js";
import { MemoryStore } from "./memory-store.js";
import { runConfiguredRetentionCleanup } from "./retention.js";

const config: AppConfig = {
  nodeEnv: "test",
  host: "127.0.0.1",
  port: 4000,
  storage: "memory",
  webOrigin: "http://localhost:3000",
  cookieSecure: false,
  sessionTtlMs: 30 * 24 * 60 * 60 * 1_000,
  authRateLimitMax: 100,
  dataRetentionDays: null,
  retentionCleanupEnabled: false,
  retentionBatchSize: 100,
  cookieSameSite: "lax",
  googleTranslateEnabled: false,
  googleTranslateLocation: "global",
};

const password = "SecurePassword123";

function cookieValue(response: { headers: Record<string, unknown> }, name: string): string {
  const values = response.headers["set-cookie"] as string | string[] | undefined;
  const list = Array.isArray(values) ? values : values ? [values] : [];
  const value = list.find((item) => item.startsWith(`${name}=`));
  if (!value) throw new Error(`Missing cookie ${name}`);
  return value.split(";", 1)[0];
}

function cookieHeader(response: { headers: Record<string, unknown> }, name: string): string {
  const values = response.headers["set-cookie"] as string | string[] | undefined;
  const list = Array.isArray(values) ? values : values ? [values] : [];
  const value = list.find((item) => item.startsWith(`${name}=`));
  if (!value) throw new Error(`Missing cookie ${name}`);
  return value;
}

async function register(app: ReturnType<typeof buildApp>, email: string, client: "web" | "mobile" = "web") {
  const response = await app.inject({ method: "POST", url: "/v1/auth/register", payload: { displayName: "Test User", email, password, client } });
  expect(response.statusCode).toBe(201);
  return { response, body: response.json() as { user: { id: string }; sessionToken?: string } };
}

afterEach(() => undefined);

describe("authentication and persistence boundaries", () => {
  it("exposes a capability registry without advertising unavailable AI", async () => {
    const app = buildApp({ store: new MemoryStore(), config });
    const response = await app.inject({ method: "GET", url: "/v1/capabilities" });
    expect(response.statusCode).toBe(200);
    const direction = response.json().directions.find((item: { sourceLanguage: string; targetLanguage: string }) => item.sourceLanguage === "ar" && item.targetLanguage === "om");
    expect(direction.capabilities["text-translation"]).toBe("not-configured");
    expect(direction.capabilities["offline-translation"]).toBe("unavailable");
    await app.close();
  });

  it("does not fabricate translation when no provider is configured", async () => {
    const app = buildApp({ store: new MemoryStore(), config });
    const registered = await register(app, "translation-unconfigured@example.com", "mobile");
    const response = await app.inject({ method: "POST", url: "/v1/translate", headers: { authorization: `Bearer ${registered.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om", text: "Hello" } });
    expect(response.statusCode).toBe(503);
    expect(response.json().error).toBe("translation_not_configured");
    await app.close();
  });

  it("uses an injected provider adapter without exposing provider credentials", async () => {
    const app = buildApp({ store: new MemoryStore(), config, translator: { translate: async (input) => ({ text: "Akkam", sourceLanguage: input.sourceLanguage, targetLanguage: input.targetLanguage, provider: "test-adapter" }) } });
    const registered = await register(app, "translation-configured@example.com", "mobile");
    const response = await app.inject({ method: "POST", url: "/v1/translate", headers: { authorization: `Bearer ${registered.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om", text: "Hello" } });
    expect(response.statusCode).toBe(200);
    expect(response.json().translation).toMatchObject({ status: "translated", text: "Akkam", sourceLanguage: "ar", targetLanguage: "om", provider: "test-adapter" });
    expect(response.json().translation.latencyMs).toEqual(expect.any(Number));
    expect(response.body).not.toContain("api_key");
    await app.close();
  });

  it("reports only explicit provider capability evidence", async () => {
    const app = buildApp({ store: new MemoryStore(), config, translator: {
      id: "verified-test-provider",
      getCapabilities: () => [{ sourceLanguage: "om", targetLanguage: "ar", status: "available", evidence: ["mock-provider-test"] }],
      supports: () => true,
      translate: async (input) => ({ text: "Akkam", sourceLanguage: input.sourceLanguage, targetLanguage: input.targetLanguage, provider: "verified-test-provider" }),
    } });
    const response = await app.inject({ method: "GET", url: "/v1/capabilities" });
    expect(response.statusCode).toBe(200);
    const snapshot = response.json();
    expect(snapshot.directions.find((item: { sourceLanguage: string; targetLanguage: string }) => item.sourceLanguage === "om" && item.targetLanguage === "ar").capabilities["text-translation"]).toBe("available");
    expect(snapshot.directions.find((item: { sourceLanguage: string; targetLanguage: string }) => item.sourceLanguage === "ar" && item.targetLanguage === "om").capabilities["text-translation"]).toBe("not-configured");
    await app.close();
  });

  it("returns an explicit error for an unsupported language direction", async () => {
    const app = buildApp({ store: new MemoryStore(), config, translator: { supports: () => false, translate: async (input) => ({ text: "never used", sourceLanguage: input.sourceLanguage, targetLanguage: input.targetLanguage, provider: "unsupported-test" }) } });
    const registered = await register(app, "translation-unsupported@example.com", "mobile");
    const response = await app.inject({ method: "POST", url: "/v1/translate", headers: { authorization: `Bearer ${registered.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om", text: "Hello" } });
    expect(response.statusCode).toBe(422);
    expect(response.json().error).toBe("unsupported_language_pair");
    await app.close();
  });

  it("registers, authenticates, and revokes an opaque session", async () => {
    const app = buildApp({ store: new MemoryStore(), config });
    const registered = await register(app, "one@example.com", "mobile");
    expect(registered.body.sessionToken).toBeTruthy();
    const me = await app.inject({ method: "GET", url: "/v1/auth/me", headers: { authorization: `Bearer ${registered.body.sessionToken}` } });
    expect(me.statusCode).toBe(200);
    const logout = await app.inject({ method: "POST", url: "/v1/auth/logout", headers: { authorization: `Bearer ${registered.body.sessionToken}` } });
    expect(logout.statusCode).toBe(204);
    const afterLogout = await app.inject({ method: "GET", url: "/v1/auth/me", headers: { authorization: `Bearer ${registered.body.sessionToken}` } });
    expect(afterLogout.statusCode).toBe(401);
    await app.close();
  });

  it("enforces CSRF on cookie-authenticated mutations", async () => {
    const app = buildApp({ store: new MemoryStore(), config });
    const registered = await register(app, "csrf@example.com");
    const sessionCookie = cookieValue(registered.response, "uac_session");
    const missingCsrf = await app.inject({ method: "POST", url: "/v1/conversations", headers: { cookie: sessionCookie }, payload: { sourceLanguage: "ar", targetLanguage: "om" } });
    expect(missingCsrf.statusCode).toBe(403);
    const csrf = await app.inject({ method: "GET", url: "/v1/auth/csrf", headers: { cookie: sessionCookie } });
    const csrfCookie = cookieValue(csrf, "uac_csrf");
    const csrfToken = csrf.json().csrfToken as string;
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { cookie: `${sessionCookie}; ${csrfCookie}`, "x-csrf-token": csrfToken }, payload: { sourceLanguage: "ar", targetLanguage: "om" } });
    expect(created.statusCode).toBe(201);
    await app.close();
  });

  it("applies the configured cookie policy without a Domain attribute", async () => {
    const app = buildApp({ store: new MemoryStore(), config: { ...config, cookieSameSite: "none", cookieSecure: true } });
    const registered = await register(app, "cookie-policy@example.com");
    const sessionCookie = cookieHeader(registered.response, "uac_session");
    expect(sessionCookie).toContain("HttpOnly");
    expect(sessionCookie).toContain("Secure");
    expect(sessionCookie).toContain("SameSite=None");
    expect(sessionCookie).toContain("Path=/");
    expect(sessionCookie).not.toMatch(/Domain=/i);

    const csrf = await app.inject({ method: "GET", url: "/v1/auth/csrf", headers: { cookie: cookieValue(registered.response, "uac_session") } });
    const csrfCookie = cookieHeader(csrf, "uac_csrf");
    expect(csrfCookie).toContain("Secure");
    expect(csrfCookie).toContain("SameSite=None");
    expect(csrfCookie).toContain("Path=/");
    expect(csrfCookie).not.toContain("HttpOnly");
    expect(csrfCookie).not.toMatch(/Domain=/i);

    const csrfToken = csrf.json().csrfToken as string;
    const logout = await app.inject({ method: "POST", url: "/v1/auth/logout", headers: { cookie: `${cookieValue(registered.response, "uac_session")}; ${cookieValue(csrf, "uac_csrf")}`, "x-csrf-token": csrfToken } });
    expect(logout.statusCode).toBe(204);
    const clearedSession = cookieHeader(logout, "uac_session");
    expect(clearedSession).toContain("Secure");
    expect(clearedSession).toContain("SameSite=None");
    expect(clearedSession).toContain("Path=/");
    expect(clearedSession).not.toMatch(/Domain=/i);
    await app.close();
  });

  it("clears the configured session cookie when deleting a web account", async () => {
    const store = new MemoryStore();
    const app = buildApp({ store, config: { ...config, cookieSameSite: "strict", cookieSecure: true } });
    const registered = await register(app, "cookie-account-deletion@example.com");
    const sessionCookie = cookieValue(registered.response, "uac_session");
    const csrf = await app.inject({ method: "GET", url: "/v1/auth/csrf", headers: { cookie: sessionCookie } });
    const csrfCookie = cookieValue(csrf, "uac_csrf");
    const deleted = await app.inject({
      method: "DELETE",
      url: "/v1/auth/account",
      headers: { cookie: `${sessionCookie}; ${csrfCookie}`, "x-csrf-token": csrf.json().csrfToken as string },
      payload: { password },
    });

    expect(deleted.statusCode).toBe(204);
    expect(await store.findUserByEmail("cookie-account-deletion@example.com")).toBeNull();
    const clearedSession = cookieHeader(deleted, "uac_session");
    expect(clearedSession).toContain("HttpOnly");
    expect(clearedSession).toContain("Secure");
    expect(clearedSession).toContain("SameSite=Strict");
    expect(clearedSession).toContain("Path=/");
    expect(clearedSession).not.toMatch(/Domain=/i);

    const afterDeletion = await app.inject({ method: "GET", url: "/v1/auth/me", headers: { cookie: sessionCookie } });
    expect(afterDeletion.statusCode).toBe(401);
    await app.close();
  });

  it("prevents one user from reading or deleting another user's conversation", async () => {
    const store = new MemoryStore();
    const app = buildApp({ store, config });
    const first = await register(app, "first@example.com", "mobile");
    const second = await register(app, "second@example.com", "mobile");
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${first.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om" } });
    const conversationId = created.json().conversation.id as string;
    const read = await app.inject({ method: "GET", url: `/v1/conversations/${conversationId}`, headers: { authorization: `Bearer ${second.body.sessionToken}` } });
    const deleted = await app.inject({ method: "DELETE", url: `/v1/conversations/${conversationId}`, headers: { authorization: `Bearer ${second.body.sessionToken}` } });
    expect(read.statusCode).toBe(404);
    expect(deleted.statusCode).toBe(404);
    await app.close();
  });

  it("persists messages and prevents cross-user message access", async () => {
    const app = buildApp({ store: new MemoryStore(), config });
    const first = await register(app, "message-owner@example.com", "mobile");
    const second = await register(app, "message-other@example.com", "mobile");
    const auth = (token: string) => ({ authorization: `Bearer ${token}` });
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: auth(first.body.sessionToken as string), payload: { sourceLanguage: "ar", targetLanguage: "om" } });
    const conversationId = created.json().conversation.id as string;
    const message = await app.inject({ method: "POST", url: `/v1/conversations/${conversationId}/messages`, headers: auth(first.body.sessionToken as string), payload: { sourceLanguage: "ar", targetLanguage: "om", originalText: "Hello" } });
    expect(message.statusCode).toBe(201);
    const ownRead = await app.inject({ method: "GET", url: `/v1/conversations/${conversationId}`, headers: auth(first.body.sessionToken as string) });
    const otherRead = await app.inject({ method: "GET", url: `/v1/conversations/${conversationId}/messages`, headers: auth(second.body.sessionToken as string) });
    expect(ownRead.json().messages).toHaveLength(1);
    expect(otherRead.statusCode).toBe(404);
    await app.close();
  });

  it("rejects client-supplied translated text on the ordinary message endpoint", async () => {
    const store = new MemoryStore();
    const app = buildApp({ store, config });
    const owner = await register(app, "client-translation@example.com", "mobile");
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${owner.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om" } });
    const response = await app.inject({ method: "POST", url: `/v1/conversations/${created.json().conversation.id}/messages`, headers: { authorization: `Bearer ${owner.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om", originalText: "Hello", translatedText: "Fabricated translation" } });
    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("validation_error");
    expect(store.messages.size).toBe(0);
    await app.close();
  });

  it("persists only the server-side translation result", async () => {
    const store = new MemoryStore();
    const app = buildApp({ store, config, translator: { translate: async (input) => ({ text: "Server translation", sourceLanguage: input.sourceLanguage, targetLanguage: input.targetLanguage, provider: "test-provider", translationPath: "direct", intermediateLanguages: [] }) } });
    const owner = await register(app, "server-translation@example.com", "mobile");
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${owner.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om" } });
    const response = await app.inject({ method: "POST", url: `/v1/conversations/${created.json().conversation.id}/messages/translate`, headers: { authorization: `Bearer ${owner.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om", originalText: "Hello" } });
    expect(response.statusCode).toBe(201);
    expect(response.json().message.translatedText).toBe("Server translation");
    expect(response.json().translation.text).toBe("Server translation");
    expect(store.messages.size).toBe(1);
    await app.close();
  });

  it("does not persist a message after a failed translation", async () => {
    const store = new MemoryStore();
    const app = buildApp({ store, config, translator: { translate: async () => { throw new Error("provider unavailable"); } } });
    const owner = await register(app, "failed-translation@example.com", "mobile");
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${owner.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om" } });
    const response = await app.inject({ method: "POST", url: `/v1/conversations/${created.json().conversation.id}/messages/translate`, headers: { authorization: `Bearer ${owner.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om", originalText: "Hello" } });
    expect(response.statusCode).toBe(502);
    expect(store.messages.size).toBe(0);
    await app.close();
  });

  it("requires ownership before translating or persisting a message", async () => {
    let calls = 0;
    const store = new MemoryStore();
    const app = buildApp({ store, config, translator: { translate: async (input) => { calls += 1; return { text: "Should not run", sourceLanguage: input.sourceLanguage, targetLanguage: input.targetLanguage, provider: "test-provider" }; } } });
    const owner = await register(app, "translation-owner@example.com", "mobile");
    const other = await register(app, "translation-other@example.com", "mobile");
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${owner.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om" } });
    const response = await app.inject({ method: "POST", url: `/v1/conversations/${created.json().conversation.id}/messages/translate`, headers: { authorization: `Bearer ${other.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om", originalText: "Private" } });
    expect(response.statusCode).toBe(404);
    expect(calls).toBe(0);
    expect(store.messages.size).toBe(0);
    await app.close();
  });

  it("rejects translated messages whose language pair differs from the conversation", async () => {
    const store = new MemoryStore();
    const app = buildApp({ store, config, translator: { translate: async (input) => ({ text: "Should not run", sourceLanguage: input.sourceLanguage, targetLanguage: input.targetLanguage, provider: "test-provider" }) } });
    const owner = await register(app, "translation-pair@example.com", "mobile");
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${owner.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om" } });
    const response = await app.inject({ method: "POST", url: `/v1/conversations/${created.json().conversation.id}/messages/translate`, headers: { authorization: `Bearer ${owner.body.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", originalText: "Mismatched direction" } });
    expect(response.statusCode).toBe(422);
    expect(response.json().error).toBe("conversation_language_pair_mismatch");
    expect(store.messages.size).toBe(0);
    await app.close();
  });

  it("revokes every active session for a user", async () => {
    const app = buildApp({ store: new MemoryStore(), config });
    const registered = await register(app, "revoke-all@example.com", "mobile");
    const secondLogin = await app.inject({ method: "POST", url: "/v1/auth/login", payload: { email: "revoke-all@example.com", password, client: "mobile" } });
    const revoke = await app.inject({ method: "POST", url: "/v1/auth/sessions/revoke-all", headers: { authorization: `Bearer ${registered.body.sessionToken}` } });
    expect(revoke.statusCode).toBe(204);
    const firstAfter = await app.inject({ method: "GET", url: "/v1/auth/me", headers: { authorization: `Bearer ${registered.body.sessionToken}` } });
    const secondAfter = await app.inject({ method: "GET", url: "/v1/auth/me", headers: { authorization: `Bearer ${secondLogin.json().sessionToken}` } });
    expect(firstAfter.statusCode).toBe(401);
    expect(secondAfter.statusCode).toBe(401);
    await app.close();
  });

  it("expires sessions and supports account data deletion", async () => {
    const shortConfig = { ...config, sessionTtlMs: 1 };
    const expiryStore = new MemoryStore();
    const app = buildApp({ store: expiryStore, config: shortConfig });
    const registered = await register(app, "expired@example.com", "mobile");
    await new Promise((resolve) => setTimeout(resolve, 5));
    const expired = await app.inject({ method: "GET", url: "/v1/auth/me", headers: { authorization: `Bearer ${registered.body.sessionToken}` } });
    expect(expired.statusCode).toBe(401);
    const deleteStore = new MemoryStore();
    const freshApp = buildApp({ store: deleteStore, config });
    const fresh = await register(freshApp, "delete@example.com", "mobile");
    const conversation = await freshApp.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${fresh.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om" } });
    const conversationId = conversation.json().conversation.id as string;
    await freshApp.inject({ method: "POST", url: `/v1/conversations/${conversationId}/messages`, headers: { authorization: `Bearer ${fresh.body.sessionToken}` }, payload: { sourceLanguage: "ar", targetLanguage: "om", originalText: "Private message" } });
    const deleted = await freshApp.inject({ method: "DELETE", url: "/v1/auth/account", headers: { authorization: `Bearer ${fresh.body.sessionToken}` }, payload: { password } });
    expect(deleted.statusCode).toBe(204);
    expect(await deleteStore.findUserByEmail("delete@example.com")).toBeNull();
    expect(await deleteStore.listConversations(fresh.body.user.id)).toHaveLength(0);
    expect(await deleteStore.listMessagesForConversation(conversationId, fresh.body.user.id)).toHaveLength(0);
    await app.close();
    await freshApp.close();
  });

  it("records fixed-schema security events without secrets", async () => {
    const store = new MemoryStore();
    const app = buildApp({ store, config });
    const registered = await register(app, "audit-events@example.com", "mobile");
    const login = await app.inject({ method: "POST", url: "/v1/auth/login", payload: { email: "audit-events@example.com", password, client: "mobile" } });
    const loginToken = login.json().sessionToken as string;
    const logout = await app.inject({ method: "POST", url: "/v1/auth/logout", headers: { authorization: `Bearer ${registered.body.sessionToken}` } });
    const revoke = await app.inject({ method: "POST", url: "/v1/auth/sessions/revoke-all", headers: { authorization: `Bearer ${loginToken}` } });
    const unauthorized = await app.inject({ method: "GET", url: "/v1/conversations" });
    expect(logout.statusCode).toBe(204);
    expect(revoke.statusCode).toBe(204);
    expect(unauthorized.statusCode).toBe(401);
    const eventTypes = store.auditEvents.map((event) => event.eventType);
    expect(eventTypes).toEqual(expect.arrayContaining(["registration", "login", "logout", "session_revocation", "authorization_failure"]));
    expect(JSON.stringify(store.auditEvents)).not.toMatch(/password|token|secret|credential/i);
    await app.close();
  });

  it("exports only the authenticated user's data and records consent history", async () => {
    const store = new MemoryStore();
    const app = buildApp({ store, config });
    const first = await register(app, "export-owner@example.com", "mobile");
    const second = await register(app, "export-other@example.com", "mobile");
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${first.body.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", title: "Private export conversation" } });
    const conversationId = created.json().conversation.id as string;
    await app.inject({ method: "POST", url: `/v1/conversations/${conversationId}/messages`, headers: { authorization: `Bearer ${first.body.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", originalText: "Only the owner should receive this" } });
    const consent = await app.inject({ method: "POST", url: "/v1/auth/consents", headers: { authorization: `Bearer ${first.body.sessionToken}` }, payload: { purpose: "conversation_persistence", policyVersion: "privacy-2026-12", granted: true } });
    const firstExport = await app.inject({ method: "GET", url: "/v1/auth/export", headers: { authorization: `Bearer ${first.body.sessionToken}` } });
    const secondExport = await app.inject({ method: "GET", url: "/v1/auth/export", headers: { authorization: `Bearer ${second.body.sessionToken}` } });
    const unauthenticated = await app.inject({ method: "GET", url: "/v1/auth/export" });
    expect(consent.statusCode).toBe(201);
    expect(consent.json().consent).toMatchObject({ purpose: "conversation_persistence", policyVersion: "privacy-2026-12", granted: true });
    expect(consent.json().consent.userId).toBeUndefined();
    expect(firstExport.statusCode).toBe(200);
    expect(firstExport.headers["content-disposition"]).toContain("universal-data-export.json");
    expect(firstExport.json()).toMatchObject({ format: "universal-ai-communication-user-data", version: 1, conversations: [{ title: "Private export conversation", messages: [{ originalText: "Only the owner should receive this" }] }], consents: [{ purpose: "conversation_persistence", policyVersion: "privacy-2026-12", granted: true }] });
    expect(firstExport.body).not.toMatch(/passwordHash|tokenHash|sessionToken|secret|credential/i);
    expect(secondExport.statusCode).toBe(200);
    expect(secondExport.json().conversations).toHaveLength(0);
    expect(secondExport.body).not.toContain("Only the owner should receive this");
    expect(unauthenticated.statusCode).toBe(401);
    expect(store.auditEvents.map((event) => event.eventType)).toEqual(expect.arrayContaining(["data_export", "consent_change"]));
    await app.close();
  });

  it("applies an explicitly enabled bounded retention policy without deleting accounts", async () => {
    const store = new MemoryStore();
    const app = buildApp({ store, config });
    const registered = await register(app, "retention@example.com", "mobile");
    const oldConversation = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${registered.body.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", title: "Expired conversation" } });
    const oldConversationId = oldConversation.json().conversation.id as string;
    await app.inject({ method: "POST", url: `/v1/conversations/${oldConversationId}/messages`, headers: { authorization: `Bearer ${registered.body.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", originalText: "Expired private message" } });
    const oldRecord = store.conversations.get(oldConversationId);
    if (!oldRecord) throw new Error("Missing test conversation");
    store.conversations.set(oldConversationId, { ...oldRecord, updatedAt: new Date("2020-01-01T00:00:00.000Z") });
    const recent = await store.createConversation({ ownerId: registered.body.user.id, sourceLanguage: "om", targetLanguage: "ar", title: "Recent conversation" });
    const result = await runConfiguredRetentionCleanup(store, { ...config, dataRetentionDays: 30, retentionCleanupEnabled: true, retentionBatchSize: 1 }, new Date("2026-01-01T00:00:00.000Z"));
    expect(result).toMatchObject({ enabled: true, deletedConversations: 1 });
    expect(store.conversations.has(oldConversationId)).toBe(false);
    expect(store.messages.size).toBe(0);
    expect(store.conversations.has(recent.id)).toBe(true);
    expect(await store.findUserById(registered.body.user.id)).not.toBeNull();
    expect([...store.sessions.values()].some((session) => session.userId === registered.body.user.id)).toBe(true);
    expect(store.auditEvents.some((event) => event.userId === registered.body.user.id)).toBe(true);
    await app.close();
  });

  it("enforces the configured rate limit", async () => {
    const app = buildApp({ store: new MemoryStore(), config: { ...config, authRateLimitMax: 2 } });
    await app.inject({ method: "POST", url: "/v1/auth/login", payload: { email: "rate@example.com", password } });
    await app.inject({ method: "POST", url: "/v1/auth/login", payload: { email: "rate@example.com", password } });
    const limited = await app.inject({ method: "POST", url: "/v1/auth/login", payload: { email: "rate@example.com", password } });
    expect(limited.statusCode).toBe(429);
    await app.close();
  });

  it("keeps password recovery responses generic", async () => {
    const app = buildApp({ store: new MemoryStore(), config });
    const known = await app.inject({ method: "POST", url: "/v1/auth/password-reset/request", payload: { email: "known@example.com" } });
    const unknown = await app.inject({ method: "POST", url: "/v1/auth/password-reset/request", payload: { email: "unknown@example.com" } });
    expect(known.statusCode).toBe(202);
    expect(unknown.statusCode).toBe(202);
    expect(known.body).toBe(unknown.body);
    await app.close();
  });
});
