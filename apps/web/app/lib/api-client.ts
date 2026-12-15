export type PublicUser = {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
};

export type Conversation = {
  id: string;
  title: string;
  sourceLanguage: string;
  targetLanguage: string;
  createdAt: string;
  updatedAt: string;
};

export type Message = {
  id: string;
  conversationId: string;
  sourceLanguage: string;
  targetLanguage: string;
  originalText: string;
  translatedText?: string;
  confidence?: number;
  createdAt: string;
};

export type Translation = { text: string; sourceLanguage: string; targetLanguage: string; provider: string; model?: string; confidence?: number };

type AuthResponse = { user: PublicUser; sessionToken?: string };

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: { "content-type": "application/json", ...(init.headers ?? {}) },
  });
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  if (!response.ok) throw new Error(body?.error ?? `Request failed (${response.status})`);
  return body as T;
}

async function csrfToken(): Promise<string> {
  const response = await request<{ csrfToken: string }>("/v1/auth/csrf");
  return response.csrfToken;
}

export function register(input: { displayName: string; email: string; password: string }): Promise<AuthResponse> {
  return request<AuthResponse>("/v1/auth/register", { method: "POST", body: JSON.stringify({ ...input, client: "web" }) });
}

export function login(input: { email: string; password: string }): Promise<AuthResponse> {
  return request<AuthResponse>("/v1/auth/login", { method: "POST", body: JSON.stringify({ ...input, client: "web" }) });
}

export function currentUser(): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>("/v1/auth/me");
}

export function listConversations(): Promise<{ conversations: Conversation[] }> {
  return request<{ conversations: Conversation[] }>("/v1/conversations");
}

export function getConversation(id: string): Promise<{ conversation: Conversation; messages: Message[] }> {
  return request<{ conversation: Conversation; messages: Message[] }>(`/v1/conversations/${encodeURIComponent(id)}`);
}

async function mutate<T>(path: string, body?: unknown): Promise<T> {
  const token = await csrfToken();
  return request<T>(path, { method: "POST", headers: { "x-csrf-token": token }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}

export function createConversation(input: { sourceLanguage: string; targetLanguage: string; title?: string }): Promise<{ conversation: Conversation }> {
  return mutate<{ conversation: Conversation }>("/v1/conversations", input);
}

export function createMessage(conversationId: string, input: { sourceLanguage: string; targetLanguage: string; originalText: string; translatedText?: string }): Promise<{ message: Message }> {
  return mutate<{ message: Message }>(`/v1/conversations/${encodeURIComponent(conversationId)}/messages`, input);
}

export function translateText(input: { sourceLanguage: string; targetLanguage: string; text: string }): Promise<{ translation: Translation }> {
  return request<{ translation: Translation }>("/v1/translate", { method: "POST", body: JSON.stringify(input) });
}

export async function deleteConversation(id: string): Promise<void> {
  const token = await csrfToken();
  await request<void>(`/v1/conversations/${encodeURIComponent(id)}`, { method: "DELETE", headers: { "x-csrf-token": token } });
}

export async function logout(): Promise<void> {
  await mutate<void>("/v1/auth/logout");
}

export async function revokeAllSessions(): Promise<void> {
  await mutate<void>("/v1/auth/sessions/revoke-all");
}

export async function deleteAccount(password: string): Promise<void> {
  const token = await csrfToken();
  await request<void>("/v1/auth/account", { method: "DELETE", headers: { "x-csrf-token": token }, body: JSON.stringify({ password }) });
}

export function requestPasswordReset(email: string): Promise<{ message: string }> {
  return request<{ message: string }>("/v1/auth/password-reset/request", { method: "POST", body: JSON.stringify({ email }) });
}

export function confirmPasswordReset(token: string, password: string): Promise<{ message: string }> {
  return request<{ message: string }>("/v1/auth/password-reset/confirm", { method: "POST", body: JSON.stringify({ token, password }) });
}

export { API_BASE_URL };
