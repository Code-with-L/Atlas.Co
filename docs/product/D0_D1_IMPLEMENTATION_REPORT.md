# ATLAS — D.0/D.1 Implementation Report

**Date:** 03 Dec 2026  
**Phases authorised:** D.0 Pre-implementation Closure and D.1 Repository/Application Foundation  
**Status:** Complete; D.2+ not started.

## 1. D.0 outcome and decisions made

D.0 was limited to decisions required for a database-independent application scaffold.

| Decision | Outcome | Rationale |
| -------- | ------- | --------- |
| Repository layout | Single local npm workspace repository with `apps/api` and `apps/web`. | One versioned modular monolith; clear frontend/backend separation without microservices. |
| Package manager | npm 11.17.0 with root `package-lock.json`. | Available verified toolchain; reproducible installs. |
| Runtime | Node.js 22.12+ declared; verified with Node 26.4.0. | Matches approved TypeScript/Node direction. |
| Backend | TypeScript + Express 5. + REST `/v1`. | Approved Phase 3.5 stack. |
| Frontend | React 19. + Vite 8. + TypeScript. | Approved Phase 3.5 stack. |
| API contract | Hand-authored OpenAPI 3.1 foundation served at `/v1/openapi.json`. | No generator or framework selected prematurely. |
| Validation | Zod 4. for environment validation. | Small, explicit boundary validation; no domain schema work. |
| Logging | Pino 10. structured JSON logs with redaction. | Structured logging foundation without vendor lock. |
| Formatting/linting | Prettier 3. + ESLint 10. + typescript-eslint 8. | Reproducible code-quality gates. |
| Tests | Node built-in test runner with `tsx`; Vitest 5. + Testing Library for frontend. | Minimal test tools for current code; no speculative E2E framework. |
| CI | npm scripts only; no CI workflow file created. | Scope authorised initial checks, not CI workflow provisioning. |
| PostgreSQL | Direction confirmed; no driver or migration runner installed. | No database work in D.1; runner is required only before first application migration. |
| OpenTelemetry | Direction confirmed; no SDK, exporter or vendor installed. | No telemetry vendor/production backend selected. |
| OIDC provider | Deferred. | Blocks D.2 identity integration, not D.1 scaffold. |
| AI provider | Deferred. | Blocks live D.7 adapter acceptance, not D.1 scaffold. |
| AD-15 numeric targets | Deferred. | No product numbers invented. |
| Redis/search/SSR/microservices | Excluded. | Not approved first-release directions. |

No production infrastructure, remote repository, cloud provider, secret store, migration runner or provider configuration was selected.

## 2. D.1 implementation summary

### Backend (`apps/api`)

- TypeScript Express application with ESM modules.
- `/v1` foundation endpoint returning product/API identity.
- `/v1/openapi.json` OpenAPI 3.1 document.
- `/health/live` process-liveness endpoint without dependency checks.
- `/health/ready` dependency-readiness endpoint with required and optional checks.
- Zod environment validation at startup.
- Pino structured logs with request correlation IDs and redaction.
- Centralized JSON error handling and not-found handling.
- Express JSON parse errors mapped to `bad_request`.
- Graceful SIGTERM/SIGINT shutdown.
- Nine architecture module names recorded as a boundary contract; no module stubs were created.
- No authentication, tenant, business, agent or workflow logic.

### Frontend (`apps/web`)

- React + Vite + TypeScript application with development and production builds.
- BrowserRouter route structure with approved future route constants.
- Minimal foundation entry screen without business data or fake controls.
- ATLAS visual direction applied with warm ivory workspace, white surfaces, ink text, fine borders and restrained success green.
- Geist Sans primary font declaration with system sans-serif fallback.
- Responsive shell and accessible semantic structure with skip link, header/aside/main and focus-visible styling.
- Live API status interaction with `/v1` through the Vite development proxy.
- No fabricated dashboard metrics, CRM records, tasks, agents or workflows.

## 3. Actual repository structure

```text
.
├── apps/
│   ├── api/
│   │   ├── .env.example
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── tsconfig.build.json
│   │   └── src/
│   │       ├── app.ts
│   │       ├── app.test.ts
│   │       ├── config.ts
│   │       ├── config.test.ts
│   │       ├── health.ts
│   │       ├── logger.ts
│   │       ├── module-boundaries.ts
│   │       ├── openapi.ts
│   │       ├── routes.ts
│   │       ├── server.ts
│   │       └── http/
│   │           ├── correlation.ts
│   │           └── errors.ts
│   └── web/
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       └── src/
│           ├── App.tsx
│           ├── App.test.tsx
│           ├── main.tsx
│           ├── routes.ts
│           ├── styles/
│           │   ├── global.css
│           │   └── tokens.css
│           └── test/
│               └── setup.ts
├── docs/
├── validation/                 # ignored by the application repository
├── .gitignore
├── .prettierignore
├── .prettierrc.json
├── README.md
├── eslint.config.js
├── package.json
└── package-lock.json
```

`apps/api/dist` and `apps/web/dist` are generated build outputs and are ignored.

## 4. Exact packages and versions selected

| Package | Version | Reason |
| ------- | ------- | ------ |
| express | 5.3.0 | Approved HTTP framework direction. |
| zod | 4.6.7 | Environment validation only; no domain schemas. |
| pino | 10.4.0 | Structured logging foundation. |
| react | 19.3.1 | Approved SPA framework. |
| react-dom | 19.3.1 | React rendering. |
| react-router-dom | 7.18.7 | Declarative route structure for approved journey paths. |
| typescript | 7.0.2 | Shared type system across frontend and backend. |
| tsx | 4.23.15 | TypeScript development/test execution for backend. |
| vite | 8.4.1 | Approved frontend build tooling. |
| @vitejs/plugin-react | 6.3.1 | React integration for Vite. |
| vitest | 5.1.2 | Frontend unit/interaction tests. |
| jsdom | 31.0.1 | DOM environment for frontend tests. |
| @testing-library/react | 16.3.3 | Frontend component interaction tests. |
| eslint | 10.0.1 | Linting. |
| @eslint/js | 10.0.1 | Base JavaScript lint rules. |
| typescript-eslint | 8.74.0 | TypeScript lint rules. |
| globals | 17.15.0 | Browser/Node globals for flat ESLint config. |
| prettier | 3.10.1 | Formatting. |
| @types/express | 5.0.6 | Express types. |
| @types/node | 26.6.11 | Node types. |
| @types/react | 19.3.3 | React types. |
| @types/react-dom | 19.3.0 | React DOM types. |

No OIDC, AI, database driver, migration runner, telemetry exporter, cloud, Redis or search package was installed.

## 5. Files created and changed

Created:

- `README.md`
- `package.json`, `package-lock.json`
- `.gitignore`, `.prettierignore`, `.prettierrc.json`, `eslint.config.js`
- `apps/api/package.json`, TypeScript configs, `.env.example`
- `apps/api/src/**` application foundation and tests
- `apps/web/package.json`, `index.html`, TypeScript/Vite configs
- `apps/web/src/**` application foundation, styles and tests
- This report

Changed:

- `docs/product/ATLAS_IMPLEMENTATION_PLAN.md` — appended a progress-tracking section only.
- An initial formatting run matched documentation files before `.prettierignore` was tightened. Markdown formatting was normalized, but product scope, requirement IDs, priorities, decisions and roadmap content were not edited. Key counts and authority identifiers were rechecked; see §9.

## 6. Commands executed and actual results

| Command | Result |
| ------- | ------ |
| `node --version` | `v26.4.0` |
| `npm --version` | `11.17.0` |
| `npm install --no-audit --no-fund` | First run timed out without completing; retry with `--loglevel=error` added 275 packages successfully. |
| `npm run format` | Completed; subsequently tightened `.prettierignore` to exclude `docs/`. |
| `npm run typecheck` | PASS — no TypeScript errors in API or web. |
| `npm run lint` | Initial failure: unused `_next` in error handler. Fixed with `void next`; re-run PASS. |
| `npm run format:check` | PASS — all matched files use Prettier style. |
| `npm test` | PASS — API 8/8 tests; web 3/3 tests. |
| `npm run build` | PASS — API TypeScript build and web Vite production build. Web output: `dist/index.html`, CSS 3.50 kB, JS 259.56 kB. |
| `npm run start:api` | Started at `http://127.0.0.1:3000`; structured startup log emitted. |
| `npm run start:web` | Vite preview served built app at `http://127.0.0.1:4173`. |
| `npm run dev:web` | Vite dev server served app at `http://127.0.0.1:5173`. |
| API/frontend interaction fetch | `/v1`, `/health/live`, `/health/ready`, web root and proxied `/v1` all returned HTTP 200. |
| Invalid `PORT=invalid npm run start:api` | Exited 1 with `Invalid environment configuration: PORT: Invalid input: expected number, received NaN`. |

## 7. Local run instructions

Install:

```bash
npm install
```

Development in two terminals:

```bash
npm run dev:api
npm run dev:web
```

Open `http://127.0.0.1:5173`. The web dev server proxies `/v1` and `/health` to the API at port 3000.

Production-style local build:

```bash
npm run build
npm run start:api
npm run start:web
```

Open `http://127.0.0.1:4173`.

## 8. Test, lint, type-check and build results

- Type check: PASS.
- Lint: PASS after fixing the unused Express error-handler argument.
- Format check: PASS.
- Tests: PASS, 11 total (8 backend, 3 frontend).
- Backend build: PASS.
- Frontend build: PASS.
- Health separation: liveness reports process state only; readiness reports required/optional dependency state and explicitly states it is not production-approval evidence.
- Environment validation: PASS.
- Centralized error handling: PASS via tests for unknown routes and malformed JSON.
- No business tables or migrations exist.

## 9. Failures, limitations and unresolved decisions

- Initial `npm install` timed out; retry completed successfully.
- Initial lint failed on an unused error-handler argument; fixed and re-run.
- An unused `@opentelemetry/api` dependency was removed; no telemetry vendor or SDK is selected.
- Initial Prettier run normalized Markdown formatting across documentation before `.prettierignore` was tightened. Product authority semantics were rechecked: 12 capabilities, PD-09/PD-10, 98 active ARs, AR-087 superseded, NFRs and priority counts remain present. No authority decision was intentionally edited.
- No CI workflow file was created; npm check scripts are available.
- OIDC provider, AI provider, AD-15 values, migration runner, production PgBouncer policy, telemetry backend and deployment target remain open by design.
- No production readiness claim is made.

## 10. Git status and commit details

Git was not initialized at task start, and no remote existed. A local repository was initialized after inspecting directory contents and configuration. No remote was added and no push was performed.

Local branch: `main`  
Root commit: `Author D.0/D.1 ATLAS application foundation` on branch `main`; use `git log -1` for the current commit hash. The hash is intentionally omitted from this committed report to avoid a self-reference that changes on amend.  
Commit contents: 103 files, 21,654 insertions.  
Remote: none configured. Push: not performed.

`git status --short` after commit: no tracked modifications; ignored `node_modules`, `dist`, `.env` and `validation/` artifacts remain in the working tree.

## 11. D.1 exit-gate assessment

| D.1 exit criterion | Result |
| ------------------ | ------ |
| One artefact/build structure with application and future worker role support | PASS — npm workspaces and build scripts established; worker role not implemented. |
| No application code bypasses agreed boundaries | PASS — only API/web foundations exist; no alternate auth or trust path. |
| Migration ledger convention defined without runner selection | PASS — runner deferred; no schema/migration created. |
| Errors centralized | PASS. |
| No unresolved provider or numeric value selected | PASS. |
| Foundation reviewable with no business features | PASS. |
| Frontend/backend builds | PASS. |
| Tests, lint, typecheck and format checks | PASS. |
| Local interaction verified | PASS. |
| No secrets committed | PASS — only `.env.example` placeholders; `.env*` ignored except example. |

**D.1 exit gate: PASS.**

## 12. No D.2+ work

No authentication, OIDC integration, organisation registration, tenant data, CRM records, pipelines, tasks, dashboards, agent runtime, AI provider, durable approvals, workflow execution, business database schema or production infrastructure was implemented.

D.2 has not started. Await explicit authorisation.
