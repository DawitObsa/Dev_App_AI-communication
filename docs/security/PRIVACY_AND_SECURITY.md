# Privacy and Security Baseline

**Status:** M0 baseline; this is a design requirement, not a certification.

## Privacy commitments

- Collect the minimum data needed for the requested feature.
- Obtain explicit consent for recording, transcription, raw-audio retention, document processing, group summaries, model improvement, and community contribution.
- Do not retain raw audio by default.
- Keep private conversations separate from evaluation/training datasets.
- Never train on private conversations without explicit, informed, revocable consent.
- Provide authenticated export and deletion flows, including local-device deletion and server-side deletion propagation where applicable.
- Make cloud/local processing, model/provider identity, retention, and limitations visible to the user.
- Do not silently upload local-only data during synchronization.

## Security controls

- Server-side authentication and authorization for every protected resource.
- Per-user, per-conversation, per-participant, and per-workspace access checks.
- TLS for network traffic and encryption at rest for sensitive stores.
- Secrets only in server-side approved secret management; never bundle provider credentials in clients.
- Zod validation at API, WebSocket, persistence, and provider boundaries.
- Rate limiting, abuse prevention, replay protection, and bounded file/media processing.
- Redacted logs and privacy-preserving telemetry.
- Auditable administrative actions, consent changes, exports, deletions, and provider/model changes.
- Dependency, supply-chain, model-license, and security update review.
- Threat modeling for calls, group membership, uploaded documents, offline packs, sync conflicts, and model/data poisoning.

## High-risk areas

### Audio and call privacy

Call audio and transcripts can be highly sensitive. Call recording, translation, speaker identification, and summaries require participant consent and legal review. Ordinary cellular-call capture/injection must not be implemented or promised until platform and regional constraints are verified.

### Offline data

Offline storage increases device-loss and synchronization risk. Local databases and model packs need integrity checks, access controls, encryption where appropriate, explicit retention, and deletion behavior that remains understandable when the device is offline.

### Documents and images

Uploads may contain identity, financial, medical, or confidential business information. Use size/type limits, malware scanning where approved, short-lived processing, access isolation, and explicit export/deletion semantics.

### Language data and community contributions

Dataset provenance, contributor consent, copyright/license compatibility, dialect representation, sensitive content, reviewer access, and poisoning/mislabeling risks need governance before community data is used for model improvement.

## Required future evidence

- Data-flow diagrams and threat model.
- Retention/deletion matrix.
- Consent UX and audit events.
- Provider data-processing and regional availability review.
- Security test results and remediation log.
- Device and OS permission matrix.
- Offline model provenance/license records.
- Incident response and breach-notification plan.
