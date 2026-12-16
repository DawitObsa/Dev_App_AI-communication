# Development Roadmap

The milestones are sequential. A milestone is complete only when its implementation, verification, documentation, limitations, and security review are recorded. M1 must not start until M0 receives explicit user approval.

## M0 — Foundation and architecture

**Current milestone.** Inspect the repository and environment; preserve existing work; establish requirements, architecture, technology decisions, security posture, quality strategy, risks, and development status. No product feature implementation or dependency installation is included.

## M1 — UI/UX and application screens — implemented, review retained

Create the accessible information architecture, design tokens, navigation, responsive layouts, Arabic RTL handling, loading/error/empty states, and screen prototypes for conversation, calls, groups, camera/documents, learning, vocabulary, settings, consent, and capability status. The initial web and native mobile UI foundations, shared contracts, and shared tokens are implemented. Real AI, calls, persistence, and offline models remain out of scope. M1 is not complete until the remaining UI review and platform validation are accepted.

## M2 — Global language registry and capabilities — in progress

Implement the full runtime registry for languages, scripts, directions, providers/models, capabilities, constraints, evaluation status, and evidence. The M1 shared contract package is not the M2 runtime registry. Expose registry-driven UI and API contracts. Add tests that prevent unsupported features from being advertised. The shared registry/checklist phase is now in progress; no AI provider is activated.

## M3 — Backend, MongoDB Atlas, and authentication — approved local slice implemented

The local implementation includes a modular Fastify REST API, strict Zod validation, scrypt password hashing, opaque expiring/revocable sessions, secure web cookies, Expo SecureStore mobile sessions, memory persistence for tests/local development, and an optional Mongoose adapter for the intended MongoDB/Atlas path. Conversation/message ownership, CSRF, rate limiting, account deletion, personal-data deletion, owner-scoped exports, consent records, and bounded retention cleanup are tested. Atlas backup/restore execution, external alerting, WebSockets, and production retention operations remain incomplete. M4 has not started.

## M4 — Cloud translation provider adapters

After explicit provider approval, implement server-side adapters for text translation, speech recognition, and speech synthesis as applicable. Add timeouts, retries, quotas, provider health, structured errors, confidence handling, secret protection, and provider-contract tests.

## M5 — Two-way Arabic ↔ Afaan Oromoo voice translation

Deliver a tested flagship flow with push-to-talk and conversational modes, live captions, original/translated speech, language switching, corrections, confidence, repair prompts, and privacy controls. Measure latency and quality separately for both directions.

## M6 — In-app real-time calls, translated conversations, and groups

Implement in-app voice/video sessions, signaling, participant language preferences, speaker identification, translated captions, interruption handling, meeting transcription/summaries, and consent. Do not imply ordinary cellular support.

## M7 — Offline infrastructure and synchronization

Implement pack metadata, download/verification, local storage, offline history, local phrasebooks, synchronization, conflict rules, cloud/local fallback, deletion propagation, and user-visible capability state. Do not ship unsupported models as offline features.

## M8 — Genuine on-device AI models

Integrate compatible on-device speech recognition, translation, and synthesis models where licensed and tested. Publish device requirements, size, quality, latency, battery, thermal, and language limitations.

## M9 — Camera, OCR, and document translation

Implement camera/image OCR, PDF/DOCX/TXT ingestion, translation, layout-preserving output where feasible, export, permissions, file limits, and quality warnings.

## M10 — Language learning and writing assistant

Add pronunciation, grammar, writing assistance, quizzes, exercises, progress, and user-controlled learning privacy. Separate educational suggestions from authoritative translation claims.

## M11 — Personal vocabulary and language memory

Add terminology preferences, personal vocabulary, inspectable memory, correction workflows, synchronization, export, and deletion. Memory must remain user-controlled and isolated from training by default.

## M12 — Community language ecosystem and data governance

Add contribution workflows, human review, dialect/domain metadata, dataset provenance, consent/licensing, quality evaluation, moderation, and governance roles.

## M13 — Advanced communication, meetings, developer APIs, and ordinary cellular-call integration

Add advanced meetings, subtitles, APIs, integrations, and only those cellular-call paths proven by platform/carrier experiments and policy review. Provide supported-device matrices and honest alternatives for unsupported environments.

## M14 — Security, testing, accessibility, performance, and production readiness

Complete threat modeling, privacy review, penetration/security testing, load and latency testing, accessibility audits, offline/device matrix testing, disaster recovery, observability, incident response, release gates, and production runbooks.
