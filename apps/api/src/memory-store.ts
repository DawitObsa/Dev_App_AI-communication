import { randomUUID } from "node:crypto";
import type { ConversationRecord, MessageRecord, PasswordResetRecord, SessionRecord, Storage, UserRecord } from "./types.js";

export class MemoryStore implements Storage {
  readonly users = new Map<string, UserRecord>();
  readonly sessions = new Map<string, SessionRecord>();
  readonly passwordResets = new Map<string, PasswordResetRecord>();
  readonly conversations = new Map<string, ConversationRecord>();
  readonly messages = new Map<string, MessageRecord>();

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

  async deleteUserAndPersonalData(userId: string): Promise<void> {
    const conversationIds = [...this.conversations.values()].filter((conversation) => conversation.ownerId === userId).map((conversation) => conversation.id);
    for (const id of conversationIds) this.conversations.delete(id);
    for (const [id, message] of this.messages) if (message.ownerId === userId || conversationIds.includes(message.conversationId)) this.messages.delete(id);
    for (const [id, session] of this.sessions) if (session.userId === userId) this.sessions.delete(id);
    for (const [id, reset] of this.passwordResets) if (reset.userId === userId) this.passwordResets.delete(id);
    this.users.delete(userId);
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
