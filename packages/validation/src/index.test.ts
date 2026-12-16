import { describe, expect, it } from "vitest";
import { consentSchema, messageCreateSchema, passwordSchema } from "./index";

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

  it("accepts only approved consent purposes and policy versions", () => {
    expect(consentSchema.safeParse({ purpose: "conversation_persistence", policyVersion: "privacy-2026-12", granted: true }).success).toBe(true);
    expect(consentSchema.safeParse({ purpose: "unknown", policyVersion: "privacy-2026-12", granted: true }).success).toBe(false);
  });
});
