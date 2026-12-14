# Universal AI Communication Platform

M1 now includes the responsive web experience and a native React Native + Expo mobile foundation for Android and iOS. The current slice provides accessible conversations, language selection, history, settings, offline status, and capability visibility; it does not connect to AI providers, calls, translation services, or offline models yet.

## Workspace commands

```text
pnpm install
pnpm dev
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

For the mobile app specifically:

```text
pnpm --filter @uac/mobile dev
pnpm --filter @uac/mobile exec expo config --type public
pnpm --filter @uac/mobile exec expo export --platform web
```

See `docs/milestones/DEVELOPMENT_STATUS.md` for the milestone boundary and verified environment details.
