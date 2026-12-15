# M3 Production Data Controls Plan

**Status:** Planning only; no production infrastructure or paid service was created.

This document records the controls required before the local authentication and persistence slice is treated as production-ready.

## Transactions and deletion consistency

- Use a MongoDB session/transaction for account deletion so user, sessions, password-reset records, conversations, and messages commit or roll back together.
- Add retry handling for transient transaction errors and an idempotent deletion job for interrupted cleanup.
- Verify deletion against every future personal-data collection, object-store reference, search index, cache, and offline synchronization queue.
- Keep a deletion audit event containing actor, scope, request time, outcome, and correlation identifier, but never retain deleted message content or credentials in the event.

## Audit logging

- Record security events: registration, login success/failure, logout, session revocation, password reset request/confirmation, account deletion, export request, consent changes, and authorization failures.
- Store event type, subject user ID where appropriate, timestamp, request correlation ID, client type, and outcome.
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

The current implementation provides owner-scoped repository operations, local memory tests, a Mongoose adapter, session revocation, and account deletion tests. Transactions, audit storage, exports, consent records, backup configuration, and disaster recovery are not implemented yet.
