# ATLAS — D.6 Durable Approval & Execution Foundation

**Status:** Implemented. D.7 and D.8 are not started.

## 1. Scope implemented

D.6 provides shared durable primitives required by later agent and workflow work:

- durable approval requests and one-time decisions;
- exact-operation fingerprint binding and invalidation;
- durable execution records, validated transitions and cancellation;
- stable idempotency for execution initiation;
- transactional outbox and inbox with deduplication, leases and bounded retries;
- unknown-outcome reconciliation;
- durable audit evidence for approval and execution transitions;
- service/API contracts for D.7 and D.8.

AR traceability: AR-039, AR-042, AR-043, AR-044, AR-045, AR-053 and AR-073; relevant to AR-038 and AR-049–AR-056 without delivering those capabilities.

## 2. Architecture and ownership

Workflow primitives own approval/execution state, transitions, recovery and service contracts. Governance/TrustGateway owns authorization and explicit deny. Data Foundation provides tenant-safe persistence mechanisms. Audit remains append-only and separate from operational execution state. PostgreSQL is the durable source of truth; pg-boss is transport only.

No agent runtime, workflow builder, CRM/Work Management feature, second authorization system or second audit system was added.

## 3. Approval model

`wf_approval` binds: tenant, workspace, requesting principal, delegation decision reference, operation type, exact normalized parameters, resource type/id/version, authorization decision reference, expiry, status, decision maker/time, one-time execution token, consumption time and idempotency key.

The fingerprint is SHA-256 over canonical JSON with sorted object keys; array order is preserved. The decision-reference binding is server-derived from the idempotency key so replay is stable; the real gateway decision reference is retained in delegation and audit. A changed parameter, resource version, principal, tenant, workspace, decision reference or expiry produces a different fingerprint and cannot consume the approval. Reuse of an idempotency key with a different fingerprint is rejected with 409.

Decisions are one-time (`pending → approved | rejected`), expire automatically, and consumption is atomic (`approved → consumed`). Replay and duplicate decisions fail closed. Authorization is revalidated against the original principal and current role/membership before an approval can create an execution.

## 4. Execution lifecycle

States: `created`, `awaiting_approval`, `approved`, `queued`, `running`, `completed`, `failed`, `cancelled`, `cancel_requested`, `unknown`, `dead_letter`. Transitions are server-validated; terminal states cannot transition further.

`initiateExecution` is idempotent on `(organization_id, workspace_id, idempotency_key)`. The spec used for fingerprinting is rebuilt with server-authoritative principal and tenant/workspace before hashing. Replaying the same key with the same fingerprint returns the existing execution; a conflicting fingerprint is rejected. Publication of an outbox event never marks an execution complete.

Worker claims use row locks with `SKIP LOCKED`, leases and attempt counters. Cancellation sets `cancel_requested`; a worker checks it at boundaries and cannot claim a cancelled queued execution. Retryable failures requeue; permanent failures enter `dead_letter`. Uncertain external outcomes enter `unknown` with a reconciliation record and require explicit resolution.

## 5. Outbox/inbox and recovery

`wf_outbox` commits with the business state change. `wf_inbox` deduplicates on `(organization, workspace, consumer, event_id)`. Worker operations run inside transaction-local tenant context. Both use leases, `SKIP LOCKED`, attempt counters and bounded retry (five attempts, then `dead_letter`).

Failure handling:

| Failure | Treatment |
| ------- | --------- |
| Commit before publish | Pending outbox row survives process termination and is claimed later. |
| Published before acknowledgement | Deterministic job ID and inbox event ID prevent duplicate effects. |
| Duplicate delivery | Inbox unique key returns no second record. |
| Consumer crash | Lease expiry reclaims the message; attempts bound retries. |
| Side effect before acknowledgement | Execution outcome/reconciliation records the uncertain result; no silent success. |
| Retry after completion | Terminal execution state rejects transition. |
| Cancellation race | `cancel_requested` checked before claim and transition. |
| Two workers claim | `FOR UPDATE SKIP LOCKED` permits one claim. |
| Poison message | Bounded attempts then `dead_letter`; no silent loss. |

`pg-boss@12.40.0` (MIT) is installed as the selected transport. `createD6Transport` publishes envelopes with job IDs derived from outbox event IDs. No hosted worker process is started in D.6; D.7/D.8 will consume the service contracts.

## 6. APIs and service contracts

REST `/v1/durable`:

- `GET/POST /approvals`, `GET /approvals/:id`, `POST /approvals/:id/decide`
- `GET/POST /executions`, `GET /executions/:id`, `POST /executions/:id/cancel`, `POST /executions/:id/reconcile`

Internal service contracts (`DurableService`) cover execution transitions, claiming, outbox publication/acknowledgement/failure, inbox receive/claim/complete/fail and reconciliation. Worker actions use the explicit `WORKER_PRINCIPAL_ID` and `execution.manage`/`durable.manage` allowlist inside TrustGateway. Browser clients cannot supply that identity or unrestricted transition controls; human execution initiation requires `execution.manage`.

## 7. Migrations, constraints and RLS

Migration `20261207000000_durable_execution.mjs` is forward-only and preserves D.2–D.5 schema/data. It adds `wf_approval`, `wf_execution`, `wf_execution_transition`, `wf_outbox`, `wf_inbox` and `wf_reconciliation`.

All tables have tenant/workspace ownership, transaction-local RLS with `FORCE`, composite tenant FKs where records reference each other, unique idempotency/event keys and indexes for pending/approval/claim/reconciliation queries. Runtime role remains non-owner, non-superuser and `NOBYPASSRLS`. Transition records are append-only (`SELECT, INSERT` only).

## 8. Tests and verification

Unit tests cover fingerprint canonicalization/invalidation, D.6 schemas, policy grants/denials and pg-boss envelope mapping.

`npm run check`: typecheck, lint, format, API/web unit tests and API/web production builds — all passed. API unit tests: 34 passed. Web tests: 35 passed.

Hosted PostgreSQL workflow: `https://github.com/Code-with-L/Atlas.Co/actions/runs/47566416620`. Migration `20261207000000_durable_execution` applied successfully. Integration suite result: **15 tests, 15 passed, 0 failed, 0 skipped**. Cleanup stopped and removed the disposable container.

Evidence covers approval replay/conflict/expiry/decision, idempotent initiation, approval fingerprint mismatch, consumed-approval replay, valid/invalid transitions, concurrent claims, cancellation races, outbox recovery, duplicate inbox delivery, poison messages, unknown reconciliation, cross-tenant denial, explicit deny and audit events.

## 9. Limitations and unresolved decisions

- No production worker relay is running; outbox/inbox primitives and the pg-boss publisher adapter are provided for D.7/D.8 consumers.
- External systems that lack idempotency remain an architectural limitation; ATLAS records `unknown` and requires reconciliation rather than claiming atomicity.
- Approval expiry duration remains supplied by the calling operation; no new product-level numeric limit was invented.

## 10. Confirmation

No D.7 agent runtime, D.8 workflow engine, AI provider, Redis, microservice, second authorization system or second audit system was introduced.
