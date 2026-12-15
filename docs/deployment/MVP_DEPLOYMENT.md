# Weekend MVP Deployment Plan

**Status:** Prepared; public deployment is blocked until deployment credentials and production persistence are supplied.

## Web deployment

The Next.js app is deployable to Vercel from the existing GitHub repository and `main` branch. No Vercel CLI or connected Vercel account is available in the current workspace, so no public deployment was claimed.

Required Vercel configuration:

- Root directory: `apps/web`
- Framework: Next.js
- Build command: `pnpm --filter @uac/web build`
- Environment variable: `NEXT_PUBLIC_API_BASE_URL=https://<approved-api-host>`
- Production API must allow the exact web origin through `WEB_ORIGIN` and secure cookies through `COOKIE_SECURE=true`.

The API cannot use its default in-memory store for public deployment. A private MongoDB URI, secure secret environment, HTTPS API host, logging/monitoring, backups, and recovery procedure are required first.

## API deployment requirements

- Deploy `apps/api` as a Node.js TypeScript service with HTTPS.
- Set `API_STORAGE=mongo` and a private `MONGODB_URI` only after Atlas/local production approval.
- Set `WEB_ORIGIN` to the deployed web origin and `COOKIE_SECURE=true`.
- Keep `TRANSLATION_PROVIDER_URL` and `TRANSLATION_PROVIDER_API_KEY` server-only.
- Use a shared rate-limit store for multi-instance deployment; the current local limiter is memory-scoped.
- Configure transaction, audit, export, consent, backup, restore, and incident controls from `docs/security/PRODUCTION_DATA_CONTROLS.md`.

## Android release preparation

- Install Android SDK, platform tools, Java, and Gradle-compatible tooling.
- Generate/validate the Expo Android native project or approved EAS workflow.
- Configure package identity, signing key, privacy policy, data-safety declarations, permissions, and release channels.
- Test SecureStore, API HTTPS, auth cookies/tokens, and offline/error states on supported Android devices.
- Complete Play Console developer verification and signing/upload configuration.

No Android release build or Play Console publication was claimed because the required local toolchain and account access are unavailable.

## Required approvals before publication

- Production database/hosting and data-residency approval.
- Translation provider endpoint, credentials, pricing, terms, and data-processing approval.
- Vercel account/deployment access.
- Android signing and Play Console access.
- Privacy policy, retention, consent, and support/incident ownership.
