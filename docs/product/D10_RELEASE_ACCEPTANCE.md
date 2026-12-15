# ATLAS Release Acceptance Pack

**Status:** Prepared for product-lead review. **This is not a release approval.** Several release-only decisions are still open and require an explicit decision or documented exception.

**Repository:** `Code-with-L/Atlas.Co`, `main`
**Evidence prepared at commit:** `ea976795417463e35ed971ebf8b60880eb67eb339c7a1979db0d9218358db540`
**Runbooks:** `docs/07-operations/RUNBOOK_RELEASE.md`, `RUNBOOK_INCIDENT_RECOVERY.md`, `RUNBOOK_BACKUP_RESTORE.md`

## 1. Release scope: the twelve first-release capabilities

| # | Capability | Implementation | Evidence |
| --- | --- | --- | --- |
| 1 | Organisation registration | D.2 `apps/api/src/services/tenant-services.ts` | Hosted integration suite |
| 2 | Authentication | D.2 `apps/api/src/identity`, `services/auth-service.ts` | Hosted integration suite |
| 3 | Workspace | D.2 tenant services | Hosted integration suite |
| 4 | Teams and permissions | D.2 policy/gateway/membership | Hosted integration suite |
| 5 | Customer and company records | D.4 `apps/api/src/crm` | Hosted integration suite |
| 6 | Leads and opportunities | D.4 CRM | Hosted integration suite |
| 7 | Pipelines | D.4 CRM | Hosted integration suite |
| 8 | Activities and tasks | D.5 `apps/api/src/work` | Hosted integration suite |
| 9 | Dashboard | D.5 dashboard | Hosted integration suite |
| 10 | Functional AI agent | D.7 `apps/api/src/agent` | Hosted integration suite; live model gated by AD-26 |
| 11 | Basic workflow | D.8 `apps/api/src/workflow` | Hosted integration suite |
| 12 | Audit history | D.2 audit + all modules | Hosted integration suite |

## 2. Architecture and security evidence

- Single TrustGateway authorization with explicit deny, tenant-scoped context and forced RLS across 29 tenant tables.
- Append-only audit separated from operational history and telemetry; UPDATE/DELETE revoked from evidence tables.
- Non-owner, non-superuser `atlas_app` role without `BYPASSRLS`.
- D.6 is the sole approval/execution foundation; D.7 and D.8 consume it.
- pg-boss is transport only; no workflow or agent business state is stored in queue state.
- Static credential scan, recursive log redaction, security headers and cookie attributes are automated.

Evidence: `docs/product/D6_IMPLEMENTATION_REPORT.md`, `D7_IMPLEMENTATION_REPORT.md`, `D8_IMPLEMENTATION_REPORT.md`, `D9_HARDENING_REPORT.md`.

## 3. Verification evidence

| Check | Command / workflow | Result |
| --- | --- | --- |
| Typecheck, lint, format | `npm run check` | Pass |
| API unit tests | `npm run test --workspace @atlas/api` | 71 passed |
| Web unit tests | `npm run test --workspace @atlas/web` | 46 passed |
| Builds | `npm run build` | Pass |
| Hosted PostgreSQL integration | `.github/workflows/d2-postgres-verification.yml` | 19 passed, 0 failed, 0 skipped |
| Deployment rehearsal | CI job: migrate, idempotent re-migrate, build, production-mode start, readiness, restart, structured logs | Passed 15 Dec 2026 |
| Restore-verification rehearsal | CI job: database copy, ledger and forced-RLS parity, `NOBYPASSRLS`, API readiness against the restored copy | Passed 15 Dec 2026; logical backup/RPO/RTO still open |
| Unit coverage (API only) | Node `--experimental-test-coverage` | 54.78% lines, 80.25% branches, 27.85% functions — database paths excluded; threshold open |

The exact hosted workflow URL for the release candidate commit must be filled in when the candidate is frozen. Every candidate commit must have its own green hosted run.

## 4. Open release blockers and required disposition

| Blocker | Current state | Required decision / exception |
| --- | --- | --- |
| Live AI provider (AD-26) | Mock adapter only; no vendor selected or credentialed | Product-lead decision or acceptance of mock-only release |
| AD-15 numeric values | Retry, expiry, budgets, quotas, retention, RPO/RTO, coverage threshold unset | Product-lead decision record per metric |
| PgBouncer / pooling policy | Open; code is compatible with transaction-local context | Operations decision before production pooling |
| Backup schedule, RPO, RTO | No target approved; runbook prepared | Product-lead + operations decision |
| OTel exporter/backend | Not selected; no telemetry export wired | D.10 decision |
| NFR-01 coverage threshold | Measured coverage exists; threshold open | Product-lead decision |
| Secrets adapter | Managed-store product not selected | Deployment decision |
| Concrete OIDC provider | Boundary implemented; provider unresolved | Product/operations decision |
| Deployment product | No cloud/container platform selected | Operations decision |

No blocker is silently waived. Each needs an explicit decision or an explicit product-lead exception recorded here.

## 5. Rollback and recovery criteria

Documented in `RUNBOOK_RELEASE.md` §7 and `RUNBOOK_INCIDENT_RECOVERY.md`. Summary: halt the release for persistent readiness failure, suspected tenant/authorization bypass, inconsistent migration ledger, unrecovered stuck runs, worker instability, or unexplained latency/error degradation. Rollback is controlled redeploy plus a compensating forward migration where data changed; restore is the last resort and requires approved recovery targets.

## 6. Known limitations

- Live AI provider integration and live vendor acceptance are not delivered (AD-26).
- Workflow trigger/schedule materialisation is tenant-scoped; there is no cross-tenant poller under forced RLS.
- Partial workflow replay (AR-048) is P2 and not implemented.
- External webhook triggers, MCP, marketplace, environment promotion and configuration export/import are excluded.
- Production load, HA, backup/restore and pooler behaviour are not yet demonstrated in a production-like environment.
- Numeric product values remain open; implemented defaults are configurable engineering defaults.

## 7. Sign-off

| Role | Decision | Name / date |
| --- | --- | --- |
| Product lead | Release approval / exception per blocker | **Pending** |
| Engineering | Technical readiness | Pending |
| Security | Isolation and authorization evidence | Pending |
| Operations | Deployment, backup and incident readiness | Pending |

**No capability is declared released by this document.**
