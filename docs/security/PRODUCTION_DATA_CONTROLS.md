# M14.1 Production Data Controls Plan

**Status:** M14.2 local controls implemented and documented; production operational controls remain incomplete. No new infrastructure, backup subscription, or paid service was created.

This document records the controls required before the local authentication and persistence slice is treated as production-ready.

## Transactions and deletion consistency

- Implemented for the Mongoose store: account deletion uses a MongoDB session/transaction so user, sessions, password-reset records, conversations, messages, and prior user audit records commit or roll back together.
- Implemented for the memory store as a rollback-tested development equivalent.
- Add retry handling for transient transaction errors and an idempotent deletion job for interrupted cleanup.
- Verify deletion against every future personal-data collection, object-store reference, search index, cache, and offline synchronization queue.
- Keep a deletion audit event containing actor, scope, request time, outcome, and correlation identifier, but never retain deleted message content or credentials in the event.

## Audit logging

- Implemented event types: registration, login success/failure, logout, session revocation, account deletion, authorization failures, data export, and consent changes.
- Audit records use a fixed schema containing event type, subject user ID where appropriate, timestamp, client type, and outcome. They do not accept arbitrary metadata or request bodies.
- Password-reset request/confirmation, export request, and consent changes are not yet emitted as audit events because those controls remain unimplemented.
- Redact passwords, session tokens, reset tokens, raw audio, message content, and provider secrets.
- Define retention, access controls, tamper detection, and alerting before production deployment.

## Data export

- Implemented `GET /v1/auth/export` with authenticated user ownership derived only from the session. It returns versioned JSON containing account metadata, the user's conversations/messages, and consent history.
- The export excludes password hashes, sessions, token hashes, reset records, audit events, provider credentials, and raw audio. The current synchronous export has no asynchronous job or encrypted object-store delivery; size limits and operational download controls remain required before production.
- Protect exports with short-lived access, encryption, download limits, and deletion after the retention window.
- Exclude password hashes, session token hashes, internal security events, and provider credentials.

## Consent and retention

- Implemented append-only consent records for conversation persistence, transcription, recording, provider processing, offline synchronization, and dataset contribution. Each record stores user ownership, purpose, policy version, granted state, and timestamp.
- Store policy/version, purpose, scope, timestamp, user, and withdrawal state.
- Make raw audio ephemeral by default. If recording is introduced, require a separate consent and retention policy.
- Added explicit retention configuration: `DATA_RETENTION_DAYS`, `DATA_RETENTION_CLEANUP_ENABLED`, and `DATA_RETENTION_BATCH_SIZE`. Cleanup is disabled by default, rejects an enabled zero-day policy, is bounded per batch, and deletes only expired conversations and their messages; it never deletes users, sessions, consents, or audit events. A scheduler/operations process must call the cleanup helper.

## Backups and recovery

- No Atlas backup feature was enabled by this milestone. The repository contains only a private connection string and no Atlas project/tier metadata, so the actual cluster tier cannot be verified from source. Tier-specific guidance and a separate-test-database restore runbook are in `docs/security/ATLAS_BACKUP_AND_RESTORE_RUNBOOK.md`.
- Define recovery point/recovery time objectives, backup retention, restore testing, key rotation, and access separation.
- Verify that account deletion and legal/retention policies are reflected in backups or documented as delayed backup expiry.
- Maintain an incident runbook for credential compromise, session invalidation, accidental deletion, provider breach, and database unavailability.

## Current milestone boundary

The current implementation provides owner-scoped repository operations, local memory tests, a Mongoose adapter, transactional account deletion, fixed-schema audit storage, an authenticated owner-scoped export, append-only consent records, and an explicitly enabled bounded retention helper. Backup configuration, restore execution, disaster recovery, audit retention/access policy, tamper detection, alerting infrastructure, and transient-transaction retry handling remain unimplemented.

## M14.1 verification boundary

- The Atlas integration suite verified transaction rollback and successful personal-data deletion in the earlier connected run. A subsequent verification run was blocked because the current test runner IP was no longer allowed by Atlas; no allowlist or credential change was made.
- The account-deletion success audit is intentionally minimal and retains only the deleted user ID, event type, outcome, client, and timestamp. It contains no message content, password, session token, reset token, or provider credential.
- Audit-write failures are currently fail-safe for the request path: the operation continues and the failure is not written to application logs. Production alerting and durable audit-delivery guarantees are required before release.

## M14.2 operational boundaries

- Export and consent endpoints are implemented in the API and covered by memory-store authorization tests. The mobile/web account screens do not yet provide a dedicated export-download UI.
- Retention cleanup is deliberately not run during tests or server startup. Production scheduling, dry-run review, deletion metrics, legal holds, and propagation to future object stores/offline queues require an approved operations process.
- Atlas backup capability depends on the actual tier and Atlas project settings. M0/Flex/M10+ behavior must be confirmed in the Atlas console before selecting a policy; no paid backup option may be enabled without separate approval.
- Monitoring and alerting are design-only. No external monitoring service, webhook, email provider, or paid alerting integration was activated.
