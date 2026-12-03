# Phase 3 — Frontend Evaluation (AD-12)

**Status:** Phase 3.5 **APPROVED**: React SPA with Vite-class build and TypeScript; shared design system. Web-first is locked; desktop later. Support-library products remain open.

## Problem and criteria

AR-028/032–037 and NFR-08 require a consistent shell, data-heavy tables/dashboards, configurable views, forms, workflow builder UI, accessibility, responsive behaviour and future desktop reuse via APIs.

## Candidates

### React family + Vite-class build — RECOMMENDED

- [F] React docs: component model, JSX, hooks, state lifting, props — mature documented primitives for large UIs (`react.dev/learn`).
- [F] Vite: dev server with HMR, Rolldown production build producing static assets, framework-agnostic templates, plugin API (`vite.dev/guide/`).
- [F] Tauri is frontend-independent and can wrap web stacks for future desktop (`tauri.app`).
- [I] Largest component/design-system ecosystem reduces cost of a consistent multi-module shell; static build fits one versioned release with two execution roles.
- [I] Risks: client-side state complexity; framework-level lock-in; SSR migration later if ever needed.
- **Conditions:** design-system governance and state-management decision (below).

### Vue — CONDITIONAL alternative

- [I] Credible SPA ecosystem; similar fit; smaller component market. No verified ATLAS-specific advantage over React here.

### Svelte — CONDITIONAL alternative

- [I] Credible, lighter runtime; smaller ecosystem and design-system tooling. No verified ATLAS-specific advantage here.

### SSR framework (Next.js-class) — NOT RECOMMENDED

- [I] Adds a Node server role and operational complexity not required by 12 capabilities; no concrete SSR requirement recorded.

### Server-rendered templates — NOT RECOMMENDED

- [I] Poor fit for dashboards, Kanban and timeline views.

## Supporting choices (UNRESOLVED where evidence insufficient)

- **State management:** server-cache-oriented data fetching plus minimal UI state is the architectural preference [I]; specific library UNRESOLVED (no primary docs checked in this phase).
- **Forms/validation:** schema-driven validation preferred; specific library UNRESOLVED.
- **Data fetching:** typed API client generated from OpenAPI contract — RECOMMENDED pattern; tool UNRESOLVED.
- **Design system:** framework-neutral tokens from Phase 0; component library policy open.
- **Accessibility:** requirement exists (AR-037/NFR-08); no numeric target invented.

## Verification approach

Responsive snapshots at desktop/mobile widths; token snapshot tests; accessibility audit; dashboard live-value tests; API contract tests; future desktop reuse review (no implementation now).

## Conclusion

React-family SPA + Vite-class build — **RECOMMENDED**; framework selection requires product-lead approval. No project scaffold or package install.
