export type PublicUser = {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
};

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

export async function logout(): Promise<void> {
  const token = await csrfToken();
  await request<void>("/v1/auth/logout", { method: "POST", headers: { "x-csrf-token": token } });
}

export { API_BASE_URL };
