# ATLAS repository

ATLAS is a modular, agent-first business operating platform initially targeting startups.

This repository currently contains the D.1 application foundation:

- `apps/api` — TypeScript/Express application-role service.
- `apps/web` — React/Vite/TypeScript web client.
- `docs` — approved product, architecture and implementation-planning authorities.
- `validation` — earlier disposable validation artifacts; excluded from the application repository by `.gitignore`.

No business capability is implemented in D.1. Authentication, tenancy, CRM, tasks, dashboards, agents and workflows are later phases.

## Prerequisites

- Node.js 22.12 or newer. Verified with Node 26.4.0.
- npm 11 or newer. Verified with npm 11.17.0.

## Install

```bash
npm install
```

## Local development

Run the API and web application in separate terminals:

```bash
npm run dev:api
```

```bash
npm run dev:web
```

- API: `http://127.0.0.1:3000`
- Web: `http://127.0.0.1:5173`

The web development server proxies `/v1` and `/health` to the API.

## Production-style local build and run

```bash
npm run build
npm run start:api
npm run start:web
```

- Built API entry: `apps/api/dist/server.js`
- Built web preview: `http://127.0.0.1:4173`

The production-style web build assumes same-origin API routing; deploying a separate origin is not configured in D.1.

## Verification

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

Or:

```bash
npm run check
```

## Configuration

Copy `apps/api/.env.example` to a local, untracked `.env` if needed. The API validates environment configuration at startup. Never commit secrets.

## Repository rules

- No business schemas, migrations or infrastructure are present.
- No OIDC or AI provider is selected.
- No production telemetry vendor or deployment target is selected.
- The central trust gateway, tenant isolation and durable workflow semantics remain architecture requirements for later phases.

See `docs/product/ATLAS_IMPLEMENTATION_PLAN.md` for the approved programme and `docs/product/D0_D1_IMPLEMENTATION_REPORT.md` for this phase's evidence.
