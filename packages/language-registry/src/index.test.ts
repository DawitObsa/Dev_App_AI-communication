import { describe, expect, it } from "vitest";
import { DIRECTION_CAPABILITY_REGISTRY, getCapabilitySummaries, getDirectionCapabilities, LANGUAGE_CAPABILITY_REGISTRY, registrySnapshot } from "./index.js";

describe("language capability registry", () => {
  it("covers every initial language and preserves Arabic RTL metadata", () => {
    expect(LANGUAGE_CAPABILITY_REGISTRY).toHaveLength(7);
    expect(LANGUAGE_CAPABILITY_REGISTRY.find((language) => language.languageCode === "ar")?.direction).toBe("rtl");
    expect(LANGUAGE_CAPABILITY_REGISTRY.find((language) => language.languageCode === "om")?.dialects.length).toBeGreaterThan(0);
  });

  it("does not advertise unconfigured AI or offline capabilities as available", () => {
    const direction = getDirectionCapabilities("ar", "om");
    expect(direction?.capabilities["text-translation"]).toBe("not-configured");
    expect(direction?.capabilities["offline-translation"]).toBe("unavailable");
    expect(getCapabilitySummaries("ar", "om").some((summary) => summary.status === "available")).toBe(false);
  });

  it("publishes all non-identical initial language directions", () => {
    expect(DIRECTION_CAPABILITY_REGISTRY).toHaveLength(42);
    expect(registrySnapshot().version).toBe("m2-local-1");
  });

  it("can expose provider evidence without changing unverified defaults", () => {
    const snapshot = registrySnapshot([{ sourceLanguage: "om", targetLanguage: "ar", status: "available", evidence: ["mock-provider-test"] }]);
    const direction = snapshot.directions.find((item) => item.sourceLanguage === "om" && item.targetLanguage === "ar");
    expect(direction?.capabilities["text-translation"]).toBe("available");
    expect(direction?.evidence).toEqual(["mock-provider-test"]);
    expect(snapshot.directions.find((item) => item.sourceLanguage === "ar" && item.targetLanguage === "om")?.capabilities["text-translation"]).toBe("not-configured");
  });
});
