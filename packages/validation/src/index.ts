import { z } from "zod";
import { LANGUAGE_OPTIONS, type LanguageCode } from "@uac/contracts";

const languageCodeValues = LANGUAGE_OPTIONS.map((language) => language.code) as [LanguageCode, ...LanguageCode[]];
export const languageCodeSchema = z.enum(languageCodeValues);

export const clientKindSchema = z.enum(["web", "mobile"]).default("web");

export const emailSchema = z.string().trim().toLowerCase().email().max(254);

export const passwordSchema = z
  .string()
  .min(12)
  .max(128)
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[0-9]/, "Password must contain a number");

export const registerSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  email: emailSchema,
  password: passwordSchema,
  client: clientKindSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
  client: clientKindSchema,
});

export const accountDeleteSchema = z.object({ password: z.string().min(1).max(128) });

export const passwordResetRequestSchema = z.object({ email: emailSchema });

export const passwordResetConfirmSchema = z.object({
  token: z.string().min(32).max(256),
  password: passwordSchema,
});

export const consentPurposeSchema = z.enum([
  "conversation_persistence",
  "transcription",
  "recording",
  "provider_processing",
  "offline_synchronization",
  "dataset_contribution",
]);

export const consentSchema = z.object({
  purpose: consentPurposeSchema,
  policyVersion: z.string().trim().min(1).max(64),
  granted: z.boolean(),
});

export const conversationCreateSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  sourceLanguage: languageCodeSchema,
  targetLanguage: languageCodeSchema,
});

export const messageCreateSchema = z
  .object({
    sourceLanguage: languageCodeSchema,
    targetLanguage: languageCodeSchema,
    originalText: z.string().trim().min(1).max(20_000),
    translatedText: z.string().trim().max(20_000).optional(),
    confidence: z.number().min(0).max(1).optional(),
  })
  .strict();

export const translationRequestSchema = z.object({
  sourceLanguage: languageCodeSchema,
  targetLanguage: languageCodeSchema,
  text: z.string().trim().min(1).max(20_000),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ConversationCreateInput = z.infer<typeof conversationCreateSchema>;
export type MessageCreateInput = z.infer<typeof messageCreateSchema>;
export type TranslationRequestInput = z.infer<typeof translationRequestSchema>;
export type ConsentInput = z.infer<typeof consentSchema>;
