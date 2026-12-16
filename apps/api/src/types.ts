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

export type AuditEventType = "registration" | "login" | "logout" | "session_revocation" | "authorization_failure" | "account_deletion";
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
