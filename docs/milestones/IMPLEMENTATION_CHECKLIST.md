# Universal AI Communication Platform — Implementation Checklist

**Status:** Living delivery checklist. Product requirements remain broader than the currently implemented M1/M3/M2 slices.

Legend: `[x]` verified implementation, `[~]` partial or foundation, `[ ]` planned, `[!]` approval or feasibility gate.

## Foundation and clients

- [x] pnpm/Turborepo monorepo with web, mobile, API, shared contracts, validation, and design tokens.
- [x] Next.js responsive web application.
- [x] Expo Router React Native application targeting Android, iOS, and web export.
- [x] Shared TypeScript contracts and strict boundary validation.
- [x] Loading, empty, error, unavailable, and capability-honesty states.
- [ ] Full cross-browser, screen-reader, device, and RTL accessibility audit.

## Identity, privacy, and persistence

- [x] scrypt password hashing and opaque expiring/revocable sessions.
- [x] HTTP-only web cookies with CSRF protection.
- [x] Expo SecureStore mobile sessions.
- [x] Owner-scoped conversation/message reads and writes.
- [x] Sign-out, revoke-all, reauthenticated account deletion, and generic recovery request/confirmation UI.
- [x] Local memory storage and optional Mongoose adapter.
- [x] Credential-free production configuration validation and opt-in MongoDB integration test harness.
- [x] MongoDB transactional account deletion and rollback coverage; Atlas access must be available when running the integration suite.
- [x] Fixed-schema audit events for registration, login, logout, session revocation, authorization failures, and account deletion.
- [x] Authenticated owner-scoped JSON data export excluding credentials and security-token records.
- [x] Timestamped consent records with purpose, policy version, grant state, and ownership checks.
- [x] Explicitly enabled, bounded retention cleanup for expired conversations/messages with account/session/audit safety boundaries.
- [~] Atlas backup/recovery and audit monitoring runbooks documented; actual tier confirmation, restore drill, alert delivery, and incident ownership remain pending.
- [ ] Configurable retention propagation across future object stores, offline queues, and legal holds.

## M2 language and capability registry

- [x] Language identity, scripts, directionality, dialect metadata, and region metadata foundation.
- [~] Capability state per language/direction/model: registry fields and conservative states exist; verified provider/model evidence is still missing.
- [~] Provider/model evidence, evaluation date, constraints, licensing, device and network requirements fields exist; evidence is not populated.
- [x] Registry API and registry-driven web/mobile presentation foundation.
- [x] Tests and UI rules preventing unsupported capabilities from being advertised as available.

## Translation and AI adapters

- [~] Provider-neutral translation port and server adapter exist; speech recognition, speech synthesis, OCR, and local-model ports remain planned.
- [~] Server-only translation credentials, timeout handling, and structured errors exist; retries, quotas, health, and cost telemetry remain planned.
- [ ] [!] Provider selection and cost approval before any external API activation.
- [~] Text translation request/response contract and web/mobile action exist; live provider verification, confidence, alternatives, terminology, and context remain unavailable.
- [ ] Smart repair for uncertainty, ambiguity, names, idioms, corrections, and non-fabrication.

## Voice communication

- [ ] Two-way Arabic ↔ Afaan Oromoo speech recognition, translation, and synthesis.
- [ ] Push-to-talk and conversational modes.
- [ ] Live captions, transcripts, original/translated audio, language switching, and speaker turns.
- [ ] Interruption handling, latency/backpressure, confidence, repair prompts, and failure fallback.
- [ ] African accents, pronunciation, dialects, cultural context, and quality evaluation.

## Calls and groups

- [ ] In-app voice and video calls with signaling and consent.
- [ ] Multilingual groups, speaker identification, participant preferences, translated captions, summaries.
- [ ] [!] Ordinary cellular incoming/outgoing translation feasibility experiments, supported-device matrix, legal review, and store-policy review.
- [ ] Honest in-app/companion fallback where cellular capture or injection is unavailable.

## Camera, documents, and learning

- [ ] Camera/image OCR and live sign/menu/label translation.
- [ ] PDF/DOCX/TXT ingestion, layout-aware translation, export, limits, and quality warnings.
- [ ] Personal assistant for writing, grammar, pronunciation, learning exercises, quizzes, and progress.
- [ ] Personal vocabulary and inspectable/editable terminology memory.

## Offline communication

- [ ] Signed language-pack catalog and model metadata.
- [ ] Download, integrity/license/device checks, versioning, rollback, and deletion.
- [ ] Offline speech recognition, translation, synthesis, phrasebooks, history, and synchronization.
- [ ] Cloud/local fallback with conflict rules and user-visible capability state.
- [!] Model licensing, device performance, storage, battery, quality, and platform approval.

## Community, ecosystem, and operations

- [ ] Community contributions, human review, provenance, licensing, moderation, and governance.
- [ ] Developer APIs, business/education workspaces, subtitles, and integrations.
- [ ] Observability, rate/cost controls, load testing, accessibility testing, disaster recovery, release gates, and production runbooks.
- [ ] Monetization design and legal/product approval; no paid activation without explicit approval.
