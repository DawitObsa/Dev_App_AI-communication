import { describe, expect, it } from "vitest";
import { DESIGN_TOKENS } from "./index";

describe("shared design tokens", () => {
  it("keeps the platform brand colors stable", () => {
    expect(DESIGN_TOKENS.colors.greenDeep).toBe("#123e35");
    expect(DESIGN_TOKENS.radii.md).toBe(11);
  });
});
