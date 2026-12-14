import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import type { AppConfig } from "./config.js";
import { MemoryStore } from "./memory-store.js";

const config: AppConfig = {
  host: "127.0.0.1",
  port: 4000,
  storage: "memory",
  webOrigin: "http://localhost:3000",
  cookieSecure: false,
  sessionTtlMs: 30 * 24 * 60 * 60 * 1_000,
  authRateLimitMax: 100,
};

const password = "SecurePassword123";

function cookieValue(response: { headers: Record<string, unknown> }, name: string): string {
  const values = response.headers["set-cookie"] as string | string[] | undefined;
  const list = Array.isArray(values) ? values : values ? [values] : [];
  const value = list.find((item) => item.startsWith(`${name}=`));
  if (!value) throw new Error(`Missing cookie ${name}`);
  return value.split(";", 1)[0];
}

async function register(app: ReturnType<typeof buildApp>, email: string, client: "web" | "mobile" = "web") {
  const response = await app.inject({ method: "POST", url: "/v1/auth/register", payload: { displayName: "Test User", email, password, client } });
  expect(response.statusCode).toBe(201);
  return { response, body: response.json() as { user: { id: string }; sessionToken?: string } };
}

afterEach(() => undefined);

describe("authentication and persistence boundaries", () => {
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
    const deleted = await freshApp.inject({ method: "DELETE", url: "/v1/auth/account", headers: { authorization: `Bearer ${fresh.body.sessionToken}` }, payload: { password } });
    expect(deleted.statusCode).toBe(204);
    expect(await deleteStore.findUserByEmail("delete@example.com")).toBeNull();
    await app.close();
    await freshApp.close();
  });

  it("enforces the configured rate limit", async () => {
    const app = buildApp({ store: new MemoryStore(), config: { ...config, authRateLimitMax: 2 } });
    await app.inject({ method: "POST", url: "/v1/auth/login", payload: { email: "rate@example.com", password } });
    await app.inject({ method: "POST", url: "/v1/auth/login", payload: { email: "rate@example.com", password } });
    const limited = await app.inject({ method: "POST", url: "/v1/auth/login", payload: { email: "rate@example.com", password } });
    expect(limited.statusCode).toBe(429);
    await app.close();
  });
});
