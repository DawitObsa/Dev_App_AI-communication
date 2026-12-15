import * as SecureStore from "expo-secure-store";

export type MobileUser = { id: string; email: string; displayName: string; createdAt: string };
export type Conversation = { id: string; title: string; sourceLanguage: string; targetLanguage: string; createdAt: string; updatedAt: string };
export type Message = { id: string; conversationId: string; sourceLanguage: string; targetLanguage: string; originalText: string; translatedText?: string; confidence?: number; createdAt: string };
export type Translation = { text: string; sourceLanguage: string; targetLanguage: string; provider: string; model?: string; confidence?: number };
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:4000";
const SESSION_KEY = "uac_session";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await SecureStore.getItemAsync(SESSION_KEY);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...(init.headers ?? {}) },
  });
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  if (!response.ok) throw new Error(body?.error ?? `Request failed (${response.status})`);
  return body as T;
}

export async function signIn(input: { email: string; password: string }): Promise<MobileUser> {
  const response = await request<{ user: MobileUser; sessionToken: string }>("/v1/auth/login", { method: "POST", body: JSON.stringify({ ...input, client: "mobile" }) });
  await SecureStore.setItemAsync(SESSION_KEY, response.sessionToken);
  return response.user;
}

export async function signUp(input: { displayName: string; email: string; password: string }): Promise<MobileUser> {
  const response = await request<{ user: MobileUser; sessionToken: string }>("/v1/auth/register", { method: "POST", body: JSON.stringify({ ...input, client: "mobile" }) });
  await SecureStore.setItemAsync(SESSION_KEY, response.sessionToken);
  return response.user;
}

export async function signedInUser(): Promise<MobileUser | null> {
  try { return (await request<{ user: MobileUser }>("/v1/auth/me")).user; } catch { return null; }
}

export async function listConversations(): Promise<Conversation[]> {
  return (await request<{ conversations: Conversation[] }>("/v1/conversations")).conversations;
}

export async function getConversation(id: string): Promise<{ conversation: Conversation; messages: Message[] }> {
  return request<{ conversation: Conversation; messages: Message[] }>(`/v1/conversations/${encodeURIComponent(id)}`);
}

export async function createConversation(input: { sourceLanguage: string; targetLanguage: string; title?: string }): Promise<Conversation> {
  return (await request<{ conversation: Conversation }>("/v1/conversations", { method: "POST", body: JSON.stringify(input) })).conversation;
}

export async function createMessage(conversationId: string, input: { sourceLanguage: string; targetLanguage: string; originalText: string; translatedText?: string }): Promise<Message> {
  return (await request<{ message: Message }>(`/v1/conversations/${encodeURIComponent(conversationId)}/messages`, { method: "POST", body: JSON.stringify(input) })).message;
}

export async function translateText(input: { sourceLanguage: string; targetLanguage: string; text: string }): Promise<Translation> {
  return (await request<{ translation: Translation }>("/v1/translate", { method: "POST", body: JSON.stringify(input) })).translation;
}

export async function signOut(): Promise<void> {
  try { await request<void>("/v1/auth/logout", { method: "POST" }); } finally { await SecureStore.deleteItemAsync(SESSION_KEY); }
}

export async function revokeAllSessions(): Promise<void> {
  try { await request<void>("/v1/auth/sessions/revoke-all", { method: "POST" }); } finally { await SecureStore.deleteItemAsync(SESSION_KEY); }
}

export async function deleteAccount(password: string): Promise<void> {
  try { await request<void>("/v1/auth/account", { method: "DELETE", body: JSON.stringify({ password }) }); } finally { await SecureStore.deleteItemAsync(SESSION_KEY); }
}

export function requestPasswordReset(email: string): Promise<{ message: string }> {
  return request<{ message: string }>("/v1/auth/password-reset/request", { method: "POST", body: JSON.stringify({ email }) });
}

export function confirmPasswordReset(token: string, password: string): Promise<{ message: string }> {
  return request<{ message: string }>("/v1/auth/password-reset/confirm", { method: "POST", body: JSON.stringify({ token, password }) });
}

export { API_BASE_URL };
