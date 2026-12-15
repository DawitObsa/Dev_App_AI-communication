import * as SecureStore from "expo-secure-store";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createConversation, signOut } from "./api-client";

vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(async () => "mobile-session-token"),
  setItemAsync: vi.fn(async () => undefined),
  deleteItemAsync: vi.fn(async () => undefined),
}));

const response = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

afterEach(() => vi.restoreAllMocks());

describe("mobile API client", () => {
  it("sends the SecureStore session as a bearer token for persistence", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response({ conversation: { id: "conversation-1" } }));
    vi.stubGlobal("fetch", fetchMock);
    await createConversation({ sourceLanguage: "ar", targetLanguage: "om" });
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:4000/v1/conversations", expect.objectContaining({ headers: expect.objectContaining({ authorization: "Bearer mobile-session-token" }) }));
  });

  it("clears the native session even when sign-out completes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(null, 204));
    vi.stubGlobal("fetch", fetchMock);
    await signOut();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith("uac_session");
  });
});
