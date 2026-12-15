import { CAPABILITY_LABELS, LANGUAGE_OPTIONS, type CapabilityId, type CapabilityStatus, type LanguageCode } from "@uac/contracts";

export type CapabilityQuality = "experimental" | "evaluated" | "production" | "retired";

export type LanguageCapabilityRecord = {
  languageCode: LanguageCode;
  name: string;
  nativeName: string;
  script: "Arabic" | "Latin" | "Ethiopic";
  direction: "ltr" | "rtl";
  dialects: string[];
  qualityStatus: CapabilityQuality;
  evidence: string[];
  capabilities: Record<CapabilityId, CapabilityStatus>;
};

export type DirectionCapabilityRecord = {
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  qualityStatus: CapabilityQuality;
  evidence: string[];
  capabilities: Record<CapabilityId, CapabilityStatus>;
};

const capabilityIds = Object.keys(CAPABILITY_LABELS) as CapabilityId[];

function capabilityDefaults(): Record<CapabilityId, CapabilityStatus> {
  return Object.fromEntries(capabilityIds.map((id) => [id, id === "offline-translation" || id === "offline-speech" ? "unavailable" : "not-configured"])) as Record<CapabilityId, CapabilityStatus>;
}

const languageMetadata: Record<LanguageCode, Pick<LanguageCapabilityRecord, "script" | "dialects">> = {
  om: { script: "Latin", dialects: ["Western Afaan Oromoo", "Eastern Afaan Oromoo"] },
  ar: { script: "Arabic", dialects: ["Modern Standard Arabic", "Regional Arabic varieties"] },
  en: { script: "Latin", dialects: ["International English"] },
  am: { script: "Ethiopic", dialects: ["Amharic regional varieties"] },
  so: { script: "Latin", dialects: ["Somali regional varieties"] },
  sw: { script: "Latin", dialects: ["East African Swahili varieties"] },
  fr: { script: "Latin", dialects: ["International French"] },
};

export const LANGUAGE_CAPABILITY_REGISTRY: readonly LanguageCapabilityRecord[] = LANGUAGE_OPTIONS.map((language) => ({
  languageCode: language.code,
  name: language.name,
  nativeName: language.nativeName,
  script: languageMetadata[language.code].script,
  direction: language.direction,
  dialects: languageMetadata[language.code].dialects,
  qualityStatus: "experimental",
  evidence: [],
  capabilities: capabilityDefaults(),
}));

export const DIRECTION_CAPABILITY_REGISTRY: readonly DirectionCapabilityRecord[] = LANGUAGE_OPTIONS.flatMap((source) => LANGUAGE_OPTIONS.filter((target) => target.code !== source.code).map((target) => ({
  sourceLanguage: source.code,
  targetLanguage: target.code,
  qualityStatus: "experimental" as const,
  evidence: [],
  capabilities: capabilityDefaults(),
})));

export function getLanguageCapabilities(code: LanguageCode): LanguageCapabilityRecord | undefined {
  return LANGUAGE_CAPABILITY_REGISTRY.find((language) => language.languageCode === code);
}

export function getDirectionCapabilities(sourceLanguage: LanguageCode, targetLanguage: LanguageCode): DirectionCapabilityRecord | undefined {
  return DIRECTION_CAPABILITY_REGISTRY.find((direction) => direction.sourceLanguage === sourceLanguage && direction.targetLanguage === targetLanguage);
}

export function getCapabilitySummaries(sourceLanguage: LanguageCode, targetLanguage: LanguageCode) {
  const direction = getDirectionCapabilities(sourceLanguage, targetLanguage);
  return capabilityIds.map((id) => ({ id, label: CAPABILITY_LABELS[id], status: direction?.capabilities[id] ?? "unavailable", detail: direction?.capabilities[id] === "not-configured" ? "Provider/model not configured" : direction?.capabilities[id] === "unavailable" ? "No compatible model installed" : "Registry status" }));
}

export function registrySnapshot() {
  return { version: "m2-local-1", languages: LANGUAGE_CAPABILITY_REGISTRY, directions: DIRECTION_CAPABILITY_REGISTRY };
}
