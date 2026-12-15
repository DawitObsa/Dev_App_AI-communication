# Weekend MVP Implementation Matrix

**Audit date:** 2026-12-15  
**Audited commit:** `7011596`

Status meanings: **Fully implemented and verified**, **Partially implemented**, **Not implemented**, **Blocked**.

| Capability | Status | Evidence / limitation |
|---|---|---|
| M0 architecture, requirements, roadmap | Fully implemented and verified | Architecture, requirements, checklist, execution plan, security and quality documents exist. |
| M1 web UI | Fully implemented and verified | Next.js dashboard, responsive states, functional language selection/swap, searchable history, settings/account links, honest unavailable states; production build passes. |
| M1 Expo mobile UI | Fully implemented and verified | Expo Router Android/iOS/web-targeted screens; TypeScript/lint/tests/config/export pass. Native device builds not run. |
| Authentication and accounts | Fully implemented and verified | scrypt, opaque sessions, HTTP-only web cookies, CSRF, SecureStore, sign-out, revoke-all, deletion, recovery request/confirmation. |
| Persistent conversation/message API | Fully implemented and verified locally | Owner-scoped API and memory store tests pass. Mongoose adapter exists but MongoDB runtime is not available locally. |
| Capability/language registry | Fully implemented and verified for M2 foundation | Seven languages, 42 directions, scripts/dialects/status/evidence fields, API endpoint and client consumers. No AI capability is marked available. |
| Real multilingual text translation | Partially implemented | Authenticated configurable server-side LibreTranslate-compatible adapter and web/mobile actions are implemented; live verification is blocked until a provider endpoint/credentials are approved and configured. The UI intentionally reports `translation_not_configured` without fabricating output. |
| Afaan Oromoo and Amharic translation quality | Blocked | Requires a verified provider/model evaluation for each direction; no unsupported claim is made. |
| Speech-to-text | Not implemented | Provider adapter and runtime integration remain future work. |
| Text-to-speech | Not implemented | Provider adapter and runtime integration remain future work. |
| Two-way voice translation | Not implemented | Depends on verified STT, translation, TTS, streaming, and interruption handling. |
| Smart conversation repair | Partially implemented as product/security boundary | UI principles and uncertainty requirements exist; real AI repair is not implemented. |
| Group messaging | Not implemented | Current persistence is one-owner conversations only; group membership/authorization is not implemented. |
| In-app voice/video calls | Not implemented | WebSocket signaling and media services are not implemented. |
| Camera/image OCR | Not implemented | No camera upload/OCR pipeline is connected. |
| PDF/DOCX/TXT translation | Not implemented | No document ingestion or layout-preserving export pipeline is connected. |
| Offline text translation | Blocked | No compatible, licensed, tested local model is installed. |
| Offline speech | Blocked | No compatible local speech models or native runtime are installed. |
| Personal assistant, learning, writing, vocabulary | Not implemented | UI requirements are preserved; service logic is not implemented. |
| Accessibility foundations | Partially implemented | Accessible controls, labels, RTL readiness, and states exist; full screen-reader/device audit remains. |
| Privacy/security foundation | Fully implemented and verified locally | Auth, ownership, CSRF, rate limits, session lifecycle, deletion tests, no raw audio by default. |
| Production transactions/audit/export/consent/backups | Not implemented; planned | Planning document exists; production storage and operational controls are not enabled. |
| Android release build | Blocked | Android SDK/ADB/Java/Gradle are unavailable on this computer. |
| Vercel public deployment | Blocked | No Vercel CLI/connected deployment surface or production environment credentials are available. |
| Ordinary cellular-call translation | Blocked by platform/telecom feasibility | Requires separate OS/carrier/device/legal/store-policy experiments; never advertised as available. |
| Monetization | Not implemented; approval-gated | Requires product/legal/payment decisions and explicit cost approval. |

## MVP interpretation

The currently publishable no-cost MVP is an authenticated, persistent multilingual conversation workspace with honest capability reporting. Live AI translation, speech, OCR, offline models, calls, and public deployment require the specific external dependencies and approvals listed above.
