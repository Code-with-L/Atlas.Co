# Phase 3.1 — Workflow Engine Evaluation (AD-09 / AD-24), Revision 2

**Status:** Historical evaluation. Phase 3.5 approved the ATLAS-owned durable state machine and **selected pg-boss 12.40.0** as transport; BullMQ PG is an evaluated alternative. See `PHASE_3_5_TECHNOLOGY_DECISIONS.md`.
**Revision:** 2 — added verified BullMQ PostgreSQL vs pg-boss comparison, ATLAS ownership boundary, failure/recovery test plan, operational trade-offs.

---

## B1. Transport candidates (verified 01 Dec 2026)

### BullMQ with PostgreSQL backend

Sources: `https://docs.bullmq.io/guide/postgresql`, `https://docs.bullmq.io/` (accessed 01 Dec 2026).

- [F] PostgreSQL backend is **optional**; **Redis remains the default and most battle-tested**. PG backend exists to avoid operating Redis or to keep jobs in the same database.
- [F] Requires PostgreSQL 13+ (14+ recommended); version check on connect; `UnsupportedPostgresVersionError` for older servers.
- [F] Requires `pg` (node-postgres) as optional peer dependency.
- [F] Same API across backends (`Queue`, `Worker`, `QueueEvents`, `FlowProducer`, schedulers, rate limiting, prioritization, delayed jobs, deduplication, metrics, events). Redis-only escape hatches do not apply.
- [F] Objects live in one PostgreSQL schema (default `bullmq`). Migrations are **explicit, idempotent, concurrency-safe** via transaction-scoped advisory lock; **downgrades not supported**; schema version ledger records minimum client major.
- [F] Architecture: `pg.Pool` for short queries + one dedicated long-lived `LISTEN` connection; wait-for-job via `LISTEN/NOTIFY`; state transitions as SQL functions in transactions.
- [F] Connection/pool caveat: with a supplied `pg.Pool`, BullMQ cannot change `search_path`; pool must be configured for the BullMQ schema.
- [F] Documented indicative throughput (local Apple Silicon, no-op jobs): PG ~1.5–2× lower processing throughput than Redis; concurrent adds and high-concurrency processing are the gap; `addBulk` close to Redis. Docs explicitly say to benchmark own workload — **these are vendor illustrations, not ATLAS benchmarks**.
- [F] Licence MIT (`docs.bullmq.io` footer).
- **Risks:** PG backend maturity lower than Redis; dedicated LISTEN connections consume `max_connections`; schema/downgrade constraints; throughput lower than Redis; TLS/connectivity setup.

### pg-boss

Sources: `https://pgboss.io/`, `https://github.com/timgit/pg-boss` (accessed 01 Dec 2026).

- [F] Current version **12.40.0**; MIT licence; maintained by one person (sponsorship funds maintenance/security response).
- [F] PostgreSQL 13+; Node 22.12+ or Bun.
- [F] Uses `SKIP LOCKED`; workers claim jobs without blocking each other; atomic commits.
- [F] Features: jobs in existing DB transaction with ORM adapters (Drizzle/Knex/Kysely/Prisma), backpressure-aware polling workers with optional `LISTEN/NOTIFY`, job dependency orchestration, cron/RRule scheduling and deferral, queue policies (rate limiting, debouncing, concurrency, priorities), priority queues, **DLQ with redrive**, exponential retry backoff, pub/sub fan-out, SQL support for non-Node runtimes, serverless compatible, **OpenTelemetry traces/metrics**, multi-master compatible, additional backends (CockroachDB, Citus, PGlite).
- [F] CLI for migrations; web dashboard package; HTTP proxy package.
- **Risks:** single-maintainer bus factor; no evidence of formal maturity claims beyond release history; transport only — no workflow semantics.

### Comparison (same criteria)

| Criterion          | BullMQ PG                                                       | pg-boss                                      |
| ------------------ | --------------------------------------------------------------- | -------------------------------------------- |
| PG version         | 13+ (14+ rec.)                                                  | 13+                                          |
| Maturity evidence  | Redis mature; PG optional/newer                                 | Release 12.40.0; long history                |
| Licence            | MIT                                                             | MIT                                          |
| Schema/migrations  | Dedicated schema; explicit idempotent migrations; no downgrades | CLI migrations; schema owned by library      |
| Connection model   | Pool + dedicated LISTEN                                         | Pool + optional LISTEN polling               |
| Delivery           | At-least-once; idempotent processors required                   | At-least-once; atomic claims via SKIP LOCKED |
| Retry/backoff      | Built-in                                                        | Built-in exponential                         |
| Scheduling         | Job schedulers, cron                                            | Cron/RRule, deferral                         |
| Dedup/idempotency  | Deduplication; idempotency is app responsibility                | Debounce/rate policies; idempotency app-side |
| DLQ/replay         | removeOnFail; patterns for manual retry                         | Explicit DLQ with redrive                    |
| OTel               | Yes                                                             | Yes                                          |
| Horizontal scaling | Worker count + pool/`max_connections`                           | Worker count + SKIP LOCKED                   |
| DB contention      | Durable writes + LISTEN connections                             | Durable writes + SKIP LOCKED                 |
| Operational burden | Higher if PG backend newer; connection sizing                   | Lower; dashboard/proxy optional              |

**Historical conclusion:** pg-boss was the leading transport candidate because DLQ redrive, transactional job creation and documented operational simplicity map to AR-043/044/045. BullMQ PG remained a credible alternative with a broader API surface but lower documented maturity on the PG backend. Phase 3.2–3.4 evidence and product-lead decision closed this in Phase 3.5: **pg-boss SELECTED; BullMQ PG evaluated alternative, not selected**.

---

## B2. ATLAS workflow ownership (transport is not the engine)

The transport provides job delivery, retries, scheduling and dead-letter primitives. **ATLAS owns:**

- Immutable workflow definition versions and pinning for in-flight instances.
- Durable instance state and validated state transitions.
- Approval records with exact-operation fingerprint binding and one-time tokens.
- Cancellation and compensation rules.
- Execution history (per-step input/output/actor/state).
- Retry classification and idempotency/reconciliation keys.
- Permission revalidation at execution time.
- Recovery semantics after worker/database failure.

No transport API may mutate business instance state directly; it only requests a transition validated by the engine (blueprint §8.3).

---

## B3. Failure and recovery test plan (reproducible, no results invented)

For each test, record configuration, seed data, injected fault, expected behaviour and observed outcome.

1. **Worker termination during processing:** kill worker mid-step; restart; assert no duplicate step and correct state.
2. **Duplicate job delivery:** enqueue same job twice; assert inbox dedupe by event ID; single execution.
3. **Crash after DB commit before acknowledgement:** inject failure after state commit; assert recovery resumes from persisted state.
4. **Crash after external side effect with uncertain outcome:** use a test external service with idempotency-key support and one without; assert reconciliation via key; for non-idempotent service, assert run marked unresolved with human follow-up (no claim of atomicity).
5. **Transactional enqueue/outbox:** commit business state + outbox row together; kill before relay; restart; assert event eventually delivered exactly once in effect.
6. **Inbox deduplication:** replay captured events; assert no duplicate side effects.
7. **Approval expiry and duplicate approval attempts:** expire token; submit twice; assert rejection and single decision record.
8. **Cancellation while queued/running:** assert queued job not executed; running step checks cancellation boundary; compensation where supported, otherwise human follow-up.
9. **Definition change with in-flight instances:** publish v2 while v1 instance runs; assert v1 completes on v1.
10. **Dead-letter and controlled replay:** force permanent failure; assert classified DLQ entry; replay with same idempotency key; assert no duplicate side effect.
11. **Database restart and worker recovery:** restart DB and workers; assert instances resume and history consistent.
12. **Queue load competing with business transactions:** run mixed workload; record contention, lock waits and latency (no thresholds predeclared).

**External side-effect rule:** a PostgreSQL transaction cannot atomically commit a third-party API action. ATLAS requires stable idempotency keys, outcome reconciliation and explicit limitation recording where an integration lacks idempotency support.

---

## B4. Operational trade-offs

| Responsibility                                                     | Supplied by transport | Requires ATLAS implementation |
| ------------------------------------------------------------------ | --------------------- | ----------------------------- |
| Job delivery, retries, scheduling, DLQ                             | Yes (both)            | Retry classification policy   |
| Durable instance state, versions, approvals, cancellation, history | No                    | Yes — all workflow semantics  |
| Outbox/inbox                                                       | No (patterns only)    | Yes                           |
| Permission revalidation                                            | No                    | Yes                           |
| Reconciliation of external side effects                            | No                    | Yes                           |

Evidence that would justify pg-boss over BullMQ PG: AD-24 tests showing equal or better failure recovery with lower operational burden. Evidence that would justify BullMQ PG: need for its broader API/scheduler surface and proven throughput in ATLAS workload. Evidence that would reopen a separate workflow engine: demonstrated inability of the recommended approach to satisfy AR-038–045 under AD-24 tests — not preference.

## Conclusion

ATLAS-owned state machine + PostgreSQL-compatible transport — **RECOMMENDED, CONDITIONAL** on AD-24. pg-boss leading transport candidate; BullMQ PG credible alternative. Temporal remains future re-evaluation. No product selected, no package installed.
