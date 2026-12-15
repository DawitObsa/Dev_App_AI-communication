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
```

Memory storage is intentionally suitable only for local testing; all data disappears when the API restarts. Translation remains disabled unless a provider is separately approved and configured.

## MongoDB persistence preparation

The API already contains a Mongoose-backed store. To test it with an approved local MongoDB instance, create `apps/api/.env` privately from `.env.example` and set:

```env
API_STORAGE=mongo
MONGODB_URI=mongodb://127.0.0.1:27017/uac_dev
WEB_ORIGIN=http://localhost:3000
COOKIE_SECURE=false
```

Do not commit `apps/api/.env`, credentials, or Atlas connection strings. Verify the local MongoDB server is running before starting the API. MongoDB runtime testing has not been claimed in this workspace because `mongod`, `mongosh`, and Docker are unavailable.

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

- Deploy `apps/api` as a Node.js TypeScript service with HTTPS.
- Set `API_STORAGE=mongo` and a private `MONGODB_URI` only after Atlas/local production approval.
- Set `WEB_ORIGIN` to the deployed web origin and `COOKIE_SECURE=true`.
- Keep `TRANSLATION_PROVIDER_URL` and `TRANSLATION_PROVIDER_API_KEY` server-only.
- Use a shared rate-limit store for multi-instance deployment; the current local limiter is memory-scoped.
- Configure transaction, audit, export, consent, backup, restore, and incident controls from `docs/security/PRODUCTION_DATA_CONTROLS.md`.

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
