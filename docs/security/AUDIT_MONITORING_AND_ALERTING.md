# Audit Monitoring and Alerting Design

**Status:** M14.2 design only. No external monitoring, webhook, email provider, or paid service was activated.

## Events currently emitted

The API writes fixed-schema events for:

- registration success/failure
- login success/failure
- logout
- session revocation
- authorization failures, including authenticated ownership-scoped `404` responses
- account deletion
- data export
- consent changes

Each event contains only event type, outcome, optional user ID, optional client type, and timestamp. Passwords, session tokens, reset tokens, message content, raw audio, provider credentials, request bodies, and arbitrary metadata are excluded.

## Monitoring model

The production system should expose metrics derived from the audit collection without exposing event payloads:

| Signal | Suggested alert | Response |
| --- | --- | --- |
| Audit write failures | Any sustained failure or threshold breach | Page the API owner; investigate storage/index health without logging request secrets. |
| Authorization failures | Sudden increase per user/IP/client | Review session abuse, rate limits, and account compromise indicators. |
| Login failures | Threshold by account and source | Rate-limit, investigate credential stuffing, and preserve generic client responses. |
| Account deletions | Unexpected spike | Verify user requests and incident context; do not reverse deletion casually. |
| Data exports | Repeated exports or unusual volume | Add user notification, download throttling, and support review. |
| Consent changes | High-volume or repeated withdrawal/grant cycles | Review client behavior and policy-version rollout. |
| Retention cleanup | Batch failure or unexpected count | Stop the scheduler, inspect the dry-run report, and require operator approval to resume. |

## Required production controls

1. Use a durable, access-controlled log/metrics sink with encryption and a documented retention period.
2. Separate application operators from audit readers; least privilege is required.
3. Keep the audit schema fixed and reject free-form payloads.
4. Add correlation IDs only after defining a redaction-safe format; never store raw URLs, bodies, tokens, or message text.
5. Alert on audit persistence failures through an approved operational channel. The current API intentionally does not log these failures to avoid leaking data, so an explicit health/metric path is still needed.
6. Test alert delivery and incident response without using production user content.
7. Document legal holds, export access, deletion events, retention expiry, and backup expiry separately.

## Current limitation

The local API stores audit events in MongoDB or memory and tests their fixed shape. It does not yet provide an external metrics endpoint, alert delivery, tamper evidence, immutable retention, administrative audit UI, or operational dashboards. Those require infrastructure and ownership decisions before production activation.
