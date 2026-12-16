import mongoose, { type Model } from "mongoose";
import type { AuditEventRecord, ConsentRecord, ConversationRecord, MessageRecord, PasswordResetRecord, SessionRecord, UserRecord } from "./types.js";

const { model, models, Schema } = mongoose;
type Stored<T> = T & { _id: string };

const userSchema = new Schema<Stored<UserRecord>>({
  _id: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  displayName: { type: String, required: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true, versionKey: false });

const sessionSchema = new Schema<Stored<SessionRecord>>({
  _id: { type: String, required: true },
  userId: { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true, index: true },
  client: { type: String, enum: ["web", "mobile"], required: true },
  createdAt: { type: Date, required: true },
  lastSeenAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true, index: true },
  revokedAt: { type: Date, default: null },
}, { versionKey: false });

const passwordResetSchema = new Schema<Stored<PasswordResetRecord>>({
  _id: { type: String, required: true },
  userId: { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true, index: true },
  expiresAt: { type: Date, required: true },
  usedAt: { type: Date, default: null },
}, { versionKey: false });

const conversationSchema = new Schema<Stored<ConversationRecord>>({
  _id: { type: String, required: true },
  ownerId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  sourceLanguage: { type: String, required: true },
  targetLanguage: { type: String, required: true },
  createdAt: { type: Date, required: true },
  updatedAt: { type: Date, required: true, index: true },
}, { versionKey: false });
conversationSchema.index({ ownerId: 1, updatedAt: -1 });

const messageSchema = new Schema<Stored<MessageRecord>>({
  _id: { type: String, required: true },
  conversationId: { type: String, required: true, index: true },
  ownerId: { type: String, required: true, index: true },
  sourceLanguage: { type: String, required: true },
  targetLanguage: { type: String, required: true },
  originalText: { type: String, required: true },
  translatedText: { type: String },
  confidence: { type: Number, min: 0, max: 1 },
  createdAt: { type: Date, required: true, index: true },
}, { versionKey: false });
messageSchema.index({ ownerId: 1, conversationId: 1, createdAt: 1 });

const consentSchema = new Schema<Stored<ConsentRecord>>({
  _id: { type: String, required: true },
  userId: { type: String, required: true, index: true },
  purpose: { type: String, enum: ["conversation_persistence", "transcription", "recording", "provider_processing", "offline_synchronization", "dataset_contribution"], required: true },
  policyVersion: { type: String, required: true },
  granted: { type: Boolean, required: true },
  createdAt: { type: Date, required: true, index: true },
}, { versionKey: false });
consentSchema.index({ userId: 1, purpose: 1, createdAt: -1 });

const auditEventSchema = new Schema<Stored<AuditEventRecord>>({
  _id: { type: String, required: true },
  eventType: { type: String, enum: ["registration", "login", "logout", "session_revocation", "authorization_failure", "account_deletion", "data_export", "consent_change"], required: true },
  outcome: { type: String, enum: ["success", "failure"], required: true },
  userId: { type: String, index: true },
  client: { type: String, enum: ["web", "mobile"] },
  createdAt: { type: Date, required: true, index: true },
}, { versionKey: false });
auditEventSchema.index({ eventType: 1, createdAt: -1 });

export const UserModel: Model<Stored<UserRecord>> = (models.User as Model<Stored<UserRecord>> | undefined) ?? model<Stored<UserRecord>>("User", userSchema);
export const SessionModel: Model<Stored<SessionRecord>> = (models.Session as Model<Stored<SessionRecord>> | undefined) ?? model<Stored<SessionRecord>>("Session", sessionSchema);
export const PasswordResetModel: Model<Stored<PasswordResetRecord>> = (models.PasswordReset as Model<Stored<PasswordResetRecord>> | undefined) ?? model<Stored<PasswordResetRecord>>("PasswordReset", passwordResetSchema);
export const ConversationModel: Model<Stored<ConversationRecord>> = (models.Conversation as Model<Stored<ConversationRecord>> | undefined) ?? model<Stored<ConversationRecord>>("Conversation", conversationSchema);
export const MessageModel: Model<Stored<MessageRecord>> = (models.Message as Model<Stored<MessageRecord>> | undefined) ?? model<Stored<MessageRecord>>("Message", messageSchema);
export const ConsentModel: Model<Stored<ConsentRecord>> = (models.Consent as Model<Stored<ConsentRecord>> | undefined) ?? model<Stored<ConsentRecord>>("Consent", consentSchema);
export const AuditEventModel: Model<Stored<AuditEventRecord>> = (models.AuditEvent as Model<Stored<AuditEventRecord>> | undefined) ?? model<Stored<AuditEventRecord>>("AuditEvent", auditEventSchema);
