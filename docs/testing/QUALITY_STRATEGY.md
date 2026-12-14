# Quality Strategy

**Status:** M0 test strategy; no product tests are claimed as executed because no application code exists yet.

## Quality principles

- Test real behavior and failure states, not only happy paths.
- Evaluate each language direction independently.
- Separate recognition quality, translation quality, synthesis quality, latency, and usability.
- Never treat a mock, fixture, or hardcoded translation as provider validation.
- Record model/provider versions, device/OS, network condition, and test dataset provenance.
- Test privacy, accessibility, offline, and recovery behavior as release criteria.

## Planned test layers

### Static and unit tests

- TypeScript strict compilation.
- ESLint and Prettier checks.
- Vitest unit tests for registry resolution, validation, routing, confidence policy, terminology memory, retention, and sync conflict rules.
- Contract tests for REST and WebSocket schemas.

### Integration tests

- API authentication/authorization and persistence.
- Provider adapters using isolated test doubles plus approved provider contract tests.
- Streaming partial/final events, reconnects, timeouts, backpressure, and provider failures.
- Document and OCR processing limits.
- Export and deletion propagation.

### End-to-end tests

- Playwright for web flows and supported browser capabilities.
- React Native device/simulator tests for Android and iOS once toolchains are available.
- Conversation, correction, consent, history, language switching, group, offline, sync, and accessibility flows.

### AI and language evaluation

- Curated, consented, licensed evaluation sets by language, dialect, direction, domain, and speech condition.
- Human review for meaning preservation, names, idioms, cultural context, ambiguity, and harmful mistranslation.
- Word/character error rates for speech recognition where appropriate.
- Translation quality metrics plus human adequacy/fluency ratings.
- Synthesis intelligibility, pronunciation, speaker turn, and latency evaluation.
- Regression thresholds and model/provider change review.

### Security and privacy tests

- Threat-model-derived abuse cases.
- Authorization bypass and tenant-isolation tests.
- Secret scanning and dependency auditing.
- Upload validation and resource exhaustion tests.
- Consent, retention, export, deletion, and log-redaction verification.

### Accessibility and performance

- Screen-reader, keyboard, focus, contrast, target size, captions, speech speed, and RTL checks.
- Low-end device, low-memory, poor-network, reconnect, battery/thermal, and long-session tests.
- Measure time to first caption, translation turnaround, synthesis start, call join, reconnection, and offline fallback.

## Release gates

No milestone is complete until its acceptance criteria, actual command results, known limitations, security considerations, and remaining failures are documented in `DEVELOPMENT_STATUS.md`.
