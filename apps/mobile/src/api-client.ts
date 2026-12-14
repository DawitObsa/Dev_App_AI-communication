import * as SecureStore from "expo-secure-store";

export type MobileUser = { id: string; email: string; displayName: string; createdAt: string };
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

export async function signOut(): Promise<void> {
  try { await request<void>("/v1/auth/logout", { method: "POST" }); } finally { await SecureStore.deleteItemAsync(SESSION_KEY); }
}

export { API_BASE_URL };
