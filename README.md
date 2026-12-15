# Universal AI Communication Platform

The current workspace preserves the M1 responsive web experience and native React Native + Expo mobile foundation for Android and iOS. The approved local M3 slice adds authentication, owner-scoped conversation persistence, and a replaceable MongoDB/Mongoose adapter. It does not connect to AI providers, calls, translation services, OCR, or offline models.

## Workspace commands

```text
pnpm install
pnpm dev
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

## Local API and authentication

The API defaults to an in-memory store so local development and tests require no database or paid service:

```text
Copy-Item apps/api/.env.example apps/api/.env
pnpm --filter @uac/api start
```

The API health endpoint is `http://127.0.0.1:4000/health`. The web app uses `http://localhost:4000` by default; set `NEXT_PUBLIC_API_BASE_URL` in a local `apps/web/.env.local` only when the API runs elsewhere. The mobile app uses `EXPO_PUBLIC_API_BASE_URL`; a physical device needs a reachable LAN address instead of `localhost`.

MongoDB is optional and is not provisioned by this repository. To use a private local or approved Atlas URI, set `API_STORAGE=mongo` and `MONGODB_URI` in `apps/api/.env`. Never commit `.env` files or credentials. MongoDB Atlas remains an intended future primary database, not a requirement for this milestone.

Real translation is provider-configurable and disabled by default. To connect an approved LibreTranslate-compatible server, set `TRANSLATION_PROVIDER_URL` and optionally `TRANSLATION_PROVIDER_API_KEY` in the private API environment. The API returns `503 translation_not_configured` when these values are absent; it never returns a fake translation.

For the mobile app specifically:

```text
pnpm --filter @uac/mobile dev
pnpm --filter @uac/mobile exec expo config --type public
pnpm --filter @uac/mobile exec expo export --platform web
```

See `docs/milestones/DEVELOPMENT_STATUS.md` for the milestone boundary and verified environment details.
