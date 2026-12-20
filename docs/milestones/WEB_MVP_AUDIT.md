# Web MVP Audit

**Audit date:** 2026-12-15  
**Scope baseline:** current `main` workspace after the M14.2/M14.3 preparation commits. Pre-existing user changes remain unmodified.
**Scope:** Existing Next.js web application, its API client, and the local API contracts. No M4 provider activation or M5 work is included.

## Feature matrix

| Surface or feature | Status | Verification or limitation |
| --- | --- | --- |
| Landing/workspace page | Working | `/` loads through the Next.js production build and local HTTP smoke test. |
| Registration | Working | Web form calls the API and creates an authenticated HTTP-only cookie session. |
| Login and current session | Working | Login and `/v1/auth/me` were verified locally. |
| Logout | Working | CSRF-protected logout revokes the active session; subsequent authenticated access returned `401`. |
| Account security | Working locally | Sign-out, revoke-all sessions, password reauthentication, account deletion, and recovery request/confirmation UI call existing API routes. Recovery token delivery is not connected. |
| Conversation creation | Working locally | Authenticated web flow creates an owner-scoped conversation using the selected language pair. |
| Original message saving | Working locally | Messages persist through the API and appear in the conversation workspace. |
| Conversation history | Working locally | History loads from the authenticated API, supports search, refresh, empty/loading/error states, and opens saved conversations. Memory storage resets on API restart. |
| Language selection | Working | Source and target language dialogs update the active pair; the swap control is functional. |
| Capability status | Working honestly | Registry status follows the selected direction. No AI capability is falsely marked available. |
| Translation settings | Partial | Original-text visibility and save confirmation affect the current browser session. Context-repair preference is recorded locally but has no AI service behind it. |
| Translate & Save | Unconfigured | The action calls `POST /v1/translate`; without an approved provider it returns `503 translation_not_configured` and does not fabricate or save a result. |
| Account settings link | Working | Settings links open the existing secure account screen. The authenticated export API exists; a dedicated browser download control remains a UI improvement. |
| Responsive desktop/mobile browser layout | Working foundation | Existing responsive CSS plus improved language, history, and conversation controls are covered by the production build. Real-device and cross-browser visual review remains. |
| Accessibility foundation | Partial | Labels, focus-visible states, semantic buttons, dialog Escape handling, and status messages exist. Full screen-reader, keyboard, contrast, and RTL audit remains. |

## Honest unavailable or planned controls

These controls intentionally do not pretend to work:

- Push-to-talk and conversation mode: reserved for the future speech milestone.
- Calls, groups, camera/documents, learning, and vocabulary navigation: show an unavailable/future-state screen.
- Translate & Save: provider-unconfigured state only; no fake output.
- Password recovery delivery: no email/SMS provider is connected; the local API does not reveal reset tokens.
- Data export and consent history: implemented as authenticated API controls with ownership tests; browser download presentation and operational retention/backup controls remain incomplete.
- Offline models, speech, OCR, calls, and raw-audio processing: not connected or simulated.

## Persistence and production readiness

- Local default: `API_STORAGE=memory`; useful for safe UI and API testing, but data disappears when the API restarts.
- Prepared persistence: `MongoStore`/Mongoose is selected with `API_STORAGE=mongo` and a private `MONGODB_URI`.
- MongoDB Atlas persistence and owner-isolation verification were completed at the prior approved checkpoint. This current runner could not repeat the integration suite because `MONGODB_TEST_URI` is not configured and the private Atlas SRV lookup failed in the restricted execution environment.
- Before public deployment, confirm Atlas backup/restore operations, monitoring/incident ownership, and a shared rate-limit store for multi-instance hosting.

## Remaining publication blockers

1. Choose and approve production API hosting and MongoDB deployment.
2. Configure HTTPS, `WEB_ORIGIN`, `COOKIE_SECURE=true`, private secrets, backups, and monitoring.
3. Decide whether and when to approve a translation provider; this audit did not activate one.
4. Run cross-browser and screen-reader checks, plus a native Android release build.
5. Complete privacy policy, retention, consent, support, and incident ownership before public release.
