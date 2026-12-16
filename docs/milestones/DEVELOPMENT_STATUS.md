# Development Status

**Date:** 2026-12-16
**Current milestone:** M14.2 Universal Operational Data Controls
**State:** M14.2 local implementation and documentation are complete and scoped for review. Export, consent, bounded retention, backup/recovery runbooks, and audit-monitoring design are implemented without enabling paid infrastructure. No deployment, credential change, or provider activation was performed.

## M14.2 implementation

Implemented:

- Authenticated `GET /v1/auth/export` produces a versioned JSON export derived from the authenticated user, containing only that user's account metadata, conversations/messages, and consent history.
- Export responses omit password hashes, session/token hashes, reset records, audit records, credentials, and raw audio, and emit a fixed download filename.
- Authenticated consent endpoints persist append-only purpose, policy version, granted state, ownership, and timestamp records for the approved privacy purposes.
- Retention configuration is disabled by default. When explicitly enabled with a positive day count, cleanup runs in bounded batches and removes only expired conversations/messages.
- Retention cleanup does not remove users, sessions, consent records, or audit events, and MongoDB cleanup uses a transaction.
- Atlas tier-conditional backup guidance, separate-test-database restore steps, and audit monitoring/alerting design are documented.

M14.2 limitations:

- The actual Atlas tier is not recorded in source and cannot be inferred from the private URI. No backup feature was enabled.
- `mongodump`, `mongorestore`, and `mongosh` are unavailable in this workspace, so no real restore drill was executed.
- No production scheduler, export object store, download throttling, external metrics sink, alert channel, tamper-evident audit store, or legal-hold workflow is implemented.

## M14.1 implementation

Implemented:

- MongoDB account deletion runs in a session transaction and removes the user, sessions, password-reset records, conversations, messages, and prior user audit records atomically.
- A forced post-delete failure test verifies transaction rollback preserves all related records.
- The memory store has equivalent rollback behavior for deterministic local tests.
- Fixed-schema audit events cover registration, login success/failure, logout, session revocation, authenticated ownership failures, and account deletion.
- Audit records intentionally exclude passwords, session tokens, reset tokens, message content, raw audio, credentials, and arbitrary request data.
- Account deletion is reauthenticated by the existing password-protected route and the success event is created inside the same MongoDB transaction.

Remaining M14.1 risks:

- The last Atlas retry was blocked by the current runner IP not being allowed by Atlas. The earlier connected run executed the deletion transaction test successfully; rerun the full suite after the runner IP is permitted.
- Audit writes are currently best-effort and silently fail closed to avoid leaking sensitive data; production alerting and durable audit delivery are still required.
- Data export, consent records, and bounded retention are implemented locally; backup configuration, real restore drills, retention propagation, and recovery runbooks remain operational gaps.

## What was inspected

- Workspace: `C:\Users\DAVE OK\Downloads\Dev AI communication`
- Repository state: Git repository exists with the existing M1 history and user changes preserved.
- Existing application before M1: the Next.js web application from the previous M1 slice; preserved and extended.
- Existing project configuration: pnpm workspace, Turborepo, Next.js web app, Expo mobile app, shared packages, and documentation.
- Dependencies installed by this continuation: Expo SDK 58, Expo Router, React Native, React Native Web, shared-package tooling, and mobile linting dependencies.
- Paid services, subscriptions, infrastructure, API credits, and model downloads: none used.

## M3 implementation

The approved local milestone adds a provider-independent authentication and persistence boundary without creating MongoDB Atlas or any paid/external infrastructure.

Implemented:

- `apps/api`: Fastify TypeScript REST API with health, registration, login, current-user, logout, revoke-all, account deletion, generic password-reset request/confirmation, conversations, and messages.
- `packages/validation`: shared Zod schemas for authentication and conversation/message boundaries. Message input is strict and does not accept raw audio fields.
- Passwords use Node `crypto.scrypt`; sessions use random opaque tokens whose hashes are stored in the selected store, with expiry and revocation.
- Web uses secure HTTP-only session cookies plus double-submit CSRF checks for cookie mutations.
- Mobile uses bearer sessions with the token stored through Expo SecureStore.
- `MemoryStore` supports local development and tests. `MongoStore`/Mongoose is available when `API_STORAGE=mongo` and a private `MONGODB_URI` are supplied locally; no cluster was created.
- Conversation/message repository operations are owner-scoped. Account deletion removes the user and associated sessions, reset records, conversations, and messages.
- Web `/auth` and mobile `/auth` screens call the local API; the existing M1 dashboard and routes remain preserved.

Known partials:

- The web and mobile dashboards load owner-scoped conversation history through the API; memory storage resets when the API restarts.
- Password recovery intentionally does not email or reveal reset tokens; no delivery provider has been approved.
- MongoDB deletion is transactional and tested; backup/recovery controls, encrypted offline stores, and production retention policy remain future work.
- AI, speech, translation, raw-audio processing, offline models, OCR/documents, groups, and calls are not implemented or simulated.
- Production controls are tracked in `docs/security/PRODUCTION_DATA_CONTROLS.md`; exports, consent, and bounded retention are implemented, while backup configuration, restore drills, external alerting, and recovery ownership remain pending.

## M3 client integration completed in this continuation

- Web dashboard retrieves authenticated, owner-scoped conversation history.
- Web creates conversations and persists original-text messages through the existing API with CSRF protection.
- Mobile conversation and history screens retrieve and persist authenticated conversations through bearer sessions stored in Expo SecureStore.
- Web and mobile account controls support sign-out, revoke-all-sessions, password reauthentication, explicit `DELETE` confirmation, and account deletion.
- Web and mobile password-recovery screens call the existing request and confirmation endpoints. Token delivery remains unavailable until a recovery provider is approved.
- Added web and mobile API-client integration tests plus API tests for message ownership, persistence, revoke-all, related-data deletion, and generic recovery responses.

## M2 registry foundation implemented

- Added `packages/language-registry` with initial language metadata, scripts, directions, dialect metadata, capability states, quality status, and evidence fields.
- Added registry coverage for Afaan Oromoo, Arabic, English, Amharic, Somali, Swahili, and French, including all 42 non-identical initial directions.
- Added public `GET /v1/capabilities` registry endpoint.
- Updated web and mobile capability displays to consume the shared registry instead of duplicating static capability assumptions.
- No provider, model, external service, or paid capability is marked available.

## Weekend MVP translation slice

- Added authenticated `POST /v1/translate` with strict validation and owner-session authentication.
- Added a server-only LibreTranslate-compatible adapter with timeout, provider failure handling, and structured results.
- Added web and mobile “Translate & save” actions; no translation fallback or hardcoded result exists.
- When no provider endpoint is configured, the API returns `503 translation_not_configured`.
- Added API adapter/provider tests; live provider verification remains blocked until an approved endpoint and credentials exist.
- Deployment instructions and release blockers are documented in `docs/deployment/MVP_DEPLOYMENT.md`.

## Weekend MVP audit

- Feature-by-feature status is recorded in `docs/milestones/MVP_IMPLEMENTATION_MATRIX.md`.
- The existing M0, M1, M3, and M2 registry implementations are preserved.
- No translation, speech, OCR, offline, calling, or deployment credential was found in source or environment configuration.
- The API and web development servers can run locally with memory storage; MongoDB and native Android build dependencies are unavailable on this computer.

## MVP web audit and approved improvements

- Full web feature-by-feature status is recorded in `docs/milestones/WEB_MVP_AUDIT.md`.
- Language source/target selection and swapping now update the active conversation pair and capability status.
- Conversation history search, refresh, no-match, loading, and retryable error states are functional.
- Original-text visibility and save-confirmation settings now affect the current conversation session; future repair preference remains explicitly unconnected.
- Account security and deletion links point to the existing authenticated account screen; the export API is implemented, but a dedicated account-screen download control remains planned.
- Responsive browser layout and accessibility foundations were preserved and improved without starting M4 or M5.
- Web verification passed on commit `7011596`: typecheck, ESLint, 3 tests, production build, and diff validation.

## Local persistence and deployment preparation

- Local testing requires no environment file when using the safe default `API_STORAGE=memory`.
- MongoDB persistence is prepared through the existing Mongoose adapter and documented configuration, but no MongoDB runtime test was claimed because MongoDB and Docker are unavailable locally.
- Production configuration now refuses unsafe combinations: production requires `API_STORAGE=mongo`, `COOKIE_SECURE=true`, and an HTTPS `WEB_ORIGIN`.
- Added compound owner/query indexes and an opt-in `pnpm --filter @uac/api test:mongo` integration harness. It skips without `MONGODB_TEST_URI` and has not been reported as passed.
- Separate web/API deployment instructions, HTTPS cookie requirements, MongoDB requirements, backup controls, and approval gates are documented in `docs/deployment/MVP_DEPLOYMENT.md` and `docs/security/PRODUCTION_DATA_CONTROLS.md`.

## Environment evidence

| Tool or resource | Observed state |
| --- | --- |
| Windows | Windows 11 Pro, 64-bit, build 26300 |
| CPU | 11th Gen Intel Core i7-1185G7, 8 logical processors |
| Memory | 15.69 GB physical; approximately 5.07 GB free during inspection |
| Disk | C: approximately 292.90 GB free; D: approximately 83.57 GB free |
| Node.js | v26.14.0 |
| npm | 11.21.3 |
| pnpm | 12.29.0 |
| Git | 2.56.1.windows.1 |
| VS Code CLI | 1.147.0 |
| Android SDK/ADB | Not detected |
| Java/Javac | Not detected |
| Gradle | Not detected |
| Docker | Not detected |
| MongoDB shell | Not detected |
| Watchman | Not detected |

Node 26 is supported by the Expo SDK 58 package metadata used here. Native device/build validation is still blocked by the missing Android SDK/ADB, Java/Gradle, and macOS/Xcode environment.

## Files created

- `docs/requirements/MASTER_REQUIREMENTS.md`
- `docs/architecture/SYSTEM_ARCHITECTURE.md`
- `docs/architecture/TECHNOLOGY_DECISIONS.md`
- `docs/milestones/ROADMAP.md`
- `docs/security/PRIVACY_AND_SECURITY.md`
- `docs/testing/QUALITY_STRATEGY.md`
- `docs/milestones/DEVELOPMENT_STATUS.md`

## M1 implementation completed in this slice

- Added pnpm workspace and Turborepo configuration.
- Added a Next.js web application under `apps/web`.
- Added responsive navigation for Conversation, Calls, Groups, Camera & docs, Learning, Vocabulary, and Settings.
- Added flagship Arabic ↔ Afaan Oromoo language-pair UI with RTL readiness messaging.
- Added accessible empty, loading-boundary, capability, and future-milestone states.
- Added explicit capability-truth messaging so the interface does not imply that providers, calls, or offline models are connected.
- Added responsive layout behavior for desktop, tablet, and mobile widths.
- Added a small unit test proving the initial build does not claim provider or offline-model availability.
- Added shared `@uac/contracts` package for language, capability, and navigation contracts.
- Added shared `@uac/design-tokens` package for cross-platform colors, spacing, radii, and typography.
- Added native Expo Router mobile app under `apps/mobile` with welcome/onboarding, dashboard, language picker, voice conversation, history, offline, and settings screens.
- Added web history, translation-settings, settings, unavailable/future-state, and language-selection dialog interfaces.
- Added reusable web primitives for cards, action buttons, screen states, and accessible dialogs.

Application files added:

- `apps/web/app/layout.tsx`
- `apps/web/app/page.tsx`
- `apps/web/app/globals.css`
- `apps/web/app/page.test.ts`
- `apps/web/vitest.config.ts`
- `apps/web/next.config.mjs`
- `apps/web/eslint.config.mjs`
- `apps/web/tsconfig.json`
- `apps/web/package.json`
- `apps/web/app/components/primitives.tsx`

Mobile application files added:

- `apps/mobile/app/_layout.tsx`
- `apps/mobile/app/index.tsx`
- `apps/mobile/app/(tabs)/_layout.tsx`
- `apps/mobile/app/(tabs)/index.tsx`
- `apps/mobile/app/(tabs)/conversation.tsx`
- `apps/mobile/app/(tabs)/history.tsx`
- `apps/mobile/app/(tabs)/offline.tsx`
- `apps/mobile/app/(tabs)/settings.tsx`
- `apps/mobile/app/language-picker.tsx`
- `apps/mobile/src/ui.tsx`
- `apps/mobile/app.json`
- `apps/mobile/metro.config.js`
- `apps/mobile/babel.config.js`

Shared package files added:

- `packages/contracts/src/index.ts`
- `packages/contracts/src/index.test.ts`
- `packages/design-tokens/src/index.ts`
- `packages/design-tokens/src/index.test.ts`

Workspace files added:

- `package.json`
- `pnpm-workspace.yaml`
- `turbo.json`
- `tsconfig.base.json`
- `.gitignore`
- `README.md`
- `pnpm-lock.yaml` generated by dependency installation

## Dependencies added

- Next.js `16.4.5`
- React `19.2.0`
- React DOM `19.2.0`
- TypeScript, ESLint, `eslint-config-next`, Vitest, and Turborepo tooling
- Expo `58.1.3` / Expo Router `58.1.0`
- React Native `0.88.2` / React Native Web `0.21.4`
- React Native Safe Area Context `5.11.1` / Screens `4.31.0`
- Expo ESLint configuration `58.0.4`

Only open-source npm dependencies were installed. No AI provider, database, cloud service, subscription, or model was added.

## Commands executed

- Read-only workspace listing and Git status check.
- Read-only toolchain version checks for Node.js, npm, pnpm, Git, npx, and VS Code.
- Read-only availability checks for Android/Java/Gradle/Docker/MongoDB/Watchman.
- Read-only Windows, CPU, memory, and disk checks.
- Read-only Expo/React Native package compatibility checks.
- `pnpm install` for the approved open-source M1 dependencies.

## Tests, type checks, builds, and smoke checks

- `pnpm typecheck` — passed: web, mobile, contracts, and design-token type-check tasks succeeded.
- `pnpm lint` — passed: web and mobile ESLint tasks succeeded.
- `pnpm test` — passed: web, mobile, and contracts; 3 test files and 3 tests passed.
- `pnpm build` — passed: Next.js production build generated the `/` route as static content.
- `pnpm --filter @uac/web start` — server started successfully on `http://localhost:3000`.
- `Invoke-WebRequest http://localhost:3000` — passed with HTTP 200, HTML content type, and expected landing/translation-settings content.
- `pnpm --filter @uac/mobile typecheck` — passed.
- `pnpm --filter @uac/mobile lint` — passed after correcting the Expo flat-config import extension.
- `pnpm --filter @uac/mobile test` — passed: 1 test file, 1 test.
- `pnpm --filter @uac/mobile exec expo config --type public` — passed; resolved iOS, Android, and web targets with Expo SDK 58.
- `pnpm --filter @uac/mobile exec expo install --check` — passed; dependencies match Expo SDK 58 expectations.
- `pnpm --filter @uac/mobile exec expo export --platform web` — passed; bundled all Expo Router routes and exported static web output.
- `pnpm --filter @uac/contracts typecheck` — passed.
- `pnpm --filter @uac/contracts test` — passed: 1 test file, 1 test.
- `pnpm --filter @uac/design-tokens typecheck` — passed.
- `pnpm --filter @uac/design-tokens exec vitest run` — passed: 1 test file, 1 test.

The temporary local server was stopped after the smoke check.

### M3 continuation verification

- Direct API type-check, lint, and test — passed; 1 test file, 8 tests passed.
- Direct web type-check, lint, test — passed; 2 test files, 3 tests passed.
- Direct web production build — passed; `/` and `/auth` generated.
- Direct mobile type-check, lint, test — passed; 2 test files, 3 tests passed.
- Expo public configuration — passed for iOS, Android, and web.
- Expo web export — passed with all 14 routes bundled.
- MongoDB runtime check — not run because `mongod`, `mongosh`, `mongo`, and Docker are not installed or available on PATH.
- Workspace Turbo command — parallel execution encountered Windows `spawn UNKNOWN`; equivalent direct package checks passed sequentially.

### M2 registry verification

- Language-registry type-check — passed.
- Language-registry tests — passed; 1 test file, 3 tests passed.
- API type-check, lint, tests — passed; 1 test file, 9 tests passed.
- Web type-check, lint, tests — passed; 2 test files, 3 tests passed.
- Mobile type-check, lint, tests — passed; 2 test files, 3 tests passed.
- Web production build — passed; `/` and `/auth` generated.
- Expo configuration and web export — passed; iOS, Android, and web targets resolved, 14 routes exported.
- Live local API smoke test — passed; `/health` and `/v1/capabilities` returned HTTP 200, 7 languages and 42 directions.

## M1 limitations remaining after the M3 slice

- No real translation, speech recognition, speech synthesis, calls, OCR, or offline model is connected.
- Authentication and baseline persistence are now implemented in the separate M3 slice above; the web and mobile conversation/history screens now hydrate owner-scoped history.
- Navigation items for later milestones intentionally show honest future-state notices.
- The shared capability registry foundation is implemented; provider/model evidence and verified capabilities remain future registry work.
- The web app is verified through build and HTTP smoke checks; cross-browser visual and screen-reader testing remains outstanding.
- The mobile app is verified through TypeScript, ESLint, unit tests, Expo config resolution, and web export; no Android emulator/device or iOS simulator/device build was run.
- Native platform projects were not generated because Android SDK/Java/Gradle and macOS/Xcode are unavailable; Expo configuration targets both platforms.
- The registry currently reports conservative no-provider states and does not claim translation, speech, or offline availability.

## M1 risks and open decisions

- Android/iOS native development prerequisites are missing from the detected PATH/environment.
- Native Android/iOS toolchain availability still needs to be resolved before device builds.
- Git and the existing GitHub remote are present; no new remote infrastructure was created in this milestone.
- MongoDB Atlas and provider/API services require explicit approval before provisioning or use.
- Offline AI feasibility depends on licensed models, device resources, model quality, and synchronization design.
- Ordinary cellular-call translation is constrained by OS, carrier, device, regional, and store policies; it is not a baseline promise.

## Historical M1 review scope

Please review:

1. The preserved requirements and capability-honesty rules.
2. The proposed monorepo and provider-independent architecture.
3. The technology decisions and explicit service-approval gates.
4. The M0–M14 roadmap and the cellular/offline risk boundaries.
5. The completed web screen-state additions and the native mobile screen flow.
6. The shared contracts and design-token boundaries.
7. Whether to initialize Git and whether to approve installing missing native development prerequisites later.

The next recommended task is to review the M2 registry foundation and then approve a provider-neutral AI adapter phase. No paid provider, model download, or M4 activation has started.
