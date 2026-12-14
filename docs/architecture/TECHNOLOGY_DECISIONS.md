# Technology Decisions

**Status:** M0 decision record; implementation approval remains milestone-gated.

## ADR-0001 — Modular monorepo

**Decision:** Use pnpm workspaces and Turborepo with separate mobile, web, and API applications plus shared packages.  
**Reason:** Shared contracts and registry logic are essential, while client and server release boundaries remain clear.  
**Trade-off:** Workspace tooling adds setup complexity; the first implementation should keep package boundaries simple and avoid premature microservices.

## ADR-0002 — TypeScript across product code

**Decision:** Use strict TypeScript for mobile, web, API, and shared packages.  
**Reason:** Shared domain contracts, capability metadata, and structured AI results benefit from compile-time checks.  
**Trade-off:** Native integrations and provider SDKs may require carefully typed adapters.

## ADR-0003 — React Native + Expo for mobile

**Decision:** Use React Native, Expo, Expo Router, and native modules behind interfaces where platform capabilities require them.  
**Reason:** Preserves Android/iOS reach while retaining an escape hatch for audio, storage, notifications, and future telephony experiments.  
**Constraint:** Expo managed capabilities do not remove OS or carrier restrictions, especially for ordinary cellular-call audio.

## ADR-0004 — Next.js for web/PWA

**Decision:** Use Next.js and React for the responsive web client and PWA surface.  
**Reason:** Supports web delivery, responsive layouts, server-side boundaries where needed, and IndexedDB-backed offline workflows.  
**Constraint:** Browser audio, background execution, storage, and call behavior differ from mobile and must be capability-tested.

## ADR-0005 — Node.js REST API with WebSockets

**Decision:** Start with a modular Node.js TypeScript API using REST for durable resources and WebSockets for streaming events.  
**Reason:** Matches the proposed stack and supports incremental real-time functionality without forcing service decomposition.  
**Trade-off:** Streaming, backpressure, reconnects, and observability need deliberate design.

## ADR-0006 — MongoDB Atlas + Mongoose, SQLite, and IndexedDB

**Decision:** Use MongoDB Atlas with Mongoose for server persistence, SQLite for mobile local data, and IndexedDB for web offline data.  
**Reason:** Matches the requested technology direction and supports document-shaped conversation/capability data plus local-first flows.  
**Gate:** Atlas, hosting, storage, and credits require explicit approval; no service is provisioned in M0.

## ADR-0007 — Zod and shared API contracts

**Decision:** Define shared TypeScript types and Zod validation schemas in packages.  
**Reason:** The same contracts should protect REST, WebSocket, persistence, and client boundaries.  
**Trade-off:** Contract changes require coordinated versioning and migration discipline.

## ADR-0008 — Provider-independent AI adapters

**Decision:** Implement AI integrations behind provider-neutral interfaces and a capability registry.  
**Reason:** Prevents lock-in, supports cloud/local fallback, and allows honest feature reporting.  
**Constraint:** No provider, subscription, paid API, or model download is selected or installed without approval.

## ADR-0009 — GitHub and CI are future delivery infrastructure

**Decision:** Keep the repository Git-compatible and plan GitHub-based review/CI, but do not create remote resources or workflows in M0.  
**Reason:** The current workspace is not a Git repository and no remote was provided.  
**Next step:** Initialize/version the repository only with explicit project approval.

## ADR-0010 — Ordinary cellular calls are a feasibility track

**Decision:** Treat ordinary cellular-call translation as a researched, device/OS/carrier-specific capability, not a baseline promise.  
**Reason:** Application audio capture/injection and background/telecom behavior are platform- and policy-constrained.  
**Acceptance evidence:** A future milestone must include documented experiments, supported-device matrix, consent/legal review, store-policy review, and a supported fallback.
