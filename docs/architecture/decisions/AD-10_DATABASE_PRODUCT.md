# AD-10 Decision Dossier — Database Product

**Status:** APPROVED by product lead (Phase 3.3; reaffirmed Phase 3.5). PostgreSQL family is the approved database technology; deployment product/version and pooling/HA topology remain operational decisions.
**Date:** 01 Dec 2026; closure 02 Dec 2026

## 1. Problem statement

AD-02 is approved in principle: typed core, tenant ownership, strong isolation, bounded JSONB. Choose a relational database product that supports first-release requirements and a future customer-controlled deployment, without treating RLS presence as sufficient security.

## 2. Requirements

AR-001/002 tenancy · AR-017–020 data model · AR-023 migrations · AR-073 audit · AR-076 backup · AR-082 no proprietary primitives · AR-003/095 deployment.

## 3. Alternatives

1. **PostgreSQL family** (self-managed or managed, extensions available).
2. **MySQL-compatible relational DB** with application-side tenant scoping (RLS not native in the same form).
3. **Commercial proprietary RDBMS** with native row policies.
4. **Distributed SQL variants** (CockroachDB/Yugabyte-class) for scale — later only.

## 4. Primary sources and verified facts

PostgreSQL RLS docs (`postgresql.org/docs/current/ddl-rowsecurity.html`): [F] per-user row policies; permissive OR / restrictive AND; default-deny when enabled without policy; **superusers and `BYPASSRLS` roles always bypass**; table owners normally bypass unless `FORCE ROW LEVEL SECURITY`; FK/unique checks bypass RLS (covert-channel warning); policy sub-SELECTs can race; `row_security=off` makes backups error rather than silently omit rows.
PostgreSQL JSONB docs: [F] `jsonb` indexable via GIN (`jsonb_ops`/`jsonb_path_ops`), expression indexes; updates take a row-level lock; docs recommend fixed-ish document structure.
PgBouncer features (`pgbouncer.org/features.html`): [F] session pooling supports all PG features; **transaction pooling breaks `SET`/`RESET`, `LISTEN`, prepared statements and session-level advisory locks**; statement pooling disallows multi-statement transactions.
BullMQ/pg-boss: [F] both can run on PostgreSQL 13+, useful for consolidating queue storage.

## 5. Technical inferences

[I] RLS is defence-in-depth: application-level tenant context (AR-002) remains mandatory. [I] Application role must not own tables or hold `BYPASSRLS`; `FORCE ROW LEVEL SECURITY` should be evaluated. [I] If transaction pooling is used, tenant identity cannot be carried in session variables via `SET`; must be a per-request parameter or `SET LOCAL` inside a transaction — this materially affects connection-pool design. [I] JSONB custom fields should be bounded and indexed with generated/expression indexes to avoid lock contention. [I] PostgreSQL's portability and open licence fit AD-07; proprietary RDBMS would create lock-in.

## 6. Trade-offs

| Criterion               | PostgreSQL family               | MySQL-compatible | Proprietary RDBMS     |
| ----------------------- | ------------------------------- | ---------------- | --------------------- |
| RLS                     | Native, with bypass caveats     | Application-side | Varies                |
| JSON/structured         | jsonb + GIN                     | JSON functions   | Varies                |
| Self-hosting            | Strong                          | Strong           | Licensing constraints |
| Portability             | High                            | High             | Low                   |
| Queue reuse             | pg-boss/BullMQ Postgres backend | Separate store   | Varies                |
| Operational familiarity | High                            | High             | High                  |

## 7. Operational implications

Backup/restore must handle RLS safely; migration tooling and versioned schema changes required (AR-023, AR-085). Connection pooling choice affects RLS design. Managed SaaS and self-hosted must share the same schema and migrations.

## 8. Recommendation

**Continue with PostgreSQL family as the leading candidate for AD-10, but do not lock it.** Required before lock: AD-23 targeted benchmark of RLS under multi-tenant workload, covert-channel review, pooling strategy, backup/restore test, and customer-controlled deployment trial. Status: **RECOMMENDED CANDIDATE — research-dependent**.

## 9. Migration and lock-in risks

- Extension dependencies could reduce portability.
- Managed-service-specific features must be excluded from core.
- Schema/RLS policy design changes are expensive after tenant data exists (AR-023).

## 10. Remaining uncertainties

RLS performance at target scale; exact pooling mode; backup tooling/RPO (AD-25); licensing/cost comparison; distributed-SQL need at scale. No claims made beyond verified facts.
