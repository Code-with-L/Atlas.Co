# ATLAS Phase 3.1 — Evidence Remediation Report

**Date:** 01 Dec 2026
**Status:** Historical Phase 3.1 remediation record. Product selections were later closed in Phase 3.5; see `PHASE_3_5_TECHNOLOGY_DECISIONS.md`. **No implementation, product selection or architecture change was made by this report.**

---

## 1. Documents changed

- `DATABASE_EVALUATION.md` (Revision 2)
- `WORKFLOW_ENGINE_EVALUATION.md` (Revision 2)
- `TECHNOLOGY_DECISION_MATRIX.md` (Revision 2, decisions P3-31–P3-37)
- `PHASE_3_RECOMMENDATIONS_AND_OPEN_DECISIONS.md` (Revision 2)
- `PHASE_3_TECHNOLOGY_EVALUATION.md` (Revision 2 header)
- `README.md` (phase status + report link)
- New: this report

## 2. Evidence added and sources verified (all accessed 01 Dec 2026)

- **PostgreSQL:** licence (`postgresql.org/about/licence/`), RLS bypass/FORCE/FK-unique/subquery warnings (`postgresql.org/docs/current/ddl-rowsecurity.html`), JSONB indexing/row-lock (`datatype-json.html`), PgBouncer pooling feature map (`pgbouncer.org/features.html`).
- **MySQL:** native JSON type, generated-column indexes, multi-valued indexes, partial-update conditions (`dev.mysql.com/doc/refman/8.4/en/json.html`). Licensing URL returned 404 — **terms not verified, no claim made**.
- **BullMQ PostgreSQL backend:** optional backend, PG13+ (14+ recommended), pg peer dependency, dedicated schema, explicit idempotent concurrency-safe migrations with no downgrades, LISTEN/NOTIFY + pool model, documented indicative throughput (PostgreSQL ~1.5–2× lower processing than Redis), full API parity, MIT (`docs.bullmq.io/guide/postgresql`).
- **pg-boss:** version 12.40.0, MIT, single maintainer, PG13+/Node 22.12+, SKIP LOCKED, transactional job creation with ORM adapters, DLQ redrive, exponential backoff, LISTEN/NOTIFY, OTel, multi-backend support, CLI/dashboard/proxy (`pgboss.io`, `github.com/timgit/pg-boss`).

## 3. Corrections made

- "Keep RLS optional" reconciled: RLS is an **optional second boundary**; seven mandatory isolation controls restated; compensating controls and required architecture approval documented if RLS is not selected.
- MySQL licensing claims removed pending verification.
- BullMQ PostgreSQL backend no longer assumed equal to Redis; maturity and throughput caveats recorded.
- Both queues explicitly labelled **transport, not workflow engine**; ATLAS ownership of all workflow semantics restated.
- No benchmark results or numeric thresholds invented; AD-15 remains product-lead territory.

## 4. Database comparison conclusion

PostgreSQL family remains **RECOMMENDED, CONDITIONAL** on AD-23. MySQL is **CONDITIONAL (weaker)** — credible JSON/integrity support but no verified row-policy equivalent and no single-database queue backend. Distributed SQL is **UNRESOLVED/FUTURE**; proprietary RDBMS **NOT RECOMMENDED**.

## 5. BullMQ PostgreSQL vs pg-boss

Historical Phase 3.1 assessment: pg-boss was the leading transport candidate — DLQ redrive, transactional job creation, lower documented operational burden. BullMQ PostgreSQL was a credible alternative — fuller API surface, but PG backend optional/less battle-tested than Redis and with documented lower indicative throughput. Phase 3.2–3.4 executed the AD-24 workload/failure comparison; Phase 3.5 recorded the product-lead selection of pg-boss. No new selection was made by this remediation report.

## 6. Benchmark and failure-test plans

AD-23: tenant distributions (uneven/balanced), RLS vs comparison, concurrent reads/writes, pool context-leak tests, cross-tenant attempts, privileged bypass, composite FK/uniqueness, JSONB plans, queue contention, migration/backup-restore. Metrics: latency distributions, throughput, resources, lock waits, plans, error rates. Thresholds left to AD-15.

AD-24: 12 named failure tests (worker kill, duplicate delivery, commit-before-ack crash, uncertain external side effect, outbox, inbox dedupe, approval expiry/duplicates, cancellation, definition change, DLQ replay, DB restart, queue contention). External side effects cannot be atomic with a DB transaction — stable idempotency keys and reconciliation required.

## 7. Remaining evidence gaps

- AD-23 and AD-24 plans are specified but **not executed** — no results exist.
- MySQL commercial licensing terms unverified; RLS equivalent unverified.
- BullMQ PG maturity claims rest on vendor docs; no independent ATLAS validation.
- Provider pricing (except Gemini) and LangGraph details remain unverified from Phase 3.
- No numeric performance, availability or recovery targets set (AD-15).

## 8. Recommendations and confidence

- PostgreSQL family — RECOMMENDED, medium-high confidence, conditional.
- ATLAS-owned state machine + PG-compatible transport — RECOMMENDED, medium confidence, conditional.
- pg-boss leading transport — RECOMMENDED candidate, medium confidence; BullMQ PG credible alternative, medium confidence.
- Mandatory application isolation controls — RECOMMENDED, high confidence.
- RLS as defence-in-depth — RECOMMENDED, high confidence on control requirements, medium on performance pending benchmark.

## 9. Architecture/requirements conflicts

None found. All recommendations preserve AD-01–AD-08 and blueprint Revision 2; AD-23/24 treated as evidence gates, not resolved by preference.

## 10. Readiness

**AD-23 and AD-24 are ready for product-lead decisions on method and scope, not for final product selection.** Run the benchmark and failure tests, then select. No implementation authorised. Stopping here and awaiting review.
