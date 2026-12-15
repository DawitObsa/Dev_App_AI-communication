import { afterEach, describe, expect, it, vi } from "vitest";
import { createConversation, createMessage, listConversations } from "./api-client";

const response = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

afterEach(() => vi.restoreAllMocks());

describe("web API client", () => {
  it("retrieves owner-scoped conversation history with credentials", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response({ conversations: [] }));
    vi.stubGlobal("fetch", fetchMock);
    await listConversations();
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:4000/v1/conversations", expect.objectContaining({ credentials: "include" }));
  });

  it("gets a CSRF token before cookie-authenticated persistence mutations", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response({ csrfToken: "csrf-token" }))
      .mockResolvedValueOnce(response({ conversation: { id: "conversation-1" } }))
      .mockResolvedValueOnce(response({ csrfToken: "csrf-token" }))
      .mockResolvedValueOnce(response({ message: { id: "message-1" } }));
    vi.stubGlobal("fetch", fetchMock);
    await createConversation({ sourceLanguage: "ar", targetLanguage: "om" });
    await createMessage("conversation-1", { sourceLanguage: "ar", targetLanguage: "om", originalText: "Hello" });
    expect(fetchMock.mock.calls[1][1]).toEqual(expect.objectContaining({ method: "POST", headers: expect.objectContaining({ "x-csrf-token": "csrf-token" }) }));
    expect(fetchMock.mock.calls[3][1]).toEqual(expect.objectContaining({ method: "POST", headers: expect.objectContaining({ "x-csrf-token": "csrf-token" }) }));
  });
});
