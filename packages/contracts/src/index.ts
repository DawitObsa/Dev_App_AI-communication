export const LANGUAGE_OPTIONS = [
  { code: "om", name: "Afaan Oromoo", nativeName: "Afaan Oromoo", direction: "ltr" },
  { code: "ar", name: "Arabic", nativeName: "العربية", direction: "rtl" },
  { code: "en", name: "English", nativeName: "English", direction: "ltr" },
  { code: "am", name: "Amharic", nativeName: "አማርኛ", direction: "ltr" },
  { code: "so", name: "Somali", nativeName: "Soomaali", direction: "ltr" },
  { code: "sw", name: "Swahili", nativeName: "Kiswahili", direction: "ltr" },
  { code: "fr", name: "French", nativeName: "Français", direction: "ltr" },
] as const;

export type LanguageCode = (typeof LANGUAGE_OPTIONS)[number]["code"];
export type TextDirection = "ltr" | "rtl";

export type CapabilityStatus = "available" | "limited" | "not-configured" | "planned" | "unavailable";

export type CapabilityId =
  | "text-translation"
  | "speech-recognition"
  | "speech-synthesis"
  | "offline-translation"
  | "offline-speech"
  | "in-app-calls"
  | "video-calls"
  | "group-communication"
  | "conversation-repair"
  | "camera-ocr"
  | "document-translation"
  | "language-learning"
  | "personal-vocabulary";

export type CapabilitySummary = {
  id: CapabilityId;
  label: string;
  status: CapabilityStatus;
  detail: string;
};

export const CAPABILITY_LABELS: Record<CapabilityId, string> = {
  "text-translation": "Text translation",
  "speech-recognition": "Speech recognition",
  "speech-synthesis": "Speech synthesis",
  "offline-translation": "Offline translation",
  "offline-speech": "Offline speech",
  "in-app-calls": "In-app calls",
  "video-calls": "In-app video calls",
  "group-communication": "Multilingual groups",
  "conversation-repair": "Conversation repair",
  "camera-ocr": "Camera OCR",
  "document-translation": "Document translation",
  "language-learning": "Language learning",
  "personal-vocabulary": "Personal vocabulary",
};

export const CAPABILITY_STATUS_LABELS: Record<CapabilityStatus, string> = {
  available: "Available",
  limited: "Limited",
  "not-configured": "Not configured",
  planned: "Planned",
  unavailable: "Unavailable",
};

export const NAVIGATION_LABELS = {
  conversation: "Conversation",
  calls: "Calls",
  groups: "Groups",
  camera: "Camera & docs",
  learning: "Learning",
  vocabulary: "Vocabulary",
  settings: "Settings",
} as const;

export type NavigationKey = keyof typeof NAVIGATION_LABELS;
