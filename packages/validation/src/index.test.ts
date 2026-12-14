import { describe, expect, it } from "vitest";
import { messageCreateSchema, passwordSchema } from "./index";

describe("shared validation", () => {
  it("rejects weak passwords", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
  });

  it("rejects raw audio fields from persisted message input", () => {
    const result = messageCreateSchema.safeParse({
      sourceLanguage: "ar",
      targetLanguage: "om",
      originalText: "hello",
      rawAudio: "should-not-be-accepted",
    });
    expect(result.success).toBe(false);
  });
});
