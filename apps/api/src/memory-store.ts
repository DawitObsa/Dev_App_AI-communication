import { randomUUID } from "node:crypto";
import type { AuditEventRecord, ConsentRecord, ConversationRecord, DeletionOptions, MessageRecord, PasswordResetRecord, SessionRecord, Storage, UserDataExport, UserRecord } from "./types.js";

export class MemoryStore implements Storage {
  readonly users = new Map<string, UserRecord>();
  readonly sessions = new Map<string, SessionRecord>();
  readonly passwordResets = new Map<string, PasswordResetRecord>();
  readonly conversations = new Map<string, ConversationRecord>();
  readonly messages = new Map<string, MessageRecord>();
  readonly auditEvents: AuditEventRecord[] = [];
  readonly consents = new Map<string, ConsentRecord>();

  async createUser(input: { email: string; displayName: string; passwordHash: string }): Promise<UserRecord> {
    if ([...this.users.values()].some((user) => user.email === input.email)) throw new Error("DUPLICATE_EMAIL");
    const now = new Date();
    const user: UserRecord = { id: randomUUID(), ...input, createdAt: now, updatedAt: now };
    this.users.set(user.id, user);
    return user;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    return [...this.users.values()].find((user) => user.email === email) ?? null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    return this.users.get(id) ?? null;
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    const user = this.users.get(userId);
    if (user) this.users.set(userId, { ...user, passwordHash, updatedAt: new Date() });
  }

  async deleteUserAndPersonalData(userId: string, options: DeletionOptions = {}): Promise<void> {
    const usersSnapshot = new Map(this.users);
    const sessionsSnapshot = new Map(this.sessions);
    const passwordResetsSnapshot = new Map(this.passwordResets);
    const conversationsSnapshot = new Map(this.conversations);
    const messagesSnapshot = new Map(this.messages);
    const auditEventsSnapshot = [...this.auditEvents];
    const consentsSnapshot = new Map(this.consents);
    const conversationIds = [...this.conversations.values()].filter((conversation) => conversation.ownerId === userId).map((conversation) => conversation.id);
    try {
      for (const id of conversationIds) this.conversations.delete(id);
      for (const [id, message] of this.messages) if (message.ownerId === userId || conversationIds.includes(message.conversationId)) this.messages.delete(id);
      for (const [id, session] of this.sessions) if (session.userId === userId) this.sessions.delete(id);
      for (const [id, reset] of this.passwordResets) if (reset.userId === userId) this.passwordResets.delete(id);
      for (const [id, consent] of this.consents) if (consent.userId === userId) this.consents.delete(id);
      for (let index = this.auditEvents.length - 1; index >= 0; index -= 1) if (this.auditEvents[index]?.userId === userId) this.auditEvents.splice(index, 1);
      this.users.delete(userId);
      if (options.afterPersonalDataDeleted) await options.afterPersonalDataDeleted();
      await this.createAuditEvent({ eventType: "account_deletion", outcome: "success", userId, client: options.auditClient });
    } catch (error) {
      this.users.clear(); for (const [id, value] of usersSnapshot) this.users.set(id, value);
      this.sessions.clear(); for (const [id, value] of sessionsSnapshot) this.sessions.set(id, value);
      this.passwordResets.clear(); for (const [id, value] of passwordResetsSnapshot) this.passwordResets.set(id, value);
      this.conversations.clear(); for (const [id, value] of conversationsSnapshot) this.conversations.set(id, value);
      this.messages.clear(); for (const [id, value] of messagesSnapshot) this.messages.set(id, value);
      this.auditEvents.splice(0, this.auditEvents.length, ...auditEventsSnapshot);
      this.consents.clear(); for (const [id, value] of consentsSnapshot) this.consents.set(id, value);
      throw error;
    }
  }

  async createAuditEvent(input: Omit<AuditEventRecord, "id" | "createdAt">): Promise<AuditEventRecord> {
    const event: AuditEventRecord = { id: randomUUID(), ...input, createdAt: new Date() };
    this.auditEvents.push(event);
    return event;
  }

  async createConsent(input: Omit<ConsentRecord, "id" | "createdAt">): Promise<ConsentRecord> {
    const consent: ConsentRecord = { id: randomUUID(), ...input, createdAt: new Date() };
    this.consents.set(consent.id, consent);
    return consent;
  }

  async listConsents(userId: string): Promise<ConsentRecord[]> {
    return [...this.consents.values()].filter((consent) => consent.userId === userId).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async exportUserData(userId: string): Promise<UserDataExport | null> {
    const user = await this.findUserById(userId);
    if (!user) return null;
    const conversations = [...this.conversations.values()].filter((conversation) => conversation.ownerId === userId).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return {
      format: "universal-ai-communication-user-data",
      version: 1,
      exportedAt: new Date(),
      user: { id: user.id, email: user.email, displayName: user.displayName, createdAt: user.createdAt, updatedAt: user.updatedAt },
      consents: (await this.listConsents(userId)).map((consent) => ({ id: consent.id, purpose: consent.purpose, policyVersion: consent.policyVersion, granted: consent.granted, createdAt: consent.createdAt })),
      conversations: conversations.map((conversation) => ({
        id: conversation.id,
        title: conversation.title,
        sourceLanguage: conversation.sourceLanguage,
        targetLanguage: conversation.targetLanguage,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        messages: [...this.messages.values()]
          .filter((message) => message.conversationId === conversation.id && message.ownerId === userId)
          .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
          .map((message) => ({ id: message.id, conversationId: message.conversationId, sourceLanguage: message.sourceLanguage, targetLanguage: message.targetLanguage, originalText: message.originalText, translatedText: message.translatedText, confidence: message.confidence, createdAt: message.createdAt })),
      })),
    };
  }

  async deleteExpiredConversations(cutoff: Date, limit: number): Promise<number> {
    if (!Number.isInteger(limit) || limit < 1) throw new Error("RETENTION_LIMIT_INVALID");
    const expired = [...this.conversations.values()]
      .filter((conversation) => conversation.updatedAt < cutoff)
      .sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime())
      .slice(0, limit);
    for (const conversation of expired) {
      this.conversations.delete(conversation.id);
      for (const [messageId, message] of this.messages) if (message.conversationId === conversation.id && message.ownerId === conversation.ownerId) this.messages.delete(messageId);
    }
    return expired.length;
  }

  async createSession(input: Omit<SessionRecord, "id">): Promise<SessionRecord> {
    const session = { id: randomUUID(), ...input };
    this.sessions.set(session.id, session);
    return session;
  }

  async findActiveSessionByTokenHash(tokenHash: string, now: Date): Promise<SessionRecord | null> {
    return [...this.sessions.values()].find((session) => session.tokenHash === tokenHash && !session.revokedAt && session.expiresAt > now) ?? null;
  }

  async revokeSession(sessionId: string, revokedAt: Date): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (session) this.sessions.set(sessionId, { ...session, revokedAt });
  }

  async revokeAllSessions(userId: string, revokedAt: Date): Promise<void> {
    for (const [id, session] of this.sessions) if (session.userId === userId && !session.revokedAt) this.sessions.set(id, { ...session, revokedAt });
  }

  async createPasswordReset(input: Omit<PasswordResetRecord, "id">): Promise<PasswordResetRecord> {
    const reset = { id: randomUUID(), ...input };
    this.passwordResets.set(reset.id, reset);
    return reset;
  }

  async findActivePasswordReset(tokenHash: string, now: Date): Promise<PasswordResetRecord | null> {
    return [...this.passwordResets.values()].find((reset) => reset.tokenHash === tokenHash && !reset.usedAt && reset.expiresAt > now) ?? null;
  }

  async consumePasswordReset(id: string, usedAt: Date): Promise<void> {
    const reset = this.passwordResets.get(id);
    if (reset) this.passwordResets.set(id, { ...reset, usedAt });
  }

  async createConversation(input: Omit<ConversationRecord, "id" | "createdAt" | "updatedAt">): Promise<ConversationRecord> {
    const now = new Date();
    const conversation: ConversationRecord = { id: randomUUID(), ...input, createdAt: now, updatedAt: now };
    this.conversations.set(conversation.id, conversation);
    return conversation;
  }

  async listConversations(ownerId: string): Promise<ConversationRecord[]> {
    return [...this.conversations.values()].filter((conversation) => conversation.ownerId === ownerId).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async findConversationForOwner(id: string, ownerId: string): Promise<ConversationRecord | null> {
    const conversation = this.conversations.get(id);
    return conversation?.ownerId === ownerId ? conversation : null;
  }

  async deleteConversationForOwner(id: string, ownerId: string): Promise<boolean> {
    const conversation = await this.findConversationForOwner(id, ownerId);
    if (!conversation) return false;
    this.conversations.delete(id);
    for (const [messageId, message] of this.messages) if (message.conversationId === id) this.messages.delete(messageId);
    return true;
  }

  async createMessage(input: Omit<MessageRecord, "id" | "createdAt">): Promise<MessageRecord> {
    const message: MessageRecord = { id: randomUUID(), ...input, createdAt: new Date() };
    this.messages.set(message.id, message);
    return message;
  }

  async listMessagesForConversation(conversationId: string, ownerId: string): Promise<MessageRecord[]> {
    const conversation = await this.findConversationForOwner(conversationId, ownerId);
    if (!conversation) return [];
    return [...this.messages.values()].filter((message) => message.conversationId === conversationId && message.ownerId === ownerId).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }
}
