import { describe, expect, it } from "vitest";
import { LANGUAGE_OPTIONS, PRIORITY_TRANSLATION_REQUIREMENTS } from "./index";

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

  it("distinguishes seven registered languages from six priority requirements", () => {
    expect(LANGUAGE_OPTIONS).toHaveLength(7);
    expect(PRIORITY_TRANSLATION_REQUIREMENTS).toHaveLength(6);
    expect(PRIORITY_TRANSLATION_REQUIREMENTS.reduce((count, requirement) => count + requirement.directions.length, 0)).toBe(8);
  });
});
