import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { AuditEventModel, ConversationModel, MessageModel, SessionModel, UserModel } from "./mongo-models.js";
import { connectMongo, MongoStore } from "./mongo-store.js";

const testUri = process.env.MONGODB_TEST_URI ?? "mongodb://127.0.0.1:27017/uac_test";
const mongoTest = process.env.MONGODB_TEST_URI ? describe : describe.skip;

mongoTest("MongoDB persistence integration", () => {
  const store = new MongoStore();
  const config = loadConfig({ NODE_ENV: "test", API_STORAGE: "mongo", MONGODB_URI: testUri, WEB_ORIGIN: "http://localhost:3000", COOKIE_SECURE: "false", AUTH_RATE_LIMIT_MAX: "100" });
  let app: ReturnType<typeof buildApp>;
  let firstUserId: string | undefined;
  let secondUserId: string | undefined;
  let deletionUserId: string | undefined;
  let controlsUserId: string | undefined;

  beforeAll(async () => {
    await connectMongo(testUri);
    app = buildApp({ store, config, translator: null });
  }, 30_000);

  afterAll(async () => {
    const cleanupIds = [firstUserId, secondUserId, deletionUserId, controlsUserId].filter((id): id is string => Boolean(id));
    for (const userId of cleanupIds) await store.deleteUserAndPersonalData(userId);
    if (cleanupIds.length > 0) await AuditEventModel.deleteMany({ userId: { $in: cleanupIds } });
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
    const login = await app.inject({ method: "POST", url: "/v1/auth/login", payload: { email: `mongo-one-${suffix}@example.test`, password: "SecurePassword123", client: "mobile" } });
    expect(login.statusCode).toBe(200);
    firstBody.sessionToken = (login.json() as { sessionToken: string }).sessionToken;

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
    const firstEvents = await AuditEventModel.find({ userId: firstUserId }).lean();
    const secondEvents = await AuditEventModel.find({ userId: secondUserId }).lean();
    expect(firstEvents.some((event) => event.eventType === "registration" && event.outcome === "success")).toBe(true);
    expect(firstEvents.some((event) => event.eventType === "login" && event.outcome === "success")).toBe(true);
    expect(secondEvents.some((event) => event.eventType === "authorization_failure" && event.outcome === "failure")).toBe(true);
  }, 30_000);

  it("deletes personal data atomically and records a minimal deletion event", async () => {
    const suffix = Math.random().toString(36).slice(2);
    const registered = await app.inject({ method: "POST", url: "/v1/auth/register", payload: { displayName: "Mongo Deletion Test", email: `mongo-delete-${suffix}@example.test`, password: "SecurePassword123", client: "mobile" } });
    expect(registered.statusCode).toBe(201);
    const body = registered.json() as { user: { id: string }; sessionToken: string };
    deletionUserId = body.user.id;
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${body.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", title: "Mongo deletion test" } });
    const conversationId = (created.json() as { conversation: { id: string } }).conversation.id;
    await app.inject({ method: "POST", url: `/v1/conversations/${conversationId}/messages`, headers: { authorization: `Bearer ${body.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", originalText: "Delete me only in the test account" } });

    await expect(store.deleteUserAndPersonalData(deletionUserId, { afterPersonalDataDeleted: async () => { throw new Error("forced test rollback"); } })).rejects.toThrow("forced test rollback");
    expect(await UserModel.findById(deletionUserId).lean()).not.toBeNull();
    expect(await ConversationModel.findOne({ ownerId: deletionUserId }).lean()).not.toBeNull();
    expect(await MessageModel.findOne({ ownerId: deletionUserId }).lean()).not.toBeNull();
    expect(await SessionModel.findOne({ userId: deletionUserId }).lean()).not.toBeNull();
    expect(await AuditEventModel.findOne({ userId: deletionUserId, eventType: "account_deletion", outcome: "success" }).lean()).toBeNull();

    const deleted = await app.inject({ method: "DELETE", url: "/v1/auth/account", headers: { authorization: `Bearer ${body.sessionToken}` }, payload: { password: "SecurePassword123" } });
    expect(deleted.statusCode).toBe(204);
    expect(await UserModel.findById(deletionUserId).lean()).toBeNull();
    expect(await ConversationModel.findOne({ ownerId: deletionUserId }).lean()).toBeNull();
    expect(await MessageModel.findOne({ ownerId: deletionUserId }).lean()).toBeNull();
    expect(await SessionModel.findOne({ userId: deletionUserId }).lean()).toBeNull();
    const deletionEvents = await AuditEventModel.find({ userId: deletionUserId, eventType: "account_deletion", outcome: "success" }).lean();
    expect(deletionEvents).toHaveLength(1);
    expect(JSON.stringify(deletionEvents[0])).not.toMatch(/password|token|secret|credential/i);
    deletionUserId = undefined;
  }, 30_000);

  it("persists consent records, scoped exports, and bounded retention cleanup", async () => {
    const suffix = Math.random().toString(36).slice(2);
    const registered = await app.inject({ method: "POST", url: "/v1/auth/register", payload: { displayName: "Mongo Controls Test", email: `mongo-controls-${suffix}@example.test`, password: "SecurePassword123", client: "mobile" } });
    expect(registered.statusCode).toBe(201);
    const body = registered.json() as { user: { id: string }; sessionToken: string };
    controlsUserId = body.user.id;
    const consent = await app.inject({ method: "POST", url: "/v1/auth/consents", headers: { authorization: `Bearer ${body.sessionToken}` }, payload: { purpose: "conversation_persistence", policyVersion: "privacy-2026-12", granted: true } });
    expect(consent.statusCode).toBe(201);
    const created = await app.inject({ method: "POST", url: "/v1/conversations", headers: { authorization: `Bearer ${body.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", title: "Mongo export" } });
    const conversationId = (created.json() as { conversation: { id: string } }).conversation.id;
    await app.inject({ method: "POST", url: `/v1/conversations/${conversationId}/messages`, headers: { authorization: `Bearer ${body.sessionToken}` }, payload: { sourceLanguage: "om", targetLanguage: "ar", originalText: "Mongo export message" } });
    const exported = await app.inject({ method: "GET", url: "/v1/auth/export", headers: { authorization: `Bearer ${body.sessionToken}` } });
    expect(exported.statusCode).toBe(200);
    expect(exported.json()).toMatchObject({ conversations: [{ title: "Mongo export", messages: [{ originalText: "Mongo export message" }] }], consents: [{ purpose: "conversation_persistence", policyVersion: "privacy-2026-12", granted: true }] });
    expect(exported.body).not.toMatch(/passwordHash|tokenHash|sessionToken|secret|credential/i);

    const oldOne = await store.createConversation({ ownerId: controlsUserId, sourceLanguage: "om", targetLanguage: "ar", title: "Old one" });
    const oldTwo = await store.createConversation({ ownerId: controlsUserId, sourceLanguage: "om", targetLanguage: "ar", title: "Old two" });
    await ConversationModel.updateMany({ _id: { $in: [oldOne.id, oldTwo.id] } }, { $set: { updatedAt: new Date("2020-01-01T00:00:00.000Z") } });
    expect(await store.deleteExpiredConversations(new Date("2026-01-01T00:00:00.000Z"), 1)).toBe(1);
    expect(await ConversationModel.countDocuments({ _id: { $in: [oldOne.id, oldTwo.id] } })).toBe(1);
  }, 30_000);
});
