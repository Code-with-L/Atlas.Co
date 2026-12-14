# ATLAS Backup and Restore Runbook

**Status:** Procedure prepared. **No backup target, schedule, RPO or RTO has been approved**, so no production backup is configured by this repository and no restore acceptance target is claimed.
**Requirement:** AR-076 integrity, AR-073 durable audit, NFR-04 secrets, D.10 backup/restore deliverable.

## 1. Required product decisions (open)

| Decision | Why it matters | Owner |
| --- | --- | --- |
| Backup product / storage location | Where encrypted backups live | Operations + product lead |
| Backup frequency and retention | Limits recoverable data loss | Product lead (AD-15) |
| RPO | Maximum acceptable data loss | Product lead |
| RTO | Maximum acceptable restore time | Product lead |
| Encryption/key management | Backup confidentiality | Security |

Until these exist, this runbook defines *how* to take and verify a backup, not *how much* data may be lost.

## 2. Recommended backup shape (for approval, not approved)

- Daily full logical or physical backup plus continuous WAL archiving where the deployment supports point-in-time recovery.
- Encrypted at rest with a managed key; never stored in the repository.
- Retention at least long enough to cover the approved RPO and incident investigation; audit retention is a separate decision.
- Backups are tenant-complete; no per-tenant selective restore is promised in the first release.
- Restore drills on a disposable database at a documented cadence.

## 3. Taking a backup (logical, any PostgreSQL)

Use the migration/owner role, never the application role:

```bash
pg_dump "$DATABASE_MIGRATION_URL" \
  --format=custom --file=atlas-$(date -u +%Y%m%dT%H%M%SZ).dump
```

- Store the dump encrypted in the approved backup location.
- Record: timestamp, source database version, migration ledger head, dump checksum and operator.
- Verify the ledger head matches the deployed commit:

```bash
psql "$DATABASE_MIGRATION_URL" -c "SELECT name FROM atlas_migrations ORDER BY id DESC LIMIT 3;"
```

## 4. Restore drill procedure (disposable PostgreSQL only)

Never drill against production. Use a disposable PostgreSQL instance (the hosted CI service or an approved scratch database).

```bash
# 1. Create a scratch database owned by the migration role
createdb -h <host> -U <owner> atlas_restore_drill

# 2. Restore the dump
pg_restore --dbname="postgresql://<owner>@<host>/atlas_restore_drill" \
  --no-owner --clean --if-exists atlas-<timestamp>.dump

# 3. Verify schema and ledger
psql "postgresql://<owner>@<host>/atlas_restore_drill" \
  -c "SELECT name FROM atlas_migrations ORDER BY id DESC LIMIT 3;" \
  -c "SELECT count(*) FROM audit_event;" \
  -c "SELECT relname FROM pg_class WHERE relkind='r' AND relnamespace='public'::regnamespace AND relforcerowsecurity ORDER BY relname;"

# 4. Verify the runtime role is still non-privileged
psql "postgresql://<owner>@<host>/atlas_restore_drill" \
  -c "SELECT rolname, rolsuper, rolbypassrls FROM pg_roles WHERE rolname='atlas_app';"

# 5. Point a disposable API instance at the restored database and run the
#    integration smoke suite (sign in, list, one governed mutation).

# 6. Drop the scratch database
dropdb -h <host> -U <owner> atlas_restore_drill
```

Acceptance for the drill (when RPO/RTO exist): restored ledger equals the source ledger; audit counts are not lower than the source at backup time; forced RLS and role properties are intact; the smoke suite passes; measured restore time is recorded against RTO.

## 5. Production restore (last resort)

1. Declare the incident and obtain approval from the product/security owner.
2. Stop the API and worker to prevent writes.
3. Preserve the failed database (do not overwrite it) for investigation.
4. Provision a new database, restore the last verified backup, and apply any forward migrations needed to reach the release schema.
5. Start the API, verify `/health/ready`, then the worker.
6. Reconcile in-flight workflow and agent runs: runs that were `running` at the backup point may need `unresolved` treatment rather than replay.
7. Verify audit continuity and record the actual data-loss window.
8. Do not claim recovery until the verification checklist passes.

## 6. Verification checklist

- [ ] Backup checksum and ledger head recorded.
- [ ] Restore performed on a disposable database.
- [ ] Migration ledger matches the deployed commit.
- [ ] `atlas_app` remains non-superuser, non-owner, `NOBYPASSRLS`.
- [ ] Forced RLS present on all tenant tables.
- [ ] Audit rows present and append-only privileges intact.
- [ ] Application smoke test passes against the restored database.
- [ ] Measured restore duration recorded.
- [ ] Scratch database removed.

## 7. Current limitation

The repository contains no automated restore test because no backup product, target, RPO or RTO is approved. The procedure above is executable once an environment is supplied; a hosted drill should be added to D.10 evidence when those decisions exist.
