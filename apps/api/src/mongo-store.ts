import { randomUUID } from "node:crypto";
import mongoose, { connect } from "mongoose";
import { AuditEventModel, ConsentModel, ConversationModel, MessageModel, PasswordResetModel, SessionModel, UserModel } from "./mongo-models.js";
import type { AuditEventRecord, ConsentRecord, ConversationRecord, DeletionOptions, ExportMessageRecord, MessageRecord, PasswordResetRecord, SessionRecord, Storage, UserDataExport, UserRecord } from "./types.js";

function record<T extends { _id?: string }>(value: T): Omit<T, "_id"> & { id: string } {
  const { _id, ...rest } = value;
  return { ...rest, id: String(_id) };
}

export async function connectMongo(uri: string): Promise<void> {
  await connect(uri, { serverSelectionTimeoutMS: 5_000 });
}

export class MongoStore implements Storage {
  async createUser(input: { email: string; displayName: string; passwordHash: string }): Promise<UserRecord> {
    const created = await UserModel.create({ _id: randomUUID(), ...input });
    return record(created.toObject() as UserRecord & { _id: string }) as UserRecord;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const user = await UserModel.findOne({ email }).lean();
    return user ? record(user as UserRecord & { _id: string }) as UserRecord : null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const user = await UserModel.findById(id).lean();
    return user ? record(user as UserRecord & { _id: string }) as UserRecord : null;
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await UserModel.updateOne({ _id: userId }, { $set: { passwordHash, updatedAt: new Date() } });
  }

  async deleteUserAndPersonalData(userId: string, options: DeletionOptions = {}): Promise<void> {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const conversations = await ConversationModel.find({ ownerId: userId }).select({ _id: 1 }).session(session).lean();
        const conversationIds = conversations.map((conversation) => String(conversation._id));
        await MessageModel.deleteMany({ $or: [{ ownerId: userId }, { conversationId: { $in: conversationIds } }] }).session(session);
        await ConversationModel.deleteMany({ ownerId: userId }).session(session);
        await SessionModel.deleteMany({ userId }).session(session);
        await PasswordResetModel.deleteMany({ userId }).session(session);
        await ConsentModel.deleteMany({ userId }).session(session);
        await AuditEventModel.deleteMany({ userId }).session(session);
        await UserModel.deleteOne({ _id: userId }).session(session);
        if (options.afterPersonalDataDeleted) await options.afterPersonalDataDeleted();
        await AuditEventModel.create([{ _id: randomUUID(), eventType: "account_deletion", outcome: "success", userId, client: options.auditClient, createdAt: new Date() }], { session });
      });
    } finally {
      await session.endSession();
    }
  }

  async createAuditEvent(input: Omit<AuditEventRecord, "id" | "createdAt">): Promise<AuditEventRecord> {
    const created = await AuditEventModel.create({ _id: randomUUID(), ...input, createdAt: new Date() });
    return record(created.toObject() as AuditEventRecord & { _id: string }) as AuditEventRecord;
  }

  async createConsent(input: Omit<ConsentRecord, "id" | "createdAt">): Promise<ConsentRecord> {
    const created = await ConsentModel.create({ _id: randomUUID(), ...input, createdAt: new Date() });
    return record(created.toObject() as ConsentRecord & { _id: string }) as ConsentRecord;
  }

  async listConsents(userId: string): Promise<ConsentRecord[]> {
    const consents = await ConsentModel.find({ userId }).sort({ createdAt: 1 }).lean();
    return consents.map((consent) => record(consent as ConsentRecord & { _id: string }) as ConsentRecord);
  }

  async exportUserData(userId: string): Promise<UserDataExport | null> {
    const user = await UserModel.findById(userId).lean();
    if (!user) return null;
    const conversations = await ConversationModel.find({ ownerId: userId }).sort({ createdAt: 1 }).lean();
    const conversationIds = conversations.map((conversation) => String(conversation._id));
    const messages = conversationIds.length === 0 ? [] : await MessageModel.find({ ownerId: userId, conversationId: { $in: conversationIds } }).sort({ createdAt: 1 }).lean();
    const messagesByConversation = new Map<string, ExportMessageRecord[]>();
    for (const message of messages) {
      const exported = record(message as MessageRecord & { _id: string }) as ExportMessageRecord;
      const list = messagesByConversation.get(exported.conversationId) ?? [];
      list.push({ id: exported.id, conversationId: exported.conversationId, sourceLanguage: exported.sourceLanguage, targetLanguage: exported.targetLanguage, originalText: exported.originalText, translatedText: exported.translatedText, confidence: exported.confidence, createdAt: exported.createdAt });
      messagesByConversation.set(exported.conversationId, list);
    }
    const consentRecords = await this.listConsents(userId);
    return {
      format: "universal-ai-communication-user-data",
      version: 1,
      exportedAt: new Date(),
      user: { id: String(user._id), email: user.email, displayName: user.displayName, createdAt: user.createdAt, updatedAt: user.updatedAt },
      consents: consentRecords.map((consent) => ({ id: consent.id, purpose: consent.purpose, policyVersion: consent.policyVersion, granted: consent.granted, createdAt: consent.createdAt })),
      conversations: conversations.map((conversation) => {
        const converted = record(conversation as ConversationRecord & { _id: string }) as ConversationRecord;
        return { id: converted.id, title: converted.title, sourceLanguage: converted.sourceLanguage, targetLanguage: converted.targetLanguage, createdAt: converted.createdAt, updatedAt: converted.updatedAt, messages: messagesByConversation.get(converted.id) ?? [] };
      }),
    };
  }

  async deleteExpiredConversations(cutoff: Date, limit: number): Promise<number> {
    if (!Number.isInteger(limit) || limit < 1) throw new Error("RETENTION_LIMIT_INVALID");
    const session = await mongoose.startSession();
    let deletedCount = 0;
    try {
      await session.withTransaction(async () => {
        const expired = await ConversationModel.find({ updatedAt: { $lt: cutoff } }).select({ _id: 1 }).sort({ updatedAt: 1 }).limit(limit).session(session).lean();
        const conversationIds = expired.map((conversation) => String(conversation._id));
        if (conversationIds.length === 0) return;
        await MessageModel.deleteMany({ conversationId: { $in: conversationIds } }).session(session);
        await ConversationModel.deleteMany({ _id: { $in: conversationIds } }).session(session);
        deletedCount = conversationIds.length;
      });
      return deletedCount;
    } finally {
      await session.endSession();
    }
  }

  async createSession(input: Omit<SessionRecord, "id">): Promise<SessionRecord> {
    const created = await SessionModel.create({ _id: randomUUID(), ...input });
    return record(created.toObject() as SessionRecord & { _id: string }) as SessionRecord;
  }

  async findActiveSessionByTokenHash(tokenHash: string, now: Date): Promise<SessionRecord | null> {
    const session = await SessionModel.findOne({ tokenHash, revokedAt: null, expiresAt: { $gt: now } }).lean();
    return session ? record(session as SessionRecord & { _id: string }) as SessionRecord : null;
  }

  async revokeSession(sessionId: string, revokedAt: Date): Promise<void> {
    await SessionModel.updateOne({ _id: sessionId }, { $set: { revokedAt } });
  }

  async revokeAllSessions(userId: string, revokedAt: Date): Promise<void> {
    await SessionModel.updateMany({ userId, revokedAt: null }, { $set: { revokedAt } });
  }

  async createPasswordReset(input: Omit<PasswordResetRecord, "id">): Promise<PasswordResetRecord> {
    const created = await PasswordResetModel.create({ _id: randomUUID(), ...input });
    return record(created.toObject() as PasswordResetRecord & { _id: string }) as PasswordResetRecord;
  }

  async findActivePasswordReset(tokenHash: string, now: Date): Promise<PasswordResetRecord | null> {
    const reset = await PasswordResetModel.findOne({ tokenHash, usedAt: null, expiresAt: { $gt: now } }).lean();
    return reset ? record(reset as PasswordResetRecord & { _id: string }) as PasswordResetRecord : null;
  }

  async consumePasswordReset(id: string, usedAt: Date): Promise<void> {
    await PasswordResetModel.updateOne({ _id: id, usedAt: null }, { $set: { usedAt } });
  }

  async createConversation(input: Omit<ConversationRecord, "id" | "createdAt" | "updatedAt">): Promise<ConversationRecord> {
    const now = new Date();
    const created = await ConversationModel.create({ _id: randomUUID(), ...input, createdAt: now, updatedAt: now });
    return record(created.toObject() as ConversationRecord & { _id: string }) as ConversationRecord;
  }

  async listConversations(ownerId: string): Promise<ConversationRecord[]> {
    const conversations = await ConversationModel.find({ ownerId }).sort({ updatedAt: -1 }).lean();
    return conversations.map((conversation) => record(conversation as ConversationRecord & { _id: string }) as ConversationRecord);
  }

  async findConversationForOwner(id: string, ownerId: string): Promise<ConversationRecord | null> {
    const conversation = await ConversationModel.findOne({ _id: id, ownerId }).lean();
    return conversation ? record(conversation as ConversationRecord & { _id: string }) as ConversationRecord : null;
  }

  async deleteConversationForOwner(id: string, ownerId: string): Promise<boolean> {
    const result = await ConversationModel.deleteOne({ _id: id, ownerId });
    if (!result.deletedCount) return false;
    await MessageModel.deleteMany({ conversationId: id, ownerId });
    return true;
  }

  async createMessage(input: Omit<MessageRecord, "id" | "createdAt">): Promise<MessageRecord> {
    const created = await MessageModel.create({ _id: randomUUID(), ...input, createdAt: new Date() });
    return record(created.toObject() as MessageRecord & { _id: string }) as MessageRecord;
  }

  async listMessagesForConversation(conversationId: string, ownerId: string): Promise<MessageRecord[]> {
    const messages = await MessageModel.find({ conversationId, ownerId }).sort({ createdAt: 1 }).lean();
    return messages.map((message) => record(message as MessageRecord & { _id: string }) as MessageRecord);
  }
}
