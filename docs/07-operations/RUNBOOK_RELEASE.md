# ATLAS Release Runbook

**Status:** Preparation artifact. The deployment product, pooling mode, telemetry backend and secrets adapter remain open decisions. This runbook defines the procedure; it is not release approval.
**Authority:** D.10 deliverables in `docs/product/ATLAS_IMPLEMENTATION_PLAN.md`; deployment principles in `docs/architecture/PHASE_3_5_TECHNOLOGY_DECISIONS.md` and `docs/architecture/ARCHITECTURE_DECISIONS_REGISTER.md`.

## 1. Environment separation

ATLAS runs from environment variables only. No environment value or secret is committed in source.

| Environment | Purpose | Database | OIDC | Notes |
| --- | --- | --- | --- | --- |
| `development` | Local work | Optional | Optional | Defaults apply; no production validation. |
| `test` | Unit and hosted integration | Disposable PostgreSQL in CI | Mock OIDC | Static test JWKS is allowed only here. |
| `production` | Customer deployment | Required | Required over HTTPS | Static JWKS, HTTP issuers and HTTP app URLs are rejected at startup. |

Template: `.env.example` (placeholders only). Production requires `DATABASE_URL`, `DATABASE_MIGRATION_URL`, `OIDC_ISSUER`, `OIDC_AUDIENCE`, `OIDC_JWKS_URL`, `OIDC_CLIENT_ID`, `OIDC_REDIRECT_URI`, and an HTTPS `APP_BASE_URL`. This is enforced by `loadConfig` and covered by `apps/api/src/config.test.ts`.

**Database roles:** the runtime `DATABASE_URL` uses `atlas_app` (non-owner, non-superuser, `NOBYPASSRLS`); `DATABASE_MIGRATION_URL` is used only by the migration job.

## 2. Secret handling

- Secrets are supplied by the deployment environment or a managed secret store. The concrete adapter is an open deployment decision.
- Never place credentials in the repository, images, logs or workflow files. The static credential scan (`apps/api/src/security/secret-scan.test.ts`) guards source and CI.
- Rotate by updating the managed value and restarting consumers; no source change or rebuild is required when the adapter is a managed store.
- Logs redact credential-shaped keys recursively (`apps/api/src/logger.ts`).

## 3. Pre-release gate

All must be true for the candidate commit:

1. `npm ci` from the lockfile.
2. `npm run check` passes (typecheck, lint, format, unit tests, builds).
3. The hosted PostgreSQL workflow passes on **that exact commit**.
4. Migrations are reviewed and forward-only; no applied migration was edited.
5. A database backup exists before migration (see `RUNBOOK_BACKUP_RESTORE.md`).
6. Release notes list capabilities, known limitations and open decisions.
7. Product lead has signed `D10_RELEASE_ACCEPTANCE.md`.

## 4. Migration procedure

Commands run from the repository root unless stated otherwise.

```bash
# 1. Confirm the target and ledger state (read-only)
psql "$DATABASE_MIGRATION_URL" -c "SELECT name, run_on FROM atlas_migrations ORDER BY id DESC LIMIT 5;"

# 2. Backup before any schema change (procedure in RUNBOOK_BACKUP_RESTORE.md)

# 3. Apply forward-only migrations with the migration role
DATABASE_MIGRATION_URL=... npm run migrate

# 4. Verify the ledger and the expected new migration
psql "$DATABASE_MIGRATION_URL" -c "SELECT name FROM atlas_migrations ORDER BY id DESC LIMIT 5;"
```

- Never run `migrate:down` against a production database.
- Rollback is a controlled redeploy plus a new compensating forward migration. Restore is the last resort and requires approved recovery targets.
- pg-boss owns its internal schema migrations separately (T3-15); they are never added to the ATLAS ledger.

## 5. Application and worker release coordination

The API and the workflow worker share one versioned release. Recommended order:

1. **Freeze** trigger scheduling and note the current release commit.
2. **Migrate** with the migration role and verify.
3. **Deploy the API** (new version) and wait for `/health/ready` to report `ready`.
4. **Drain the worker:** send `SIGTERM`; the worker stops accepting jobs and closes its database pool (`apps/api/src/workflow/worker-main.ts`). Running instances persist their state.
5. **Deploy the worker** (`npm run worker`) and confirm the pg-boss consumer is registered.
6. **Smoke test:** sign in, list workflows, run one read-only workflow, inspect its execution detail.
7. **Unfreeze** triggers.

Do not run two worker versions against the same queue longer than the drain window. A job acknowledged or completed by pg-boss is not workflow completion; check ATLAS instance state.

## 6. Health and readiness

| Endpoint | Use | Expected |
| --- | --- | --- |
| `GET /health/live` | Process liveness | `200`, `status: live` |
| `GET /health/ready` | Dependency readiness | `200` when required checks are `ok`; `503` otherwise |

Readiness is dependency status only (`database`, `configuration`) and is explicitly not production-approval evidence. It does not prove OIDC, worker or telemetry health.

## 7. Rollback criteria

Roll back or halt the release when any of these occur:

- `/health/ready` fails continuously on the new version.
- Cross-tenant data is visible, or an authorization bypass is suspected.
- A migration partially applied or the ledger is inconsistent.
- Workflow instances are stuck in `running` beyond their leases without recovery.
- The worker repeatedly crashes or cannot reconnect after a database restart.
- Error rate or latency degrades without a supportable diagnosis.

Rollback steps: stop trigger intake, drain the worker, redeploy the previous application image, and apply a compensating migration if the new schema changed data. Do not restore unless forward recovery is impossible and approved recovery targets exist.

## 8. Open decisions affecting this runbook

| Decision | Impact |
| --- | --- |
| Deployment product / container platform | Commands for deploy and rollback are placeholders until selected. |
| PgBouncer / pooling mode | Must preserve transaction-local context; do not use a privileged pooler user. |
| Telemetry backend / OTel exporter | No trace/metric export is wired. |
| Secrets adapter | Managed-store rotation procedure depends on the chosen product. |
| Backup schedule, RPO, RTO | Backup and restore commitments are not yet approved. |
| Concrete OIDC provider | Operational MFA, recovery and session policy depend on it. |

No value above is invented. Each remains with its documented owner.
