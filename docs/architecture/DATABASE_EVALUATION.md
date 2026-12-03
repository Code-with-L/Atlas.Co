# Phase 3.1 — Database Evaluation (AD-10 / AD-23), Revision 2

**Status:** Historical Phase 3.1 evaluation. PostgreSQL family was later **APPROVED by product lead** (Phase 3.3; reaffirmed Phase 3.5). See `PHASE_3_5_TECHNOLOGY_DECISIONS.md`.
**Revision:** 2 — added verified MySQL facts, RLS mandatory-control reconciliation, compensating controls, and reproducible AD-23 benchmark plan.

---

## A1. Re-evaluation against alternatives

### PostgreSQL family — RECOMMENDED (CONDITIONAL)

- [F] Licence: PostgreSQL License, liberal BSD/MIT-like; committed to remain free/open source (`https://www.postgresql.org/about/licence/`, accessed 01 Dec 2026).
- [F] RLS: per-user policies (permissive OR / restrictive AND), default-deny when enabled without policy; superusers and `BYPASSRLS` always bypass; table owners normally bypass unless `FORCE ROW LEVEL SECURITY`; FK/unique checks bypass RLS; policy sub-SELECTs can race (`https://www.postgresql.org/docs/current/ddl-rowsecurity.html`).
- [F] JSONB: decomposed binary format, GIN indexes (`jsonb_ops`, `jsonb_path_ops`), expression indexes; row-level lock on whole row update; docs recommend predictable structure (`https://www.postgresql.org/docs/current/datatype-json.html`).
- [F] PgBouncer: transaction pooling breaks `SET`/`RESET`, `LISTEN`, prepared statements, session-level advisory locks; session pooling supports all features (`https://www.pgbouncer.org/features.html`).
- [F] Both BullMQ (PostgreSQL backend) and pg-boss require PostgreSQL 13+ (docs accessed 01 Dec 2026).
- [I] One engine can host core data, bounded JSONB custom fields, queue transport and basic search; fits SaaS and customer-controlled deployment.
- **Risks:** bypass roles/owner bypass; pooling context leakage; JSONB lock contention; RLS performance under uneven tenant load unverified.
- **Evidence that could disprove:** benchmark showing unacceptable RLS overhead or covert-channel leakage that cannot be mitigated (AD-23).

### MySQL-compatible alternative — CONDITIONAL (weaker, with verified facts)

- [F] Native `JSON` type with automatic validation, optimized binary storage, JSON path operators, generated-column indexes, InnoDB multi-valued indexes on JSON arrays, partial in-place updates under stated conditions (`https://dev.mysql.com/doc/refman/8.4/en/json.html`, accessed 01 Dec 2026).
- [F] MySQL 8.4 documentation is published under GPL-related manual packaging (`refman-8.4-en.man-gpl`); **current commercial-edition licensing terms were NOT verified** — the attempted official licensing URL returned 404 (`https://dev.mysql.com/doc/refman/8.4/en/licensing.html`). **No claim about commercial restrictions is made.**
- [I] JSON capability is credible, but no native row-policy equivalent equivalent to PostgreSQL RLS was verified in this phase. ATLAS's defence-in-depth design therefore loses a layer; compensating controls would have to carry more weight.
- [I] MySQL has no verified pg-boss/BullMQ PostgreSQL-backend equivalent; queue would be a separate system, increasing operations.
- **Verdict:** CONDITIONAL — viable relational engine, weaker fit for approved isolation design and single-database transport.

### Distributed SQL (CockroachDB/Yugabyte-class) — UNRESOLVED / FUTURE

- [F] pg-boss lists CockroachDB and Citus backends (`https://pgboss.io/`, accessed 01 Dec 2026) — compatibility exists for queue transport.
- [I] Adds operational complexity and licence questions with no first-release requirement; no meaningful evidence to prefer it now.

### Proprietary commercial RDBMS — NOT RECOMMENDED

- [I] Licensing cost plus customer-controlled deployment conflict with AD-07; no verified benefit outweighing this.

---

## A2. RLS and tenant isolation — reconciliation

"Keep RLS optional" means **RLS is an optional second boundary, not optional tenant isolation**. The following remain mandatory regardless of RLS selection (approved architecture blueprint §5.2):

1. Application-level authorization (trust gateway, explicit deny).
2. Explicit tenant ownership (`tenant_id` on every business row).
3. Tenant-scoped foreign keys and composite uniqueness constraints where appropriate.
4. Transaction-scoped tenant context with deterministic init/cleanup.
5. Non-privileged application database roles.
6. Isolation across API requests, workers, agents and internal operations.
7. Cross-tenant negative tests.

### Verified RLS risk details and required controls

| Risk                         | Verified fact                                                             | Required control                                                                               |
| ---------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Table-owner bypass           | Table owners normally bypass RLS unless `FORCE ROW LEVEL SECURITY`        | Application role must not own business tables; evaluate FORCE                                  |
| Superuser / `BYPASSRLS`      | Always bypass                                                             | Prohibit these attributes on runtime role; audit role grants                                   |
| FK / unique side channel     | Referential/unique checks bypass RLS                                      | Tenant-scoped FK and composite unique keys; no cross-tenant references by construction         |
| Policy subquery race         | Docs warn of information leakage with sub-SELECT policies                 | Prefer row-local policy expressions; `FOR SHARE`/security-definer or locking where unavoidable |
| Pool context leakage         | Transaction pooling breaks `SET`/`RESET`                                  | Transaction-scoped context, never session state across reused connections                      |
| Backup/migration/maintenance | `row_security=off` throws error rather than silently filtering (verified) | Controlled privileged procedure; restore integrity test; document role separation              |

### If RLS is not selected — compensating controls

- Application-level tenant context + repository scoping become the sole boundary; no query without tenant predicate.
- Integrity-layer constraints must prevent cross-tenant references (composite keys including `tenant_id`).
- Mandatory cross-tenant negative tests across every surface, including agents and workers.
- Privilege separation: no runtime superuser, no table ownership, dedicated migration/backup roles with reviewed procedures.
- **Architecture approval required** to remove a defence-in-depth layer; do not silently weaken isolation.

---

## A3. AD-23 reproducible benchmark plan (no results invented)

**Environment to record:** engine/version, host resources, storage type, network topology, pool mode and size, `max_connections`, configuration parameters (including `synchronous_commit`), schema/RLS policy definitions, queue backend version, worker count, and exact data-generation seed.

**Workloads:**

1. Tenant distributions: one dominant tenant (50–80% of rows), many small tenants, and balanced tenants; at least three distributions.
2. RLS-enabled vs comparison configuration (RLS disabled but application scoping retained) under identical workload.
3. Concurrent reads and writes with mixed record sizes; separate JSONB-heavy queries.
4. Connection-pool reuse with context set/clear per transaction; deliberate reuse attempts to detect leakage.
5. Cross-tenant access attempts (direct ID, list, search, export, agent tool, worker job).
6. Privileged-role bypass tests: superuser, `BYPASSRLS`, table owner, `FORCE ROW LEVEL SECURITY` variants.
7. Composite FK and uniqueness tests: cross-tenant reference attempts, duplicate natural keys across tenants.
8. JSONB indexing and `EXPLAIN` plan inspection for generated/expression indexes.
9. Queue workload (pg-boss or BullMQ PG) competing with business transactions on the same database.
10. Migration rollback and backup/restore integrity, with RLS-aware privileged procedures.

**Measurements to collect:** latency distributions (p50/p95/p99 — measure, do not predeclare thresholds), throughput, CPU/memory/IO, lock waits and deadlocks, query plans, index usage, error rates, and any leaked rows. Fail-closed behaviour counts as a pass for isolation tests.

**Threshold policy:** no acceptance numbers are invented. Any numeric performance, latency or recovery target requires a product-lead decision under AD-15. The benchmark must be capable of changing the recommendation: document in advance what evidence would cause rejection of the PostgreSQL direction (e.g., unmitigable leakage, unacceptable isolation overhead measured against an agreed target).

## Conclusion

PostgreSQL family — **RECOMMENDED, CONDITIONAL** on AD-23. No schema, migration, package or product selection authorised.
