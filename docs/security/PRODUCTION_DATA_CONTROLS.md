# M14.1 Production Data Controls Plan

**Status:** M14.1 local implementation complete; production operational controls remain incomplete. No new infrastructure or paid service was created.

This document records the controls required before the local authentication and persistence slice is treated as production-ready.

## Transactions and deletion consistency

- Implemented for the Mongoose store: account deletion uses a MongoDB session/transaction so user, sessions, password-reset records, conversations, messages, and prior user audit records commit or roll back together.
- Implemented for the memory store as a rollback-tested development equivalent.
- Add retry handling for transient transaction errors and an idempotent deletion job for interrupted cleanup.
- Verify deletion against every future personal-data collection, object-store reference, search index, cache, and offline synchronization queue.
- Keep a deletion audit event containing actor, scope, request time, outcome, and correlation identifier, but never retain deleted message content or credentials in the event.

## Audit logging

- Implemented event types: registration, login success/failure, logout, session revocation, account deletion, and authorization failures.
- Audit records use a fixed schema containing event type, subject user ID where appropriate, timestamp, client type, and outcome. They do not accept arbitrary metadata or request bodies.
- Password-reset request/confirmation, export request, and consent changes are not yet emitted as audit events because those controls remain unimplemented.
- Redact passwords, session tokens, reset tokens, raw audio, message content, and provider secrets.
- Define retention, access controls, tamper detection, and alerting before production deployment.

## Data export

- Add an authenticated export request with ownership checks and a user-visible status.
- Generate a bounded export containing account metadata, conversations, messages, corrections, terminology preferences, and consent records in a documented format.
- Protect exports with short-lived access, encryption, download limits, and deletion after the retention window.
- Exclude password hashes, session token hashes, internal security events, and provider credentials.

## Consent and retention

- Add explicit consent records for conversation persistence, transcription, recording, provider processing, offline synchronization, and any future dataset contribution.
- Store policy/version, purpose, scope, timestamp, user, and withdrawal state.
- Make raw audio ephemeral by default. If recording is introduced, require a separate consent and retention policy.
- Define user-configurable history retention and deletion propagation before enabling long-term storage.

## Backups and recovery

- Enable encrypted MongoDB backups only after the approved deployment and data-residency review.
- Define recovery point/recovery time objectives, backup retention, restore testing, key rotation, and access separation.
- Verify that account deletion and legal/retention policies are reflected in backups or documented as delayed backup expiry.
- Maintain an incident runbook for credential compromise, session invalidation, accidental deletion, provider breach, and database unavailability.

## Current milestone boundary

The current implementation provides owner-scoped repository operations, local memory tests, a Mongoose adapter, transactional account deletion, fixed-schema audit storage, and rollback/audit integration tests. Data export, consent records, configurable retention, backup configuration, restore drills, disaster recovery, audit retention/access policy, tamper detection, alerting, and transient-transaction retry handling remain unimplemented.

## M14.1 verification boundary

- The Atlas integration suite verified transaction rollback and successful personal-data deletion in the earlier connected run. A subsequent verification run was blocked because the current test runner IP was no longer allowed by Atlas; no allowlist or credential change was made.
- The account-deletion success audit is intentionally minimal and retains only the deleted user ID, event type, outcome, client, and timestamp. It contains no message content, password, session token, reset token, or provider credential.
- Audit-write failures are currently fail-safe for the request path: the operation continues and the failure is not written to application logs. Production alerting and durable audit-delivery guarantees are required before release.
