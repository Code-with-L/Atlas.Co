# AD-12 Decision Dossier — Frontend Framework

**Status:** APPROVED Phase 3.5 — React + Vite + TypeScript SPA with shared design system; no SSR/desktop now. Support-library products remain open.
**Date:** 01 Dec 2026; closure 02 Dec 2026

## 1. Problem statement

Build the web-first client (PD-06) with a shared design system, modular navigation, data-heavy tables/dashboards, configurable views and responsive behaviour (AR-028, AR-032–037, NFR-08), compatible with a future desktop shell (AR-088) without building it now.

## 2. Requirements

AR-028 shared shell · AR-032 dashboard · AR-033 multiple views · AR-034 composable dashboards (P2) · AR-035 saved views · AR-036 notifications · AR-037 responsive web · AR-088 future shells · NFR-08 design tokens.

## 3. Alternatives

1. **React-family SPA** with a Vite-class build (static assets, component ecosystem).
2. **Vue/Svelte SPA** — credible alternatives with smaller ecosystems.
3. **SSR framework (Next.js-class)** — richer rendering, node server in deployment.
4. **Server-rendered templates** — insufficient interactivity for dashboards/Kanban.

## 4. Primary sources and verified facts

Vite docs (`vite.dev/guide/`): [F] dev server with HMR over native ES modules; production build via Rolldown producing static assets; framework-agnostic templates (React, Vue, Svelte, etc.); plugin API; multi-page support; Node 20.19+/22.12+.
Tauri docs (`tauri.app`): [F] frontend-independent; any web stack; Rust application logic; Linux/macOS/Windows/Android/iOS from one codebase; uses OS native web renderer; small bundles.
OpenTelemetry docs: [F] vendor-agnostic tracing can instrument frontend and backend.
Phase 0 tokens: [F] ivory `#F6F7F0`, white `#FFFFFF`, ink `#1F1F1F`, text `#202020`, secondary `#777777`, borders `#E5E5E5`, divider `#EEEEEE`.

## 5. Technical inferences

[I] A static SPA fits a single containerised artefact (AD-07) more simply than SSR. [I] React's component/design-system ecosystem reduces the cost of a consistent multi-module shell; this is ecosystem evidence, not proof of suitability — final choice requires product-lead approval. [I] Framework-agnostic build (Vite-class) plus a framework-neutral design-token layer preserves later desktop wrapping (Tauri-class) without client-specific business logic. [I] Server-rendered templates would make Kanban/timeline views and live dashboards harder.

## 6. Trade-offs

| Criterion                | React SPA       | Vue/Svelte SPA  | SSR framework       |
| ------------------------ | --------------- | --------------- | ------------------- |
| Ecosystem/design systems | Strong          | Moderate        | Strong              |
| Deployment simplicity    | Static          | Static          | Needs server        |
| Desktop-later wrap       | Good            | Good            | Possible            |
| Data-heavy UX            | Good            | Good            | Good                |
| Lock-in                  | Framework-level | Framework-level | Framework + hosting |

## 7. Operational implications

State management and API client must be shared across modules; responsive tests at 1440px/390px (AR-037); accessibility to be specified (no numeric target invented). Design system tokens must be enforced in CI snapshots (NFR-08).

## 8. Recommendation

**Web SPA with a shared design system and typed API client; React family as the leading candidate.** Final framework and rendering strategy **require product-lead approval** (AD-12). No desktop client now.

## 9. Migration and lock-in risks

- Component library tied to framework; keep design tokens framework-neutral.
- SSR migration later is possible but costly; accept for first release.
- Desktop shell should consume the same API, not embed business logic.

## 10. Remaining uncertainties

State-management approach, accessibility target, component library policy, exact rendering strategy. Defer until product-lead approval; do not choose by popularity.
