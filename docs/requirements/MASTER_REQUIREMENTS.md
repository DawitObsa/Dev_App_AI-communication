# Universal AI Communication Platform — Master Requirements

**Working product name:** Universal AI Communication Platform  
**Vision:** Understand every language. Preserve every meaning. Connect every voice.  
**Status:** M2 capability-registry phase; all approved product requirements remain preserved, with implementation status called out below.

## 1. Product intent

This product is a global communication platform, not a simple translation utility. It must help people communicate naturally across language barriers while preserving meaning, cultural context, dialects, terminology, speaker intent, and uncertainty.

The product is African-language-first in its research and quality priorities. The flagship language experience is Arabic ↔ Afaan Oromoo. The initial language set is:

| Code | Language |
| --- | --- |
| `om` | Afaan Oromoo |
| `ar` | Arabic |
| `en` | English |
| `am` | Amharic |
| `so` | Somali |
| `sw` | Swahili |
| `fr` | French |

Language availability and AI capability availability are separate concepts. The product must expose a capability registry and must never imply that a language supports speech recognition, translation, synthesis, offline use, or any other feature unless that capability is actually available and tested.

## 2. Functional requirements

### 2.1 Real-time voice translation

- Two-way speech recognition.
- Translation in both directions.
- Natural speech synthesis.
- Push-to-talk and conversational modes.
- Live captions and transcripts.
- Original and translated speech playback.
- Runtime language switching.
- Conversation history and user corrections.
- Context-aware translation.
- Speaker-turn and interruption handling.
- Confidence and uncertainty indicators.
- Safe handling when recognition or translation confidence is low; the system must not invent speech.

### 2.2 Universal phone-call translation

- In-app voice calls.
- In-app video calls.
- Automatic incoming-call translation when enabled and supported.
- Manual incoming-call translation controls.
- Automatic and manual outgoing-call translation.
- Two-way translated speech.
- Automatic language detection.
- Live captions.
- Caller and receiver language preferences.
- Speaker-turn, interruption, latency, and failure handling.

Ordinary cellular-call translation is a long-term requirement with a hard feasibility gate. The platform must investigate Android, iOS, operating-system, carrier, telecom, and regional restrictions. An ordinary mobile application must not be assumed to capture or inject cellular call audio. Universal compatibility must not be promised without device- and carrier-specific verification. Where system or carrier APIs do not permit the capability, the product must offer an honest alternative such as an in-app call or companion workflow.

### 2.3 Group communication

- Multilingual group conversations.
- Group voice and video calls.
- Speaker identification.
- Participant-specific language preferences.
- Translated captions per participant.
- Meeting transcription and summaries.
- Consent and visibility controls for recording, transcription, and summaries.

### 2.4 Smart conversation repair

- Detect uncertain recognition and translation.
- Ask users to clarify ambiguous words or phrases.
- Recognize names, idioms, entities, and context.
- Offer alternative translations when appropriate.
- Allow corrections and terminology preferences.
- Preserve user-approved terminology.
- Avoid fabricating content when audio, text, or context is insufficient.

### 2.5 Camera and document translation

- Camera-based translation.
- OCR for signs, menus, labels, and other visible text.
- Image translation.
- PDF, DOCX, and TXT translation.
- Layout preservation where technically possible.
- Export of translated documents.
- Clear warnings when formatting, tables, handwriting, or OCR quality may be degraded.

### 2.6 Genuine offline communication

- Downloadable language packs.
- Offline speech recognition.
- Offline translation.
- Offline speech synthesis.
- Local phrasebooks.
- Offline conversation history.
- Synchronization after connectivity returns.
- Automatic cloud/local fallback.
- Model version, size, license, device compatibility, and quality metadata.

Offline capability may be advertised only after compatible models are installed, exercised on supported devices, and covered by acceptance tests. A language listed in the UI is not proof of offline support.

### 2.7 African-language intelligence

- Regional dialect support.
- African accents and pronunciation.
- Cultural context and culturally appropriate alternatives.
- Regional vocabulary.
- Community contributions.
- Human-reviewed language datasets.
- Translation quality evaluation by language, dialect, domain, and direction.
- Dataset provenance, consent, licensing, and governance.

### 2.8 Personal communication assistant

- Personal vocabulary.
- Preferred terminology.
- Language learning.
- Pronunciation assistance.
- Grammar assistance.
- Writing assistance.
- Quizzes and learning exercises.
- User-controlled language memory.

Personal memory must be scoped, inspectable, editable, exportable, and deletable.

### 2.9 Accessibility and internationalization

- Large controls.
- Screen-reader support.
- Voice navigation.
- High-contrast presentation.
- Adjustable speech speed.
- Captions.
- RTL support for Arabic.
- Accessible conversation interfaces.
- Localized dates, numbers, and text direction where applicable.

Accessibility is a release requirement, not a later polish task.

### 2.10 Privacy-first AI

- Secure authentication.
- Explicit consent for sensitive processing.
- Data minimization.
- Encryption in transit and at rest.
- User-controlled conversation history.
- Export and deletion.
- No default retention of raw audio.
- Strict separation between private conversations and training datasets.
- No training on private conversations without explicit, informed consent.
- Auditable provider and model data-processing terms.

### 2.11 Future ecosystem

- Developer APIs.
- Business workspaces.
- Educational workspaces.
- Community language contribution platform.
- Advanced meeting translation.
- Video subtitles.
- Additional communication integrations.

These capabilities are preserved in the roadmap but must not be represented as implemented before their milestone is complete.

## 3. Cross-cutting quality requirements

- Strict TypeScript and shared validation at trust boundaries.
- Provider-independent AI adapters.
- Honest capability registry and model metadata.
- Meaningful loading, retry, timeout, partial-result, and error states.
- Observable latency, quality, safety, and cost-related metrics without exposing private content unnecessarily.
- Reproducible tests for critical paths.
- No fake AI behavior or hardcoded sample translations presented as live functionality.
- Secrets remain server-side; no private provider credentials in mobile or web clients.
- Cloud services, paid APIs, subscriptions, infrastructure, and credits require explicit approval before adoption.
- Android and iOS readiness must be preserved even when native modules are required.

## 4. Capability truth model

The registry must distinguish at least:

- Language identity and script.
- Supported direction pairs.
- Text translation, speech recognition, speech synthesis, OCR, and offline support.
- Provider/model and version.
- Quality status: experimental, evaluated, production, or retired.
- Device, OS, region, licensing, and network constraints.
- Known dialect and domain limitations.
- Last evaluation date and evidence link.

The UI, API, routing layer, and documentation must consume this registry rather than duplicating assumptions.

## 5. Approval and change control

M0 is limited to inspection, environment assessment, architecture, requirements, roadmap, security, and quality documentation. M1 must not begin until the user explicitly reviews and approves M0. New requirements must be added here with their approval status and rationale.

## 5.1 M3 implementation status

Implemented in this milestone:

- Local REST authentication with validated registration/login, scrypt password hashing, opaque expiring sessions, session logout, and revoke-all.
- Secure web cookie sessions with CSRF protection for cookie-authenticated mutations.
- Mobile bearer sessions designed for Expo SecureStore.
- User-owned conversations and messages with server-side authorization checks.
- Account deletion that removes the user and associated session, recovery, conversation, and message records in the selected store.
- Local in-memory persistence for development/tests and an optional Mongoose/MongoDB adapter without provisioning Atlas.
- Security tests covering authentication, ownership authorization, CSRF, rate limiting, session expiry, session revocation, and deletion.

Partial or planned:

- Web and mobile auth, conversation-history, original-text persistence, account lifecycle, and recovery screens are connected to the local API.
- Password recovery creates an expiring server-side record but does not deliver a token because no email provider is approved.
- Production MongoDB transactions, backups, encryption/key management, audit events, exports, consent records, and operational monitoring require a later security/production review.
- AI providers, speech, translation, offline models, camera/document processing, groups, and calls remain unimplemented and must continue to use replaceable adapters.

## 5.2 Full-platform execution status

The dependency-aware implementation checklist is maintained in `docs/milestones/IMPLEMENTATION_CHECKLIST.md`. The execution sequence and approval gates are maintained in `docs/milestones/EXECUTION_PLAN.md`. M2 is now the active no-provider phase; M4 provider activation remains approval-gated.

## 6. M1 implementation boundary

The current M1 implementation is a UI foundation only:

- Web and mobile navigation, layouts, language selection interfaces, conversation/history/settings/offline states, capability disclosures, and accessibility-oriented controls are implemented as UI foundations.
- Shared language identifiers, capability status types, navigation terminology, and design tokens are implemented in shared packages.
- Real translation, speech recognition, speech synthesis, calls, OCR, document processing, offline models, synchronization, and provider integrations remain planned. Authentication and baseline persistence now exist in the separate M3 slice described above.
- Any screen that represents a future capability must visibly communicate its current status and milestone rather than simulate a working AI feature.
