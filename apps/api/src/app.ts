import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { registrySnapshot } from "@uac/language-registry";
import { accountDeleteSchema, consentSchema, conversationCreateSchema, loginSchema, messageCreateSchema, passwordResetConfirmSchema, passwordResetRequestSchema, registerSchema, translationRequestSchema } from "@uac/validation";
import type { AppConfig } from "./config.js";
import { hashOpaqueToken, hashPassword, constantTimeStringEqual, createOpaqueToken, verifyPassword } from "./security.js";
import type { AuditEventRecord, AuthContext, ClientKind, Storage, UserRecord } from "./types.js";
import { createTranslator, TranslationError, TranslationOrchestrator, type Translator } from "./translation.js";

declare module "fastify" {
  interface FastifyRequest {
    auth: AuthContext | null;
  }
}

const SESSION_COOKIE = "uac_session";
const CSRF_COOKIE = "uac_csrf";

function publicUser(user: UserRecord) {
  return { id: user.id, email: user.email, displayName: user.displayName, createdAt: user.createdAt };
}

function publicConsent(consent: { id: string; purpose: string; policyVersion: string; granted: boolean; createdAt: Date }) {
  return { id: consent.id, purpose: consent.purpose, policyVersion: consent.policyVersion, granted: consent.granted, createdAt: consent.createdAt };
}

function parseBearer(request: FastifyRequest): string | null {
  const authorization = request.headers.authorization;
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : null;
}

function sessionCookie(reply: FastifyReply, token: string, config: AppConfig) {
  reply.setCookie(SESSION_COOKIE, token, { httpOnly: true, secure: config.cookieSecure, sameSite: config.cookieSameSite, path: "/", maxAge: Math.floor(config.sessionTtlMs / 1_000) });
}

function csrfCookie(reply: FastifyReply, token: string, config: AppConfig) {
  reply.setCookie(CSRF_COOKIE, token, { httpOnly: false, secure: config.cookieSecure, sameSite: config.cookieSameSite, path: "/", maxAge: Math.floor(config.sessionTtlMs / 1_000) });
}

function clearSessionCookie(reply: FastifyReply, config: AppConfig) {
  reply.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: config.cookieSecure, sameSite: config.cookieSameSite, path: "/" });
}

function validationError(reply: FastifyReply, error: { issues: Array<{ path: PropertyKey[]; message: string }> }) {
  return reply.code(400).send({ error: "validation_error", details: error.issues.map((issue) => ({ path: issue.path.map(String), message: issue.message })) });
}

async function authenticate(request: FastifyRequest, store: Storage): Promise<AuthContext | null> {
  const bearerToken = parseBearer(request);
  const cookieToken = request.cookies?.[SESSION_COOKIE];
  const token = bearerToken ?? cookieToken;
  if (!token) return null;
  const session = await store.findActiveSessionByTokenHash(hashOpaqueToken(token), new Date());
  if (!session) return null;
  const user = await store.findUserById(session.userId);
  if (!user) return null;
  return { user, session, token, bearer: Boolean(bearerToken) };
}

function requireAuth(request: FastifyRequest, reply: FastifyReply): AuthContext | null {
  if (!request.auth) {
    void reply.code(401).send({ error: "unauthorized" });
    return null;
  }
  return request.auth;
}

function requireCsrf(request: FastifyRequest, reply: FastifyReply): boolean {
  if (!request.cookies?.[SESSION_COOKIE]) return true;
  const header = request.headers["x-csrf-token"];
  const headerValue = Array.isArray(header) ? header[0] : header;
  if (!constantTimeStringEqual(request.cookies[CSRF_COOKIE], headerValue)) {
    void reply.code(403).send({ error: "csrf_failed" });
    return false;
  }
  return true;
}

async function startSession(store: Storage, user: UserRecord, client: ClientKind, config: AppConfig) {
  const token = createOpaqueToken();
  const now = new Date();
  const session = await store.createSession({ userId: user.id, tokenHash: hashOpaqueToken(token), client, createdAt: now, lastSeenAt: now, expiresAt: new Date(now.getTime() + config.sessionTtlMs), revokedAt: null });
  return { token, session };
}

async function recordAuditEvent(store: Storage, input: Omit<AuditEventRecord, "id" | "createdAt">): Promise<void> {
  try {
    await store.createAuditEvent(input);
  } catch {
    // Audit failures must never expose credentials or request data to clients.
  }
}

export function buildApp({ store, config, translator = createTranslator(config) }: { store: Storage; config: AppConfig; translator?: Translator | null }): FastifyInstance {
  const app = Fastify({ logger: false, bodyLimit: 256 * 1024 });
  const translationOrchestrator = translator ? new TranslationOrchestrator(translator) : null;
  const authRateWindow = new Map<string, { startedAt: number; count: number }>();
  app.decorateRequest("auth", null);
  void app.register(cookie);
  void app.register(helmet);
  void app.register(cors, { origin: config.webOrigin, credentials: true, methods: ["GET", "HEAD", "POST", "DELETE", "OPTIONS"] });
  void app.register(rateLimit, { max: config.authRateLimitMax, timeWindow: "1 minute", keyGenerator: (request) => request.ip });

  app.addHook("onRequest", async (request, reply) => {
    if (!/^\/v1\/auth\/(register|login|password-reset\/request)$/.test(request.url)) return;
    const now = Date.now();
    const key = request.ip;
    const current = authRateWindow.get(key);
    if (!current || now - current.startedAt >= 60_000) {
      authRateWindow.set(key, { startedAt: now, count: 1 });
      return;
    }
    if (current.count >= config.authRateLimitMax) {
      await reply.code(429).send({ error: "rate_limited" });
      return;
    }
    current.count += 1;
  });

  app.addHook("preHandler", async (request) => {
    request.auth = await authenticate(request, store);
  });

  app.addHook("onResponse", async (request, reply) => {
    const isAuthenticationRoute = /^\/v1\/auth\/(register|login|password-reset\/request)$/.test(request.url);
    const isAuthenticatedOwnershipFailure = Boolean(request.auth) && reply.statusCode === 404;
    if (!isAuthenticationRoute && (reply.statusCode === 401 || reply.statusCode === 403 || isAuthenticatedOwnershipFailure)) {
      await recordAuditEvent(store, { eventType: "authorization_failure", outcome: "failure", userId: request.auth?.user.id, client: request.auth?.session.client });
    }
  });

  app.get("/health", async () => ({ status: "ok", storage: config.storage }));

  app.get("/v1/capabilities", async () => registrySnapshot(translationOrchestrator?.capabilityOverrides()));

  app.post("/v1/translate", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const parsed = translationRequestSchema.safeParse(request.body);
    if (!parsed.success) return validationError(reply, parsed.error);
    if (!translationOrchestrator) return reply.code(503).send({ error: "translation_not_configured", message: "No approved translation provider is configured on the server." });
    try {
      return { translation: await translationOrchestrator.translate(parsed.data, { usageKey: request.ip }) };
    } catch (error) {
      if (error instanceof TranslationError) return reply.code(error.httpStatus).send({ error: error.code, message: error.message });
      throw error;
    }
  });

  app.get("/v1/auth/csrf", async (_request, reply) => {
    const token = createOpaqueToken(24);
    csrfCookie(reply, token, config);
    return { csrfToken: token };
  });

  app.post("/v1/auth/register", { config: { rateLimit: { max: config.authRateLimitMax, timeWindow: "1 minute" } } }, async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) return validationError(reply, parsed.error);
    const input = parsed.data;
    const existing = await store.findUserByEmail(input.email);
    if (existing) {
      await recordAuditEvent(store, { eventType: "registration", outcome: "failure", client: input.client });
      return reply.code(409).send({ error: "email_unavailable" });
    }
    try {
      const user = await store.createUser({ email: input.email, displayName: input.displayName, passwordHash: await hashPassword(input.password) });
      const started = await startSession(store, user, input.client, config);
      await recordAuditEvent(store, { eventType: "registration", outcome: "success", userId: user.id, client: input.client });
      if (input.client === "web") sessionCookie(reply, started.token, config);
      return reply.code(201).send({ user: publicUser(user), ...(input.client === "mobile" ? { sessionToken: started.token } : {}) });
    } catch (error) {
      if (error instanceof Error && error.message === "DUPLICATE_EMAIL") {
        await recordAuditEvent(store, { eventType: "registration", outcome: "failure", client: input.client });
        return reply.code(409).send({ error: "email_unavailable" });
      }
      throw error;
    }
  });

  app.post("/v1/auth/login", { config: { rateLimit: { max: config.authRateLimitMax, timeWindow: "1 minute" } } }, async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) return validationError(reply, parsed.error);
    const input = parsed.data;
    const user = await store.findUserByEmail(input.email);
    const valid = user ? await verifyPassword(input.password, user.passwordHash) : false;
    if (!user || !valid) {
      await recordAuditEvent(store, { eventType: "login", outcome: "failure", userId: user?.id, client: input.client });
      return reply.code(401).send({ error: "invalid_credentials" });
    }
    const started = await startSession(store, user, input.client, config);
    await recordAuditEvent(store, { eventType: "login", outcome: "success", userId: user.id, client: input.client });
    if (input.client === "web") sessionCookie(reply, started.token, config);
    return { user: publicUser(user), ...(input.client === "mobile" ? { sessionToken: started.token } : {}) };
  });

  app.get("/v1/auth/me", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    return { user: publicUser(auth.user), session: { expiresAt: auth.session.expiresAt } };
  });

  app.get("/v1/auth/export", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const data = await store.exportUserData(auth.user.id);
    if (!data) return reply.code(404).send({ error: "user_not_found" });
    await recordAuditEvent(store, { eventType: "data_export", outcome: "success", userId: auth.user.id, client: auth.session.client });
    reply.header("content-type", "application/json; charset=utf-8");
    reply.header("content-disposition", "attachment; filename=universal-data-export.json");
    return data;
  });

  app.get("/v1/auth/consents", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    return { consents: (await store.listConsents(auth.user.id)).map(publicConsent) };
  });

  app.post("/v1/auth/consents", async (request, reply) => {
    if (!requireCsrf(request, reply)) return;
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const parsed = consentSchema.safeParse(request.body);
    if (!parsed.success) return validationError(reply, parsed.error);
    const consent = await store.createConsent({ userId: auth.user.id, ...parsed.data });
    await recordAuditEvent(store, { eventType: "consent_change", outcome: "success", userId: auth.user.id, client: auth.session.client });
    return reply.code(201).send({ consent: publicConsent(consent) });
  });

  app.post("/v1/auth/logout", async (request, reply) => {
    if (!requireCsrf(request, reply)) return;
    const auth = requireAuth(request, reply);
    if (!auth) return;
    await store.revokeSession(auth.session.id, new Date());
    await recordAuditEvent(store, { eventType: "logout", outcome: "success", userId: auth.user.id, client: auth.session.client });
    await recordAuditEvent(store, { eventType: "session_revocation", outcome: "success", userId: auth.user.id, client: auth.session.client });
    clearSessionCookie(reply, config);
    return reply.code(204).send();
  });

  app.post("/v1/auth/sessions/revoke-all", async (request, reply) => {
    if (!requireCsrf(request, reply)) return;
    const auth = requireAuth(request, reply);
    if (!auth) return;
    await store.revokeAllSessions(auth.user.id, new Date());
    await recordAuditEvent(store, { eventType: "session_revocation", outcome: "success", userId: auth.user.id, client: auth.session.client });
    clearSessionCookie(reply, config);
    return reply.code(204).send();
  });

  app.delete("/v1/auth/account", async (request, reply) => {
    if (!requireCsrf(request, reply)) return;
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const parsed = accountDeleteSchema.safeParse(request.body);
    if (!parsed.success) return validationError(reply, parsed.error);
    if (!(await verifyPassword(parsed.data.password, auth.user.passwordHash))) return reply.code(403).send({ error: "invalid_password" });
    await store.deleteUserAndPersonalData(auth.user.id, { auditClient: auth.session.client });
    clearSessionCookie(reply, config);
    return reply.code(204).send();
  });

  app.post("/v1/auth/password-reset/request", async (request, reply) => {
    const parsed = passwordResetRequestSchema.safeParse(request.body);
    if (!parsed.success) return validationError(reply, parsed.error);
    const user = await store.findUserByEmail(parsed.data.email);
    if (user) {
      const token = createOpaqueToken();
      await store.createPasswordReset({ userId: user.id, tokenHash: hashOpaqueToken(token), expiresAt: new Date(Date.now() + 30 * 60 * 1_000), usedAt: null });
    }
    return reply.code(202).send({ message: "If the account exists, recovery instructions will be sent." });
  });

  app.post("/v1/auth/password-reset/confirm", async (request, reply) => {
    const parsed = passwordResetConfirmSchema.safeParse(request.body);
    if (!parsed.success) return validationError(reply, parsed.error);
    const reset = await store.findActivePasswordReset(hashOpaqueToken(parsed.data.token), new Date());
    if (!reset) return reply.code(400).send({ error: "invalid_or_expired_reset" });
    await store.updatePassword(reset.userId, await hashPassword(parsed.data.password));
    await store.consumePasswordReset(reset.id, new Date());
    await store.revokeAllSessions(reset.userId, new Date());
    return { message: "Password updated" };
  });

  app.get("/v1/conversations", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    return { conversations: await store.listConversations(auth.user.id) };
  });

  app.post("/v1/conversations", async (request, reply) => {
    if (!requireCsrf(request, reply)) return;
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const parsed = conversationCreateSchema.safeParse(request.body);
    if (!parsed.success) return validationError(reply, parsed.error);
    const conversation = await store.createConversation({ ownerId: auth.user.id, title: parsed.data.title ?? `${parsed.data.sourceLanguage} to ${parsed.data.targetLanguage}`, sourceLanguage: parsed.data.sourceLanguage, targetLanguage: parsed.data.targetLanguage });
    return reply.code(201).send({ conversation });
  });

  app.get<{ Params: { id: string } }>("/v1/conversations/:id", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const conversation = await store.findConversationForOwner(request.params.id, auth.user.id);
    if (!conversation) return reply.code(404).send({ error: "conversation_not_found" });
    return { conversation, messages: await store.listMessagesForConversation(conversation.id, auth.user.id) };
  });

  app.delete<{ Params: { id: string } }>("/v1/conversations/:id", async (request, reply) => {
    if (!requireCsrf(request, reply)) return;
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const deleted = await store.deleteConversationForOwner(request.params.id, auth.user.id);
    if (!deleted) return reply.code(404).send({ error: "conversation_not_found" });
    return reply.code(204).send();
  });

  app.get<{ Params: { id: string } }>("/v1/conversations/:id/messages", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const conversation = await store.findConversationForOwner(request.params.id, auth.user.id);
    if (!conversation) return reply.code(404).send({ error: "conversation_not_found" });
    return { messages: await store.listMessagesForConversation(conversation.id, auth.user.id) };
  });

  app.post<{ Params: { id: string } }>("/v1/conversations/:id/messages", async (request, reply) => {
    if (!requireCsrf(request, reply)) return;
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const conversation = await store.findConversationForOwner(request.params.id, auth.user.id);
    if (!conversation) return reply.code(404).send({ error: "conversation_not_found" });
    const parsed = messageCreateSchema.safeParse(request.body);
    if (!parsed.success) return validationError(reply, parsed.error);
    const message = await store.createMessage({ conversationId: conversation.id, ownerId: auth.user.id, ...parsed.data });
    return reply.code(201).send({ message });
  });

  app.post<{ Params: { id: string } }>("/v1/conversations/:id/messages/translate", async (request, reply) => {
    if (!requireCsrf(request, reply)) return;
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const conversation = await store.findConversationForOwner(request.params.id, auth.user.id);
    if (!conversation) return reply.code(404).send({ error: "conversation_not_found" });
    const parsed = messageCreateSchema.safeParse(request.body);
    if (!parsed.success) return validationError(reply, parsed.error);
    if (parsed.data.sourceLanguage !== conversation.sourceLanguage || parsed.data.targetLanguage !== conversation.targetLanguage) return reply.code(422).send({ error: "conversation_language_pair_mismatch" });
    if (!translationOrchestrator) return reply.code(503).send({ error: "translation_not_configured", message: "No approved translation provider is configured on the server." });
    try {
      const translation = await translationOrchestrator.translate({ sourceLanguage: parsed.data.sourceLanguage, targetLanguage: parsed.data.targetLanguage, text: parsed.data.originalText }, { usageKey: request.ip });
      const message = await store.createMessage({ conversationId: conversation.id, ownerId: auth.user.id, ...parsed.data, translatedText: translation.text, ...(translation.confidence === undefined ? {} : { confidence: translation.confidence }) });
      return reply.code(201).send({ message, translation });
    } catch (error) {
      if (error instanceof TranslationError) return reply.code(error.httpStatus).send({ error: error.code, message: error.message });
      throw error;
    }
  });

  return app;
}
