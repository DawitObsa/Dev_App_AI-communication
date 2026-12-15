# System Architecture

**Status:** M2 language registry plus M3 authentication/persistence implementation
**Scope:** Foundation plus shared capability truth, local authentication, and conversation persistence. No external infrastructure is provisioned.

## 1. Architectural principles

1. Treat communication quality and uncertainty as first-class product data.
2. Separate language presence from verified capability.
3. Keep provider secrets and provider-specific policy on the server.
4. Use ports and adapters so cloud, local, and future providers can change independently.
5. Keep private user data separate from evaluation and training datasets.
6. Design mobile, web, and API clients against shared contracts.
7. Make offline behavior explicit, testable, and model-dependent.
8. Prefer reversible, observable operations with clear failure states.

## 2. Proposed monorepo

```text
apps/
  mobile/                  # React Native + Expo + Expo Router
  web/                     # Next.js responsive web/PWA
  api/                     # Node.js + TypeScript REST/WebSocket API

packages/
  shared/                  # Shared utilities and domain primitives
  types/                   # Shared TypeScript contracts
  validation/              # Zod schemas and boundary validation
  language-registry/       # Languages, capabilities, models, evaluations
  ai-core/                 # Provider-neutral orchestration and ports
  ui/                      # Cross-client design tokens and reusable UI logic
  config/                  # Shared lint, format, TypeScript, and build config

Current shared packages:

  contracts/               # Language, capability, and navigation contracts
  design-tokens/           # Cross-platform colors, spacing, typography, radii
  language-registry/       # Registry metadata, capabilities, directions, and evidence fields

docs/
  architecture/
  requirements/
  decisions/
  milestones/
  security/
  testing/
```

The M1 web application, mobile application, `contracts`, and `design-tokens` packages are preserved. `apps/api`, `packages/validation`, and `packages/language-registry` now provide the local backend and capability-truth slices. AI adapters, WebSocket sessions, and remaining target packages remain planned.

## 3. Logical components

### Clients

- **Mobile client:** React Native, Expo, TypeScript, Expo Router; native Android/iOS modules only behind stable interfaces.
- **Web client:** Next.js, React, TypeScript, responsive PWA behavior, IndexedDB for approved offline data.
- **Shared UI/domain code:** platform-neutral types, validation, capability presentation, accessibility rules, and state machines where safe.

### API and real-time edge

- REST API for authentication, profiles, capability discovery, conversations, history, corrections, documents, and administration.
- WebSockets for live captions, conversation events, call signaling, participant state, and partial AI results.
- Authentication, authorization, rate limits, consent checks, request validation, and audit events at the edge.
- No provider credentials or privileged orchestration logic in clients.

### M3 implemented API boundary

- `apps/api` is a Fastify REST API with `/health`, authentication, account recovery initiation/confirmation, conversations, messages, and account deletion routes.
- `packages/validation` owns Zod request schemas shared by the API and future clients.
- `API_STORAGE=memory` is the default local/test store. `API_STORAGE=mongo` selects Mongoose models through `MONGODB_URI`; no Atlas cluster is created by this milestone.
- Web clients use an opaque database-backed session in an `HttpOnly`, `SameSite=Lax` cookie. Cookie-authenticated mutations require a double-submit CSRF token.
- Mobile clients use bearer presentation of an opaque session token stored through Expo SecureStore. Tokens are never password-derived or JWT claims.
- Conversations and messages are always queried with the authenticated `ownerId`; cross-user access returns not-found semantics. Account deletion removes the user, sessions, reset records, conversations, and messages.
- Passwords use Node's built-in `crypto.scrypt` with a per-password random salt. Password reset requests return a generic response and do not expose reset tokens because no email delivery provider has been approved.
- Raw audio is absent from the persistence contracts and is not stored by default.

### M2 registry boundary

- `packages/language-registry` is the shared source for initial language metadata and capability states.
- `GET /v1/capabilities` exposes registry metadata without requiring authentication because it contains no user data or provider secrets.
- Registry status is intentionally conservative: current AI and offline states are `not-configured` or `unavailable`, never `available` without evidence.
- Provider/model identity, evaluation evidence, constraints, licensing, and quality status are modeled for future adapters but no provider is activated in M2.

### Domain services

- Identity and access.
- User preferences, language preferences, and terminology memory.
- Conversation and message history.
- Call signaling and media-session coordination.
- Translation orchestration.
- Speech recognition orchestration.
- Speech synthesis orchestration.
- OCR and document processing.
- Offline pack catalog and synchronization.
- Capability registry and evaluation evidence.
- Consent, retention, export, deletion, and privacy controls.
- Quality evaluation and community contribution governance.

These are logical boundaries first. They should not become independently deployed services until operational evidence justifies that complexity.

## 4. AI orchestration

The `ai-core` package should define provider-neutral ports such as:

- `SpeechRecognizer` for streaming and batch recognition.
- `Translator` for text and context-aware translation.
- `SpeechSynthesizer` for streaming and batch synthesis.
- `OcrEngine` for image and camera text extraction.
- `LocalModelRuntime` for device/local execution.
- `CapabilityResolver` for verified routing decisions.

Each adapter must return structured metadata: provider/model, language direction, confidence, latency, partial/final status, safety or policy result, and error classification. Orchestration chooses cloud/local/fallback routes only when the capability registry and runtime constraints allow it.

## 5. Data and storage

- MongoDB Atlas with Mongoose is the proposed server persistence layer, subject to explicit approval and a later security/data-residency review.
- SQLite is the proposed mobile local store for encrypted, user-controlled offline data.
- IndexedDB is the proposed web offline store with explicit quotas and synchronization rules.
- Raw audio is ephemeral by default and should not be persisted unless the user explicitly requests recording and the applicable consent rules are satisfied.
- Conversation records should separate source content, translated content, confidence, corrections, terminology decisions, consent, retention, and deletion state.
- Large documents and media should use an approved object-storage abstraction rather than embedding binary data in core records.

## 6. Real-time voice and calls

The first reliable call target is an in-app voice/video session where the platform controls signaling and media boundaries. A typical flow is:

```text
Client microphone
  -> consent + session policy
  -> speech recognition adapter
  -> translation adapter
  -> confidence/repair policy
  -> speech synthesis adapter
  -> translated audio + captions
  -> participant client
```

The pipeline must preserve original audio/captions when permitted, represent partial results, handle backpressure and interruption, and degrade to captions or push-to-talk when real-time synthesis is unavailable.

Ordinary cellular calls are a separate feasibility track. Android/iOS restrictions, call-audio access, audio injection, background execution, carrier behavior, regional law, and store policy must be experimentally verified before committing to a product contract. The architecture must support an explicit capability state of `unsupported`, `restricted`, or `verified`, rather than silently assuming access.

## 7. Offline architecture

Offline packs consist of signed metadata plus compatible models, tokenizers, voices, phrasebooks, and migrations. The client must verify:

- model integrity and provenance;
- license and region constraints;
- device CPU/GPU/RAM/storage requirements;
- supported language direction and feature set;
- model version and evaluation status;
- synchronization compatibility.

Cloud/local fallback must be policy-driven and visible to the user. Offline history synchronization needs conflict rules, encryption, deletion propagation, and a way to avoid uploading data the user has marked local-only.

## 8. Capability and provider boundaries

The registry is the source of truth for feature availability. Providers are replaceable adapters. A provider outage, license change, price change, model retirement, or quality regression must result in a controlled capability change rather than a broken promise.

## 9. Security boundaries

- Public clients are untrusted.
- API validates all input with shared Zod schemas.
- Authorization is enforced server-side per user, conversation, participant, workspace, and document.
- Provider credentials are server-only and loaded from approved secret management.
- Sensitive logs are minimized and redacted.
- Administrative and data-governance actions are audited.
- Export and deletion are explicit, authenticated, and verifiable.
- Production data-control planning is recorded in `docs/security/PRODUCTION_DATA_CONTROLS.md`; those controls are not enabled by the local milestone.

## 10. Delivery boundaries for the current milestone

M0 established documentation and decisions. M1 adds UI foundations for web and mobile. The approved M3 slice now adds local authentication, ownership-scoped persistence boundaries, and an optional Mongoose adapter. It does not claim that AI providers, offline models, OCR, or calls are implemented.
