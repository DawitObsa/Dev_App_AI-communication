import { randomUUID } from "node:crypto";
import { connect } from "mongoose";
import { ConversationModel, MessageModel, PasswordResetModel, SessionModel, UserModel } from "./mongo-models.js";
import type { ConversationRecord, MessageRecord, PasswordResetRecord, SessionRecord, Storage, UserRecord } from "./types.js";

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

  async deleteUserAndPersonalData(userId: string): Promise<void> {
    const conversations = await ConversationModel.find({ ownerId: userId }).select({ _id: 1 }).lean();
    const conversationIds = conversations.map((conversation) => String(conversation._id));
    await Promise.all([
      MessageModel.deleteMany({ $or: [{ ownerId: userId }, { conversationId: { $in: conversationIds } }] }),
      ConversationModel.deleteMany({ ownerId: userId }),
      SessionModel.deleteMany({ userId }),
      PasswordResetModel.deleteMany({ userId }),
      UserModel.deleteOne({ _id: userId }),
    ]);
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
