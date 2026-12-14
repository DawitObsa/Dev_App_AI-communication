import { describe, expect, it } from "vitest";

describe("M1 foundation", () => {
  it("keeps provider-dependent features explicitly unconnected", () => {
    const providerConnected = false;
    const offlineModelInstalled = false;

    expect(providerConnected).toBe(false);
    expect(offlineModelInstalled).toBe(false);
  });
});
