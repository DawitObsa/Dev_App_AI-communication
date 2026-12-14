import { describe, expect, it } from "vitest";
import { LANGUAGE_OPTIONS } from "./index";

describe("shared communication contracts", () => {
  it("keeps the flagship languages in the shared registry", () => {
    expect(LANGUAGE_OPTIONS.map((language) => language.code)).toEqual([
      "om",
      "ar",
      "en",
      "am",
      "so",
      "sw",
      "fr",
    ]);
  });
});
