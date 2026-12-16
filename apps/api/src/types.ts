export type ClientKind = "web" | "mobile";

export type UserRecord = {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
};

export type SessionRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  client: ClientKind;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
};

export type ConversationRecord = {
  id: string;
  ownerId: string;
  title: string;
  sourceLanguage: string;
  targetLanguage: string;
  createdAt: Date;
  updatedAt: Date;
};

export type MessageRecord = {
  id: string;
  conversationId: string;
  ownerId: string;
  sourceLanguage: string;
  targetLanguage: string;
  originalText: string;
  translatedText?: string;
  confidence?: number;
  createdAt: Date;
};

export type PasswordResetRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
};

export type ConsentPurpose = "conversation_persistence" | "transcription" | "recording" | "provider_processing" | "offline_synchronization" | "dataset_contribution";

export type ConsentRecord = {
  id: string;
  userId: string;
  purpose: ConsentPurpose;
  policyVersion: string;
  granted: boolean;
  createdAt: Date;
};

export type ExportMessageRecord = Omit<MessageRecord, "ownerId">;
export type ExportConversationRecord = Omit<ConversationRecord, "ownerId"> & { messages: ExportMessageRecord[] };

export type UserDataExport = {
  format: "universal-ai-communication-user-data";
  version: 1;
  exportedAt: Date;
  user: Omit<UserRecord, "passwordHash">;
  consents: Omit<ConsentRecord, "userId">[];
  conversations: ExportConversationRecord[];
};

export type AuditEventType = "registration" | "login" | "logout" | "session_revocation" | "authorization_failure" | "account_deletion" | "data_export" | "consent_change";
export type AuditOutcome = "success" | "failure";

export type AuditEventRecord = {
  id: string;
  eventType: AuditEventType;
  outcome: AuditOutcome;
  userId?: string;
  client?: ClientKind;
  createdAt: Date;
};

export type DeletionOptions = {
  auditClient?: ClientKind;
  afterPersonalDataDeleted?: () => Promise<void>;
};

export interface Storage {
  createUser(input: { email: string; displayName: string; passwordHash: string }): Promise<UserRecord>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
  deleteUserAndPersonalData(userId: string, options?: DeletionOptions): Promise<void>;
  createAuditEvent(input: Omit<AuditEventRecord, "id" | "createdAt">): Promise<AuditEventRecord>;
  createConsent(input: Omit<ConsentRecord, "id" | "createdAt">): Promise<ConsentRecord>;
  listConsents(userId: string): Promise<ConsentRecord[]>;
  exportUserData(userId: string): Promise<UserDataExport | null>;
  deleteExpiredConversations(cutoff: Date, limit: number): Promise<number>;
  createSession(input: Omit<SessionRecord, "id">): Promise<SessionRecord>;
  findActiveSessionByTokenHash(tokenHash: string, now: Date): Promise<SessionRecord | null>;
  revokeSession(sessionId: string, revokedAt: Date): Promise<void>;
  revokeAllSessions(userId: string, revokedAt: Date): Promise<void>;
  createPasswordReset(input: Omit<PasswordResetRecord, "id">): Promise<PasswordResetRecord>;
  findActivePasswordReset(tokenHash: string, now: Date): Promise<PasswordResetRecord | null>;
  consumePasswordReset(id: string, usedAt: Date): Promise<void>;
  createConversation(input: Omit<ConversationRecord, "id" | "createdAt" | "updatedAt">): Promise<ConversationRecord>;
  listConversations(ownerId: string): Promise<ConversationRecord[]>;
  findConversationForOwner(id: string, ownerId: string): Promise<ConversationRecord | null>;
  deleteConversationForOwner(id: string, ownerId: string): Promise<boolean>;
  createMessage(input: Omit<MessageRecord, "id" | "createdAt">): Promise<MessageRecord>;
  listMessagesForConversation(conversationId: string, ownerId: string): Promise<MessageRecord[]>;
}

export type AuthContext = {
  user: UserRecord;
  session: SessionRecord;
  token: string;
  bearer: boolean;
};
