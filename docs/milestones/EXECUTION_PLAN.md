# Dependency-Aware Execution Plan

## Current baseline

M1 UI foundations and M3 local authentication/persistence are implemented and verified. M3 client history, message persistence, account lifecycle, and recovery UI are also complete. The current repository is at commit `6d94f21`.

## Delivery sequence

### Phase 1 — M2 registry and capability truth

Implement the shared language/capability registry, registry API, and registry-driven web/mobile display. No provider or model is activated. This phase is the current implementation scope.

### Phase 2 — M3 production data controls

Verify MongoDB persistence when a local server is available. Add transactions, audit events, exports, consent, retention, backup/recovery procedures, and operational tests. Do not provision Atlas without approval.

### Phase 3 — M4 provider-neutral AI ports and text translation

Define adapters and orchestration contracts first. Select a provider only after showing price, terms, data processing, free-tier limits, and a non-paid/local alternative. Implement text translation with confidence, repair, terminology, timeouts, and cost controls.

### Phase 4 — M5 flagship voice experience

Add Arabic ↔ Afaan Oromoo speech recognition, translation, synthesis, captions, push-to-talk, conversational turns, corrections, and confidence. Accept only verified capability states.

### Phase 5 — M6 groups and in-app calls

Add WebSocket signaling, in-app voice/video, participant language preferences, speaker identity, captions, consent, summaries, and failure fallback.

### Phase 6 — M7/M8 offline and on-device models

Implement signed pack metadata and synchronization before integrating licensed models. Test device constraints, quality, battery, privacy, deletion, and cloud/local fallback.

### Phase 7 — M9–M12 camera, documents, learning, memory, community

Deliver OCR/documents, learning/writing, vocabulary, dialect quality workflows, human review, provenance, and governance as separate testable slices.

### Phase 8 — M13/M14 advanced communication and production readiness

Investigate ordinary cellular calls only through platform/carrier experiments. Complete APIs, subtitles, observability, security review, accessibility audits, load testing, backup drills, monetization approval, and release runbooks.

## Approval gates

- No paid provider, subscription, API credit, Atlas cluster, hosting, model download, or calling service without explicit cost/terms approval.
- No irreversible migration or deletion outside an authenticated user request and tested deletion workflow.
- No capability is marked available without implementation evidence and tests.
- No ordinary cellular-call compatibility promise without device/OS/carrier/legal/store evidence.
- Checkpoint commits and status documentation are required at every phase boundary.
