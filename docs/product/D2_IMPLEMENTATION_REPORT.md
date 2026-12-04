# ATLAS — D.2 Implementation Report

**Date:** 04 Dec 2026  
**Phase authorised:** D.2 — Identity, Organisation and Tenant Foundation  
**Status:** Implementation complete; database integration evidence not yet produced. D.3/D.4 not started.

## 1. OIDC provider evaluation and recorded decision

**Decision: Keycloak, self-hosted/open-source distribution, as an external OIDC identity provider behind an ATLAS-owned integration boundary.** Recorded in `docs/architecture/decisions/AD-11A_OIDC_PROVIDER_DECISION.md` **before** any provider-related package was installed or code was written.

Verified primary evidence (fetched 03 Dec 2026; `[F]` in the decision dossier):

| Provider | Verified facts | Material consequence |
| -------- | -------------- | -------------------- |
| Keycloak | OIDC/OAuth 2.0/SAML 2.0, SSO/SLO, identity brokering, LDAP/AD federation, admin/account consoles with 2FA and session management; Docker/Podman/Kubernetes local guides; Apache License 2.0; CNCF incubation project (`keycloak.org`, `keycloak.org/guides`, GitHub `LICENSE.txt`) | Permissive licence, no per-user licence fee inferred, strongest customer-controlled deployment parity; ATLAS must operate the service. |
| Auth0 | Free tier 25,000 MAU but 5 Organizations; B2B Essentials from $150/month at 500 MAU, B2B Professional from $800/month, Enterprise "Contact us"; Private Deployment only as Enterprise add-on (`auth0.com/pricing`) | Usage-based cost and Enterprise-only private deployment weaken PD-05 parity. |
| Zitadel | Free 100 DAU; Pro $100/month with 25,000 DAU; Enterprise "Custom" with commercial licence (`zitadel.com/pricing`); repository licence AGPL-3.0 (GitHub `LICENSE`) | AGPL network copyleft plus commercial enterprise licence is a material restriction for a proprietary SaaS product. |
| Authentik | Core MIT, `authentik/enterprise/` separately licensed (GitHub `LICENSE`) | Credible permissive alternative; weaker alignment with the approved architecture record. |
| Microsoft Entra External ID / Azure AD B2C | CIAM with social/enterprise/local identities, OIDC/OAuth2/SAML, SSO, MSAL (`learn.microsoft.com`) | Managed-only; primary pricing page was not obtained, so no commercial numbers are claimed. |

Keycloak was selected because it resolves the open AD-11 product gate without redesigning the approved boundary, has the strongest deployment parity, carries Apache 2.0 rather than copyleft/commercial terms, and keeps ATLAS-owned authorization clean. No Keycloak realm, service or commercial account was provisioned by D.2. No commercial terms were invented; inferences are marked `[I]` in the decision dossier.

## 2. Implemented identity architecture

- **OIDC boundary** (`identity/oidc.ts`): discovery document resolution, authorization-code flow with PKCE (S256), token exchange, and JWT validation using `jose` — signature, issuer, audience, expiry and token-use checks. Claim mapping is provider-independent (`sub`, `iss`, `email`, `name`/`preferred_username`).
- **ATLAS principal** (`identity/principal.ts`): ATLAS user ID, session ID, issuer and subject; raw client identity is never trusted.
- **ATLAS sessions** (`identity/repository.ts`, `identity/cookies.ts`): DB-backed opaque session IDs in HttpOnly, SameSite=Lax cookies; `Secure` in production. Sessions store the credential version, are revocable individually or en masse, expire server-side, and are revalidated on every request.
- **Authentication ≠ authorization** (`http/auth.ts`, `authorization/gateway.ts`): middleware resolves a session into a principal; all consequential operations go through the gateway. No password store, custom IAM, fake production login or second identity system exists.
- **Test-only identity fixture** (`testing/mock-oidc.ts`): an isolated in-process OIDC issuer with locally generated RSA keys, imported only by tests. `OIDC_JWKS_JSON` is rejected by configuration validation when `NODE_ENV=production`.
- **Denial behaviour**: 401 for unauthenticated/invalid credentials, 403 with an opaque `reference` for authorization denials; no policy internals or foreign-tenant field values are returned.

## 3. Organisation and workspace functionality

- Organisation: create (with initial owner and default workspace), retrieve, update permitted name, list organisations available to the authenticated user.
- Workspace: create within an organisation, retrieve, list accessible workspaces, update permitted name.
- Membership: organisation and workspace membership records; owner/admin/member grants; admin and member can be changed/revoked by authorised principals; revocation revokes workspace membership and blocks subsequent requests; last active owner cannot be demoted or removed (locked invariant check).
- Explicit deny: `permission_deny` rows scoped by organisation, optional workspace and optional user; owner-only `policy.manage` action.
- Minimal permission model only; no invitations, SCIM, enterprise SSO administration or large role catalogue.

## 4. Authorization and tenant-isolation design

- `TrustGateway.resolveScope` treats organisation/workspace headers **only as a selection**: membership is verified server-side, so changing an ID in a request cannot grant access.
- `TrustGateway.authorize` performs org → workspace → layered policy evaluation with **explicit deny overriding grants**, checks every consequential operation, and returns a scoped decision (principal, tenant, workspace, action, resource, correlation ID, expiry).
- Denials are written to append-only audit evidence with detailed reasoning; the HTTP response carries only an opaque reference.
- Gateway depends only on identity, tenancy, policy and audit — no business modules — so no circular dependency or alternate authorization path exists.
- Tenant context uses `set_config('app.tenant_id', ..., true)` inside `BEGIN`/`COMMIT`: transaction-local, never session-level `SET`, safe for transaction pooling. Application role is non-owner, non-superuser, no `BYPASSRLS`; RLS is defence in depth.
- Named system principal ID is used for narrow system/audit work; no implicit superuser.

## 5. Database schema and migration decisions

Migration: `apps/api/migrations/20261203000000_initial_identity_tenant.mjs`.

Tables: `atlas_user`, `atlas_session`, `organization`, `organization_membership`, `workspace`, `workspace_membership`, `permission_deny`, `audit_event`.

- Explicit tenant ownership (`organization_id`) on every tenant-owned table.
- Composite `(organization_id, workspace_id)` foreign keys prevent cross-tenant workspace references by construction.
- Composite uniqueness `(organization_id, slug)` for workspaces.
- RLS enabled and `FORCE`d on membership, workspace, deny and audit tables; policies use transaction-local `app.tenant_id` / `app.actor_id`, with no-context defaulting to zero rows.
- `audit_event` grants are INSERT/SELECT only; no UPDATE/DELETE path exists.
- Role setup: `atlas_app` created if absent, granted DML except audit UPDATE/DELETE; it never owns tables.
- **The migration SQL has not been executed successfully in this environment** (see §9); it is authored but unverified against a live server here.

## 6. Migration runner and package versions

| Package | Version | Role |
| ------- | ------- | ---- |
| node-pg-migrate | 9.0.0 | Development-only migration runner; selected and recorded in AD-11A before the first migration. |
| pg | 8.23.1 | PostgreSQL driver. |
| jose | 6.2.19 | OIDC/JWT/JWKS validation with WebCrypto. |
| @types/pg | 8.23.1 | Type definitions. |

D.1 package versions were preserved. No Redis, second identity system, search service, AI provider or cloud SDK was added.

## 7. API endpoints and frontend journeys

**API (`/v1`)**

- `GET /auth/login`, `GET /auth/callback`, `GET /auth/me`, `GET /auth/session`, `POST /auth/logout`.
- `GET|POST /organizations`, `GET|PATCH /organizations/:id`.
- `GET|POST /organizations/:id/workspaces`, `GET|PATCH /workspaces/:id`.
- `GET /organizations/:id/memberships`, `GET /workspaces/:id/memberships`.
- `PATCH /organizations/:id/memberships/:userId`, `POST /organizations/:id/denies`.
- `GET /organizations/:id/audit`.
- Context selection headers: `X-Atlas-Organization`, `X-Atlas-Workspace`. D.1 `/v1`, health and OpenAPI endpoints remain unchanged.

**Frontend**

- S-01 sign-in entry with provider redirect and expired-session message; `/auth/callback` completion.
- S-02 organisation registration with validation, loading, duplicate/error and success states.
- S-03 workspace list, selection, empty state and creation form.
- S-21 access-denied page showing only an opaque reference.
- S-22 sign-out; S-23 active organisation/workspace context display.
- Restrained ATLAS visual system retained: ivory workspace, white surfaces, ink text, fine borders, restrained green accents, Geist Sans, responsive shell, skip link, semantic labels, focus states. No fabricated organisation or membership data.

## 8. Files created and changed

Created (principal files):

- `docs/architecture/decisions/AD-11A_OIDC_PROVIDER_DECISION.md`
- `apps/api/migrations/20261203000000_initial_identity_tenant.mjs`
- `apps/api/scripts/migrate.ts`
- `apps/api/src/db/database.ts`
- `apps/api/src/identity/{oidc,principal,repository,cookies}.ts`
- `apps/api/src/authorization/{policy,gateway,audit}.ts`
- `apps/api/src/tenancy/repository.ts`
- `apps/api/src/services/{index,auth-service,tenant-services}.ts`
- `apps/api/src/routes/{auth,tenancy}.ts`
- `apps/api/src/http/{auth,scope,schemas}.ts`
- `apps/api/src/testing/{harness,mock-oidc}.ts`, `apps/api/src/integration.test.ts`, `apps/api/src/authorization/policy.test.ts`
- `apps/web/src/{api,auth-context,pages}.tsx`, `apps/web/src/d2-flows.test.tsx`

Changed: `apps/api/src/{app,config,health,routes,server,app.test}.ts`, `apps/api/src/http/errors.ts`, `apps/web/src/{App.tsx,routes.ts,styles/global.css}`, both `package.json` files, `package-lock.json`, `README.md`, `apps/api/.env.example`, `docs/product/ATLAS_IMPLEMENTATION_PLAN.md`.

## 9. Security tests and negative test results

Authored in `apps/api/src/integration.test.ts` (15 required scenarios mapped):

1. Unauthenticated protected request → 401. 2. Non-member organisation access → 403. 3. Cross-workspace access → 403. 4. Changed tenant/organisation IDs → 403. 5. Revoked membership → subsequent 403. 6. Explicit deny overrides allow. 7. Cross-tenant FK rejected (23503). 8. Tenant-scoped uniqueness (23505). 9. Missing/mismatched transaction context → zero/wrong-tenant rows. 10. Single-connection pool reuse does not leak context. 11. Last-owner removal/demotion → 409. 12. Concurrent membership changes leave exactly one active owner. 13. Expired/incorrect-issuer/wrong-audience/malformed tokens rejected. 14. Denials contain no policy internals. 15. Mutations produce audit evidence, and runtime role cannot UPDATE/DELETE audit rows.

**Execution status — important limitation:**

- `apps/api/src/authorization/policy.test.ts` **ran and passed** (6 tests), covering explicit deny override, user/workspace-scoped denies, role grants, and no permission widening via workspace role.
- `npm run test:db` **did not execute any database assertion**. Its `before` hook failed with `Disposable PostgreSQL did not become ready` after repeated connection attempts; all 10 integration tests then failed at setup. The cause is environmental: the Windows ARM64 host required x64 PostgreSQL under emulation, whose startup did not become ready within the harness window. No application assertion was evaluated and no test was weakened or skipped.
- At the user's request to stop opening terminal windows and avoid stressing the laptop, all PostgreSQL processes and temporary clusters were stopped and removed; no further database launch was attempted. `Get-CimInstance Win32_Process -Filter "name='postgres.exe'"` returned 0 processes after cleanup.
- Consequently, **the database isolation and full HTTP integration claims are unverified in this environment**. The suite is committed and runnable with `DATABASE_TEST_URL` or `PG_BIN_DIR` on a machine with a normally starting PostgreSQL server.

## 10. D.1 regression results

`npm run check` — **PASS** after D.2 changes:

- Typecheck: PASS (API and web).
- Lint: PASS.
- Format check: PASS.
- Tests: 14 API assertions (8 original D.1 + 6 new policy) and 9 web tests (3 original D.1 + 6 new D.2 journey tests) — all pass.
- API build and web production build: PASS. Web output CSS 6.52 kB, JS 275.73 kB.
- D.1 `/v1` response shape, health separation, error handling and environment validation tests all still pass.

## 11. Commands executed and actual outcomes

| Command | Outcome |
| ------- | ------- |
| `npm view node-pg-migrate version` / `pg` / `jose` / `@types/pg` | 9.0.0 / 8.23.1 / 6.2.19 / 8.23.1 |
| Web fetch of Keycloak, Auth0, Zitadel, Authentik, Microsoft primary docs and licence files | Successful; evidence recorded in AD-11A with URLs |
| `npm install --workspace @atlas/api ...` | Added `pg`, `jose`, `@types/pg`, `node-pg-migrate`; pinned exact versions |
| `npm run typecheck` | PASS |
| `npm run lint` | Initially failed on 3 lint errors; fixed; re-run PASS |
| `npm run format` / `format:check` | PASS |
| `npm test` | PASS — 14 API + 9 web tests |
| `npm run build` | PASS — API + web builds |
| `npm run check` | PASS |
| `npm run test:db` with `PG_BIN_DIR` | FAILED at setup: disposable PostgreSQL did not become ready; 0 database assertions executed |
| PostgreSQL cleanup command | 0 remaining `postgres.exe` processes; temporary clusters removed |
| `git commit` (implementation) | `5f51cd9c3ec99a956965d91a5b1c043788eb8a62`, parent `8d56164d4f3a1a47d9af1811db0125e4eeb28cbd` |

## 12. Known limitations and unresolved decisions

- D.2 database and full HTTP integration tests are authored but not executed here; the exit gate cannot be claimed as proven.
- The first migration was not applied to a live PostgreSQL server in this session; SQL correctness is unconfirmed by execution.
- No live Keycloak instance, realm or client was provisioned. Local setup is documented in `README.md`.
- Real PgBouncer transaction pooling was not available; the leak test uses a single-connection `pg.Pool` and the code uses only transaction-local `set_config`. Production pooler policy remains open, as in the approved plan.
- Audit events are append-only by database grants and API surface, not by cryptographic tamper-evidence; retention/access policy remains a later phase.
- In-memory process state is used only for OIDC state/PKCE cookies (HttpOnly, short-lived, compared on callback); no session-level tenant state exists.
- The D.1 Git/authority reconciliation outcome remains **FAIL** and is unchanged by D.2; no history was reset, rebased or amended.
- AI provider, AD-15 numeric targets, telemetry backend, deployment target and full self-hosting remain deferred by authority.
- No production security certification or production readiness is claimed.

## 13. Git branch, commit, parent and working-tree status

- Branch: `main`.
- Implementation commit: `5f51cd9c3ec99a956965d91a5b1c043788eb8a62` — `Implement D.2 identity, organisation and tenant foundation`.
- Parent: `8d56164d4f3a1a47d9af1811db0125e4eeb28cbd` (D.0/D.1 root commit).
- Remote: none configured; no push performed.
- This report is added in a subsequent commit; after that commit the working tree is clean. No D.1 commit was amended.

## 14. D.2 exit-gate assessment

| Exit criterion | Result |
| -------------- | ------ |
| Concrete OIDC provider decision recorded from primary evidence | PASS |
| Provider-independent identity boundary, ATLAS principal and session | PASS (code + non-DB tests) |
| Organisation/workspace/membership foundations | PASS (code + non-DB tests) |
| Central trust gateway, explicit deny, opaque denials | PASS (policy unit tests executed; HTTP path authored) |
| Transaction-local tenant context, non-privileged role, RLS defence in depth | PASS in design; DB proof not executed |
| Versioned migration and runner selected before first migration | PASS (decision recorded; execution unverified) |
| Frontend onboarding/context journeys and states | PASS (9 web tests) |
| Full cross-tenant negative suite | **NOT VERIFIED** — setup failure, no assertions executed |
| D.1 regression checks | PASS |

**D.2 exit gate: CONDITIONAL — implementation is complete, but tenant isolation and database integrity are not yet proven by executed tests. Do not start D.3 or D.4 until `npm run test:db` passes on a working PostgreSQL server.**

## 15. D.3/D.4 confirmation

No D.3 shared design-system work, D.4 CRM entities, customer/company records, leads, opportunities, pipelines, tasks, activities, dashboard metrics, agent runtime, workflow execution, AI provider integration, production deployment, self-hosting, desktop application, Redis or microservices were started. D.2 is the last phase implemented in this task.
