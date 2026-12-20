# Weekend MVP Deployment Plan

**Status:** Prepared; public deployment is blocked until deployment credentials and production persistence are supplied.

## Local testing

From the repository root, dependencies are installed with `pnpm install` when `node_modules` is absent. Run the services in separate terminals:

```powershell
pnpm --filter @uac/api dev
pnpm --filter @uac/web dev
```

Open `http://localhost:3000`. The API health endpoint is `http://127.0.0.1:4000/health`.

No `.env` file is required for the safe local default:

```env
API_STORAGE=memory
WEB_ORIGIN=http://localhost:3000
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
```

Memory storage is intentionally suitable only for local testing; all data disappears when the API restarts. Translation remains disabled unless a provider is separately approved and configured.

## MongoDB persistence preparation

The API already contains a Mongoose-backed store. To test it with an approved local MongoDB instance, create `apps/api/.env` privately from `.env.example` and set:

```env
API_STORAGE=mongo
MONGODB_URI=mongodb://127.0.0.1:27017/uac_dev
WEB_ORIGIN=http://localhost:3000
COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
```

Do not commit `apps/api/.env`, credentials, or Atlas connection strings. Verify the local MongoDB server is running before starting the API. Atlas persistence was previously verified with the private test configuration, including message persistence and owner isolation. The M14.1 transaction/audit suite requires the test runner IP to be present in the Atlas access list; the latest retry was blocked by Atlas IP access and did not change credentials or network settings.

## Web deployment

The Next.js app is deployable to Vercel from the existing GitHub repository and `main` branch. No Vercel CLI or connected Vercel account is available in the current workspace, so no public deployment was claimed.

Required Vercel configuration:

- Root directory: `apps/web`
- Framework: Next.js
- Build command: `pnpm --filter @uac/web build`
- Environment variable: `NEXT_PUBLIC_API_BASE_URL=https://<approved-api-host>`
- Local preview command after building: `pnpm --filter @uac/web start`
- Production API must allow the exact web origin through `WEB_ORIGIN` and secure cookies through `COOKIE_SECURE=true`.

The API cannot use its default in-memory store for public deployment. A private MongoDB URI, secure secret environment, HTTPS API host, logging/monitoring, backups, and recovery procedure are required first.

## API deployment requirements

- Deploy `apps/api` as a compiled Node.js service with HTTPS.
- Use the repository root as the Render Root Directory so workspace dependencies can be built.
- Use `corepack enable && pnpm install --frozen-lockfile && pnpm turbo build --filter=@uac/api` as the Render Build Command.
- Use `pnpm --filter @uac/api start` as the Render Start Command. This runs `node dist/server.js`; it does not require `tsx` at runtime.
- Bind the API to `0.0.0.0` on hosted platforms. Render supplies the `PORT` variable; when present, it takes precedence over `API_PORT`. `API_PORT` remains the local-development and fallback variable.
- Set `API_STORAGE=mongo` and a private `MONGODB_URI` only after Atlas/local production approval.
- Set `WEB_ORIGIN` to the deployed web origin and `COOKIE_SECURE=true`.
- Set `COOKIE_SAME_SITE=lax` for the recommended same-site custom subdomain deployment. Do not use `none` for production unless a separate cross-site architecture is explicitly approved; `none` requires `COOKIE_SECURE=true`.
- Keep `TRANSLATION_PROVIDER_URL` and `TRANSLATION_PROVIDER_API_KEY` server-only.
- Use a shared rate-limit store for multi-instance deployment; the current local limiter is memory-scoped.
- Configure transaction, audit, export, consent, backup, restore, and incident controls from `docs/security/PRODUCTION_DATA_CONTROLS.md`.
- Review `docs/security/ATLAS_BACKUP_AND_RESTORE_RUNBOOK.md` and `docs/security/AUDIT_MONITORING_AND_ALERTING.md` before enabling retention cleanup or production operations.

The API and web are separate deployment concerns. Vercel can serve the Next.js web app, but the API must also be deployed to an HTTPS-capable Node.js host or an explicitly approved serverless arrangement. The deployed API origin must be reachable from the web build, allow the exact web origin through CORS, and use secure HTTP-only cookies. A web deployment without a separately reachable API is not a functioning public MVP.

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

## Step-by-step publication preparation

These steps are a guide for the approved deployment window. They were not executed in this workspace.

### 1. Prepare MongoDB Atlas privately

1. Create or select an approved Atlas project and region after data-residency approval.
2. Create a database user with only the permissions required for the application database.
3. Restrict network access to the approved API host. Do not use `0.0.0.0/0` as a permanent rule.
4. Copy the SRV connection string only into the API host's private environment settings.
5. Use a dedicated test database first, then run the opt-in integration test:

```powershell
$env:MONGODB_TEST_URI = "<private-test-connection-string>"
pnpm --filter @uac/api test:mongo
Remove-Item Env:MONGODB_TEST_URI
```

The test creates temporary users with random email suffixes, verifies message persistence and owner isolation, then removes the test data. Without `MONGODB_TEST_URI`, the test is skipped and must not be reported as passed.

### 2. Configure and deploy the API

Deploy the existing API as an HTTPS Node.js service. The service command is:

```powershell
pnpm --filter @uac/api start
```

Set these private production variables:

```env
NODE_ENV=production
API_HOST=0.0.0.0
PORT=<Render-provided-port>
API_PORT=4000
API_STORAGE=mongo
MONGODB_URI=<private-atlas-connection-string>
WEB_ORIGIN=https://<vercel-web-domain>
COOKIE_SECURE=true
COOKIE_SAME_SITE=lax
SESSION_TTL_DAYS=30
AUTH_RATE_LIMIT_MAX=20
DATA_RETENTION_DAYS=0
DATA_RETENTION_CLEANUP_ENABLED=false
DATA_RETENTION_BATCH_SIZE=100
TRANSLATION_PROVIDER_URL=
TRANSLATION_PROVIDER_API_KEY=
```

The API now refuses to start in production unless MongoDB storage, HTTPS `WEB_ORIGIN`, and secure cookies are configured. Keep translation variables blank unless separately approved.

After deployment, verify:

```text
GET https://<api-domain>/health
GET https://<api-domain>/v1/capabilities
```

Expected health output includes `"status":"ok"` and `"storage":"mongo"`.

### 3. Configure and deploy the web app to Vercel

1. Import the GitHub repository `DawitObsa/Dev_App_AI-communication`.
2. Select the `main` branch only after the API has passed its production smoke checks.
3. Set the Vercel root directory to `apps/web`.
4. Use the build command `pnpm --filter @uac/web build`.
5. Set the build-time variable:

```env
NEXT_PUBLIC_API_BASE_URL=https://<api-domain>
```

6. Deploy the web application.
7. Copy the final Vercel origin exactly into the API's `WEB_ORIGIN` value and redeploy/restart the API if it changed.

### 4. Verify browser/API security

From the deployed web origin, verify registration, login, conversation creation, message persistence, history, logout, and account security. Confirm in browser developer tools that:

- `uac_session` is `HttpOnly`, `Secure`, `SameSite=Lax`, and scoped to `/`.
- Mutating cookie-authenticated requests include the CSRF header.
- No password, session token, reset token, MongoDB URI, or provider key appears in client bundles or logs.
- API responses allow only the exact configured web origin and credentials.
- Requests from an unrelated origin are rejected by CORS.
- Restarting the API does not remove MongoDB-backed conversations.
- `GET /v1/auth/export` returns only the authenticated user's versioned export and contains no password/session/credential fields.
- Consent history is available through the authenticated `/v1/auth/consents` endpoints.
- Retention cleanup remains disabled unless `DATA_RETENTION_CLEANUP_ENABLED=true` and a positive `DATA_RETENTION_DAYS` value are explicitly configured.

### 5. Publication gate

Do not publish until the following evidence is recorded:

- Atlas test passes with a private test URI.
- Production API health reports MongoDB storage.
- Web/API cross-origin authentication and CSRF checks pass over HTTPS.
- Backup, restore, deletion, retention, privacy, and incident ownership are approved.
- Android signing and release requirements are either completed or the initial publication scope is explicitly web-only.
