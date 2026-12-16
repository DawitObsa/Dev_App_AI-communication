import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { connectMongo, MongoStore } from "./mongo-store.js";

const testUri = process.env.MONGODB_TEST_URI ?? "mongodb://127.0.0.1:27017/uac_test";
const mongoTest = process.env.MONGODB_TEST_URI ? describe : describe.skip;

mongoTest("MongoDB persistence integration", () => {
  const store = new MongoStore();
  const config = loadConfig({ NODE_ENV: "test", API_STORAGE: "mongo", MONGODB_URI: testUri, WEB_ORIGIN: "http://localhost:3000", COOKIE_SECURE: "false", AUTH_RATE_LIMIT_MAX: "100" });
  let app: ReturnType<typeof buildApp>;
  let firstUserId: string | undefined;
  let secondUserId: string | undefined;

  beforeAll(async () => {
    await connectMongo(testUri);
    app = buildApp({ store, config, translator: null });
  }, 30_000);

  afterAll(async () => {
    if (firstUserId) await store.deleteUserAndPersonalData(firstUserId);
    if (secondUserId) await store.deleteUserAndPersonalData(secondUserId);
    await app?.close();
    await mongoose.disconnect();
  });

  it("persists messages and enforces conversation ownership", async () => {
    const suffix = Math.random().toString(36).slice(2);
    const first = await app.inject({ method: "POST", url: "/v1/auth/register", payload: { displayName: "Mongo Test One", email: `mongo-one-${suffix}@example.test`, password: "SecurePassword123", client: "mobile" } });
    const second = await app.inject({ method: "POST", url: "/v1/auth/register", payload: { displayName: "Mongo Test Two", email: `mongo-two-${suffix}@example.test`, password: "SecurePassword123", client: "mobile" } });
    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(201);
    const firstBody = first.json() as { user: { id: string }; sessionToken: string };
    const secondBody = second.json() as { user: { id: string }; sessionToken: string };
    firstUserId = firstBody.user.id;
    secondUserId = secondBody.user.id;

    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${firstBody.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", title: "Mongo ownership test" } });
    expect(created.statusCode).toBe(201);
    const conversationId = (created.json() as { conversation: { id: string } }).conversation.id;
    const message = await app.inject({ method: "POST", url: `/v1/conversations/${conversationId}/messages`, headers: { authorization: `Bearer ${firstBody.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", originalText: "Akkam jirtu?" } });
    expect(message.statusCode).toBe(201);

    const history = await app.inject({ method: "GET", url: "/v1/conversations", headers: { authorization: `Bearer ${firstBody.sessionToken}` } });
    expect(history.statusCode).toBe(200);
    expect(history.json().conversations).toHaveLength(1);
    const otherOwner = await app.inject({ method: "GET", url: `/v1/conversations/${conversationId}`, headers: { authorization: `Bearer ${secondBody.sessionToken}` } });
    expect(otherOwner.statusCode).toBe(404);
  }, 30_000);
});
