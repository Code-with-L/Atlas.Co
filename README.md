# ATLAS repository

ATLAS is a modular, agent-first business operating platform initially targeting startups.

The repository contains:

- `apps/api` — TypeScript/Express application-role service, including the D.2 identity, organisation, workspace, trust gateway, authorization, tenant-isolation and audit foundations.
- `apps/web` — React/Vite/TypeScript web client, including D.2 sign-in, organisation registration and workspace context journeys.
- `docs` — approved product, architecture and implementation-planning authorities.
- `validation` — earlier disposable validation artifacts; excluded by `.gitignore`.

CRM, tasks, dashboards, agents, workflows, AI providers and production deployment are not implemented.

## Prerequisites

- Node.js 22.12 or newer. Verified with Node 26.4.0.
- npm 11 or newer. Verified with npm 11.17.0.
- PostgreSQL 14+ for database-backed features and migrations.
- An OIDC provider for live sign-in. The selected provider is Keycloak; see `docs/architecture/decisions/AD-11A_OIDC_PROVIDER_DECISION.md`.

## Install

```bash
npm install
```

## Database setup

Migrations use `node-pg-migrate`. Create two PostgreSQL roles before migrating:

- `atlas_owner` — owns and migrates tables.
- `atlas_app` — non-owner, non-superuser, no `BYPASSRLS`; used by the running API.

```bash
DATABASE_MIGRATION_URL=postgresql://atlas_owner@127.0.0.1:5432/atlas npm run migrate
```

Copy `apps/api/.env.example`, then set the runtime connection string:

```text
DATABASE_URL=postgresql://atlas_app@127.0.0.1:5432/atlas
```

Migration rollback: `npm run migrate -- down` (or `npm run migrate:down --workspace @atlas/api`).

## Local Keycloak setup

Run a local Keycloak (example with Docker; Docker must already be running):

```bash
docker run --name atlas-keycloak \
  -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
  quay.io/keycloak/keycloak:26.8.2 start-dev
```

In the admin console, create a realm and an OIDC client with:

- Client ID: `atlas-local`
- Standard flow enabled, direct access grants disabled
- Redirect URI: `http://127.0.0.1:5173/auth/callback`
- Web origins: `http://127.0.0.1:5173`
- A test user with a password set through the Keycloak admin console

Never place real credentials in source control. ATLAS does not store passwords.

Required API environment variables for live sign-in:

```text
DATABASE_URL=postgresql://atlas_app@127.0.0.1:5432/atlas
OIDC_ISSUER=http://127.0.0.1:8080/realms/atlas
OIDC_AUDIENCE=atlas-local
OIDC_JWKS_URL=http://127.0.0.1:8080/realms/atlas/protocol/openid-connect/certs
OIDC_CLIENT_ID=atlas-local
OIDC_REDIRECT_URI=http://127.0.0.1:5173/auth/callback
APP_BASE_URL=http://127.0.0.1:5173
```

Production additionally requires HTTPS for `OIDC_ISSUER`, `OIDC_JWKS_URL` and `APP_BASE_URL`, a database, and forbids the test-only `OIDC_JWKS_JSON` setting.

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

## Verification

```bash
npm run check
```

This runs type checks, lint, formatting, unit/interaction tests and production builds. No database or identity provider is required for `npm run check`.

Database and full HTTP integration tests need a disposable PostgreSQL instance:

```bash
DATABASE_TEST_URL=postgresql://owner@127.0.0.1:5432/postgres npm run test:db
```

Alternatively set `PG_BIN_DIR` to a directory containing `initdb`, `postgres` and `pg_ctl`; the harness creates a private temporary cluster and removes it when the tests finish. Automated OIDC tests use an isolated in-process mock issuer with locally generated keys; no production shortcuts exist.

## Repository rules

- Runtime PostgreSQL credentials are non-privileged; RLS is defence in depth, never the sole control.
- Tenant context is transaction-local; no session-level tenant state crosses pooled connections.
- Authorization is ATLAS-owned; explicit deny overrides grants and denials are opaque externally.
- Audit events are append-only and separated from operational telemetry.
- No plaintext passwords, custom IAM, second identity system, Redis, microservices, CRM entities, agents, workflows or production deployment are present.

See `docs/product/ATLAS_IMPLEMENTATION_PLAN.md`, `docs/product/D0_D1_IMPLEMENTATION_REPORT.md` and `docs/product/D2_IMPLEMENTATION_REPORT.md`.
