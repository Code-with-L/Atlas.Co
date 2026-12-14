# ATLAS — D.10 Release Preparation

**Status:** Preparation artifacts delivered. **Release is not approved.** Product-lead approval and several release-only decisions remain pending.
**Date:** 14 Dec 2026
**Authority:** `docs/product/ATLAS_IMPLEMENTATION_PLAN.md` D.10; `D10_RELEASE_ACCEPTANCE.md`.

## 1. Deliverables

| D.10 deliverable | Outcome | Artifact |
| --- | --- | --- |
| Environment configuration separation | Implemented and tested | `apps/api/src/config.ts`, `.env.example`, `apps/api/src/config.test.ts` (production requirements, HTTPS and static-JWKS rejection) |
| Secret handling | Boundary documented; managed-store adapter remains open | `RUNBOOK_RELEASE.md` §2; `apps/api/src/security/secret-scan.test.ts`; recursive log redaction |
| Migration execution runbook | Delivered | `docs/07-operations/RUNBOOK_RELEASE.md` §4 |
| Application/worker release coordination | Delivered | `RUNBOOK_RELEASE.md` §5; root `npm run worker`; `apps/api/src/workflow/worker-main.ts` |
| Health/readiness checks | Verified (existing implementation) | `/health/live`, `/health/ready`; `apps/api/src/health.ts`, `app.test.ts` |
| Telemetry backend wiring | **Blocked** | OTel exporter/backend is an open decision; no vendor invented |
| Backup schedule and restore runbook | Procedure delivered; **targets blocked** | `docs/07-operations/RUNBOOK_BACKUP_RESTORE.md` |
| Incident/recovery runbook | Delivered | `docs/07-operations/RUNBOOK_INCIDENT_RECOVERY.md` |
| Release acceptance pack | Delivered, unsigned | `docs/product/D10_RELEASE_ACCEPTANCE.md` |

## 2. Verification

- `npm run check`: **PASS** — typecheck, lint, format, API unit tests **71 passed**, web unit tests **46 passed**, both production builds.
- Hosted PostgreSQL workflow on the delivered commit: **success**, 19 integration tests passed, migration container cleaned up.
- Workflow: https://github.com/Code-with-L/Atlas.Co/actions/runs/49286703024
- Commit: `8fa8b1d2794d9f0972e6e86591741ea79ef01c7e28137f6431c93a1fd043c32f`

## 3. What remains before a release decision

Recorded in `D10_RELEASE_ACCEPTANCE.md` §4 with owners: live AI provider (AD-26), AD-15 numeric values, PgBouncer policy, backup schedule/RPO/RTO, OTel backend, coverage threshold, secrets adapter, concrete OIDC provider, deployment product. None was silently waived and no value was invented.

## 4. Explicit limitations

- No deployment product or production environment exists in this repository, so no deployment rehearsal, rollback drill or restore drill was executed.
- The acceptance pack is not a release approval; the sign-off table is pending.
- Health readiness is dependency status only and is not production-approval evidence.

## 5. Confirmation

No D.9 or D.10 item was marked complete without evidence. D.8 and earlier behaviour is unchanged, and no new product capability was added.
