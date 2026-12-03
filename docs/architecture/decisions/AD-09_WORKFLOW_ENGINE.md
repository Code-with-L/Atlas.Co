# AD-09 Decision Dossier — Workflow Engine

**Status:** APPROVED Phase 3.5 — ATLAS-owned durable state machine + **pg-boss 12.40.0 selected transport**. BullMQ PG is an evaluated alternative; Temporal-class remains future re-evaluation.
**Date:** 01 Dec 2026; closure 02 Dec 2026

## 1. Problem statement

ATLAS must satisfy AR-038–045: durable workflow instances that survive restarts, versioned definitions, approvals with pause/resume, retries/idempotency, classified failures, execution history — delivered as "basic workflow" in the first release (Phase 0 §14(11)). The engine choice must fit a modular monolith (AD-01) and portable deployment (AD-07).

## 2. Requirements

AR-038 durable execution · AR-039 versioned definitions · AR-040 triggers · AR-041 typed actions/subflows · AR-042 approvals · AR-043 failure handling · AR-044 idempotency · AR-045 execution history · AR-046 recursion/quota guards · AR-048 partial replay · AR-005 budgets.

## 3. Alternatives

1. **Full durable-execution service (Temporal-class)** — external engine with event-history-based replay.
2. **Postgres-backed job/queue + ATLAS durable state machine** — BullMQ (Postgres backend) or pg-boss as transport; ATLAS owns instance state, versions, approvals.
3. **Custom state machine from scratch** — no third-party queue.
4. **Event bus only** — insufficient alone (no instance state).

## 4. Primary sources and verified facts

- Temporal docs (`https://docs.temporal.io/`, `llms.txt`): [F] crash-proof resume after crashes/outages incl. years-long delays; self-host or Cloud; documented workflow versioning, patching, signals/queries/updates, event history, Continue-As-New, Worker Versioning, Schedule, Cancel/terminate, pause, retry policies.
- BullMQ docs (`https://docs.bullmq.io/`): [F] at-least-once delivery; processors must be idempotent; atomic state transitions; FIFO/LIFO, priorities, delayed/repeatable/cron jobs, retries with backoff, deduplication, rate limiting, concurrency, parent-child flows, cancellation, stalled-job recovery, Prometheus/OpenTelemetry; Redis or **PostgreSQL 13+** backend with same API.
- pg-boss (`https://github.com/timgit/pg-boss`): [F] PostgreSQL queue using `SKIP LOCKED`, atomic commits; jobs can be created in an existing DB transaction; dependency workflow orchestration; cron/RRule scheduling; priority queues, DLQ with redrive, exponential retry backoff; pub/sub fan-out; OTel traces/metrics; MIT licence; PostgreSQL 13+, Node 22.12+; maintained by one person.
- ServiceNow official docs (our dossier): [F] process plan JIT compilation, context records, quiescing, recursion limits — the product-level semantics ATLAS needs.

## 5. Technical inferences

[I] A background queue is **not** a workflow engine: it moves jobs but does not inherently provide versioned definitions, approval pause/resume or durable multi-step instance state. [I] Temporal directly satisfies AR-038/039/042 but introduces a new service to deploy, secure and back up in both SaaS and future self-hosted modes. [I] Queue + ATLAS state machine reduces operational surface but places durability correctness on ATLAS — mitigated by using the queue's atomic transitions and DLQ. [I] An engine-neutral abstraction is essential regardless of choice, because this decision may be revisited under AD-24 evidence.

## 6. Trade-offs

| Criterion            | Temporal-class              | Queue + ATLAS state machine |
| -------------------- | --------------------------- | --------------------------- |
| Durability guarantee | Strong, documented          | Must be engineered          |
| Versioning/approval  | Built-in primitives         | ATLAS implementation        |
| Ops complexity       | New service + DB            | Reuses existing DB          |
| Portability          | Self-host or cloud          | Same artefact               |
| Cost                 | Infra + possible cloud fees | Low                         |
| Developer experience | SDK paradigm shift          | Familiar jobs + our API     |

## 7. Operational implications

Temporal requires a persistence store and worker fleet; tenant context must be propagated through activities (AR-002). Queue approach requires careful idempotency (AR-044) and dead-letter handling (AR-043). Both need OTel instrumentation (AR-075).

## 8. Recommendation

**Adopt a Postgres-backed queue layer plus an ATLAS-owned durable workflow state machine behind an engine-neutral abstraction for first release.** Re-evaluate a full durable-execution engine at AD-24. Status: **RECOMMENDED — product-lead approval required**.

## 9. Migration and lock-in risks

- Temporal SDK lock-in if adopted early; abstraction mitigates.
- Queue-specific APIs (BullMQ vs pg-boss) leak into core if not hidden behind `WorkflowPort`.
- Workflow definition version format must be portable if engine changes.

## 10. Remaining uncertainties

AD-24 benchmarks; exact durability SLA (numeric); whether approval waits exceed queue retention settings; cost of self-hosted Temporal vs Postgres load. No numbers invented here.
