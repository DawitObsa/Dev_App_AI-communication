import { describe, expect, it } from "vitest";
import { LANGUAGE_OPTIONS } from "@uac/contracts";

describe("mobile language foundation", () => {
  it("exposes Arabic and Afaan Oromoo for the flagship flow", () => {
    expect(LANGUAGE_OPTIONS.some((language) => language.code === "ar")).toBe(true);
    expect(LANGUAGE_OPTIONS.some((language) => language.code === "om")).toBe(true);
  });
});
