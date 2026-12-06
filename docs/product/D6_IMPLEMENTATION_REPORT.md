# ATLAS — D.6 Durable Approval & Execution Foundation

**Status:** Implemented and remediated. Correctness fixes verified against hosted PostgreSQL. D.7 and D.8 are not started.

## 1. Scope implemented

D.6 provides shared durable primitives required by later agent and workflow work:

- durable approval requests and one-time decisions;
- exact-operation fingerprint binding and invalidation;
- durable execution records, validated transitions and cancellation;
- stable idempotency for execution initiation;
- transactional outbox and inbox with deduplication, lease fencing and bounded retries;
- expired-running recovery and unknown-outcome reconciliation;
- durable audit evidence for approval and execution transitions;
- service/API contracts for D.7 and D.8.

AR traceability: AR-039, AR-042, AR-043, AR-044, AR-045, AR-053 and AR-073; relevant to AR-038 and AR-049–AR-056 without delivering those capabilities.

## 2. Architecture and ownership

Workflow primitives own approval/execution state, transitions, recovery and service contracts. Governance/TrustGateway owns authorization and explicit deny. Data Foundation provides tenant-safe persistence mechanisms. Audit remains append-only and separate from operational execution state. PostgreSQL is the durable source of truth; pg-boss is transport only.

No agent runtime, workflow builder, CRM/Work Management feature, second authorization system or second audit system was added.

## 3. Approval model and server-authoritative binding

Clients submit only an `OperationIntent`: operation type, normalized `parameters`, resource type/id/version and optional agent/tool identity and versions. The request schemas are strict; any `principalId`, `tenantId`, `workspaceId`, `decisionReference`, `expiresAt` or status field supplied by a client is rejected with 422.

The canonical operation is assembled exclusively by `DurableService` with `schemaVersion` (`d6.2`), requesting principal from the authenticated session, tenant/workspace from the verified scope, a stable decision-reference binding derived from the server-held idempotency key, and a server-owned expiry (D.6 infrastructure default of one hour, not a product numeric decision). The real TrustGateway decision reference is recorded in `wf_approval.auth_decision_reference`, in the delegation record and in audit evidence; it is never accepted from a caller.

The fingerprint is SHA-256 over canonical JSON with sorted object keys; array order is preserved. When an approval is used for execution, the canonical operation is reconstructed from the stored approval (original requester, stored expiry, stored idempotency-key binding) and the current server scope. A changed operation type, parameter, resource identity/version, agent/tool identity or version, principal, tenant or workspace fails closed. Reuse of an approval idempotency key with a different intent is rejected with 409.

Decisions are one-time (`pending → approved | rejected`), expire automatically, and consumption is atomic (`approved → consumed`). Replay and duplicate decisions fail closed. Current authorization is revalidated against the original requesting principal before an approval can create an execution.

## 4. Execution lifecycle and idempotency

States: `created`, `awaiting_approval`, `approved`, `queued`, `running`, `completed`, `failed`, `cancelled`, `cancel_requested`, `unknown`, `dead_letter`. Transitions are server-validated and recorded atomically with the state change; terminal states are immutable.

`initiateExecution` now orders its transaction as follows:

1. resolve the authoritative fingerprint from server-owned context;
2. look up an existing execution by `(organization_id, workspace_id, idempotency_key)`;
3. return it when fingerprint, approval identity and requester identity match — even when its approval is already consumed;
4. reject a conflicting fingerprint, approval identity or requester with 409;
5. only for a genuinely new request, revalidate authorization and atomically consume the approval, insert the execution and enqueue its outbox event.

A concurrent identical request that loses the approval-consumption race re-reads the committed execution and returns the same record rather than creating a duplicate. One-time consumption is not relaxed; every step shares one transaction and rolls back on failure. Publication never marks an execution complete.

### Requester versus executor identity

`wf_execution.requested_by` preserves the principal who initiated the request: the approval requester for approved executions and the authenticated human for unapproved ones. `principal_id` carries the same authorization principal. The worker/service identity is recorded separately in `executor_id` and `lease_owner` when a worker claims the execution. Audit entries record both `requesterId` and `executorId`, so a worker transition cannot overwrite the originating principal or its delegation context.

### SQL-level execution lease guard

`DurableService.transitionExecution()` keeps its early validation, but enforcement lives in `repository.transitionExecution()`. A locked CTE selects the current row under the expected status, and the guarded UPDATE itself requires, when the current status is `running`, that the supplied token equals the stored `lease_token` and that `lease_expires_at > now()` in PostgreSQL time:

```
AND (
  NOT $10::boolean
  OR c.from_status <> 'running'
  OR (
    $11::text IS NOT NULL
    AND e.lease_token::text = $11::text
    AND e.lease_expires_at > now()
  )
)
```

`$10` distinguishes worker transitions from human cancellation; a human cancellation never needs a worker token and keeps its expected-status concurrency protection. No history row is inserted unless the guarded UPDATE returns a row, and outbox/reconciliation/audit writes happen only after that success. Both worker call sites pass `{ enforce: true, token }`; cancellation passes `{ enforce: false }`. Explicit expired-lease recovery remains a separate system path, not a worker transition.

## 5. Outbox/inbox, lease fencing and recovery

`wf_outbox` commits with the business state change. `wf_inbox` deduplicates on `(organization, workspace, consumer, event_id)`. Worker operations run inside transaction-local tenant context. Both use leases, `SKIP LOCKED`, attempt counters and bounded retry (five attempts, then `dead_letter`).

Every successful claim receives a unique `lease_token`. Publication acknowledgement and failure reporting for outbox and inbox must present that token; the update also requires an unexpired lease and the claimed status. A superseded or expired worker receives 409 and cannot mutate the record. Reclaim increments the attempt counter but never resets durable attempt history.

Expired running executions are recovered explicitly: only rows whose lease has expired are selected with `FOR UPDATE SKIP LOCKED`, transitioned atomically from `running` to `unknown`, cleared of lease fields, given a `lease_expired` reconciliation record and a durable transition/audit entry. No automatic retry occurs for the uncertain external operation; an authorised human must resolve the reconciliation record. Duplicate recovery is a no-op and active, unexpired leases are never recovered.

| Failure | Treatment |
| ------- | --------- |
| Commit before publish | Pending outbox row survives process termination and is claimed later. |
| Published before acknowledgement | Deterministic job ID and inbox event ID prevent duplicate effects. |
| Duplicate delivery | Inbox unique key returns no second record. |
| Consumer crash | Lease expiry reclaims the message; stale token is fenced out. |
| Side effect before acknowledgement | Execution transitions to `unknown` with reconciliation; no silent success. |
| Worker termination while running | Expired lease recovery moves execution to `unknown`; no auto-repeat. |
| Retry after completion | Terminal execution state rejects transition. |
| Cancellation race | `cancel_requested` checked before claim and transition. |
| Two workers claim | `FOR UPDATE SKIP LOCKED` plus a unique lease token permits one claim. |
| Poison message | Bounded attempts then `dead_letter`; no silent loss. |

`pg-boss@12.40.0` (MIT) is installed as the selected transport. `createD6Transport` publishes envelopes with job IDs derived from outbox event IDs. No hosted worker process is started in D.6; D.7/D.8 will consume the service contracts.

## 6. APIs and service contracts

REST `/v1/durable`:

- `GET/POST /approvals`, `GET /approvals/:id`, `POST /approvals/:id/decide`
- `GET/POST /executions`, `GET /executions/:id`, `POST /executions/:id/cancel`, `POST /executions/:id/reconcile`

OpenAPI declares strict `OperationIntent` request bodies and documents that binding fields are server-owned. Internal `DurableService` contracts cover transitions, claims, expired-lease recovery, outbox publication/acknowledgement/failure, inbox receive/claim/complete/fail and reconciliation. Worker actions use the explicit `WORKER_PRINCIPAL_ID` with a restricted `execution.manage`/`durable.manage` allowlist inside TrustGateway; browsers cannot supply that identity or unrestricted transitions. `execution.claimed`, `execution.recovered` and `execution.reconciled` now have durable audit evidence with correct actors and correlation.

## 7. Migrations, constraints and RLS

`20261207000000_durable_execution.mjs` adds `wf_approval`, `wf_execution`, `wf_execution_transition`, `wf_outbox`, `wf_inbox` and `wf_reconciliation`. Forward-only `20261208000000_durable_execution_corrections.mjs` adds `requested_by`, `executor_id` and `lease_token` columns plus the recovery index, backfilling historical executions from `principal_id`. Previously applied migrations are never modified.

All tables have tenant/workspace ownership, transaction-local RLS with `FORCE`, composite tenant FKs, unique idempotency/event keys and indexes for approval, claim and recovery queries. Runtime role remains non-owner, non-superuser and `NOBYPASSRLS`. Transition records are append-only (`SELECT, INSERT` only); `audit_event` remains the immutable audit trail.

## 8. Tests and verification

Unit tests cover canonical fingerprinting (including forged server fields), strict request schemas, policy grants/denials and pg-boss envelope mapping.

`npm run check`: typecheck, lint, format, API and web unit tests and production builds — all passed. API unit tests: **35 passed**. Web tests: **35 passed**.

Hosted PostgreSQL workflow: `https://github.com/Code-with-L/Atlas.Co/actions/runs/47632571928`. Both migrations (`20261207000000_durable_execution`, `20261208000000_durable_execution_corrections`) applied successfully. Integration suite: **16 tests, 16 passed, 0 failed, 0 skipped**. The disposable CI container was stopped and removed.

SQL-level lease evidence (new hosted test): a valid unexpired token transitions successfully; missing, incorrect and superseded tokens are rejected by the real repository UPDATE; the expiry-race test validates the service-equivalent lease state, deterministically expires the lease inside the same PostgreSQL transaction, then calls the guarded UPDATE and asserts no transition history, outbox, reconciliation or audit rows are written; the same execution is then moved to `unknown` by expired-running recovery with reconciliation evidence; human cancellation still succeeds from `running` without a worker token.

Other evidence: first approved initiation succeeds; identical replay returns the same execution with the approval consumed exactly once; changed parameters/resource version and a different approval conflict on the same key; concurrent identical requests create one execution; forged binding fields are rejected; requester identity is preserved; claim history records the real prior state; stale outbox/inbox tokens are rejected after reclaim; duplicate delivery is harmless; bounded poison handling; duplicate recovery, active-lease protection and explicit reconciliation; cross-tenant denial, explicit deny and audit evidence for claim and recovery.

## 9. Limitations and unresolved decisions

- No production worker relay is running; outbox/inbox primitives and the pg-boss publisher adapter are provided for D.7/D.8 consumers.
- External systems without idempotency remain an architectural limitation; ATLAS records `unknown` and requires reconciliation rather than claiming atomicity. Operation-specific safe retry is deferred to the appropriate consumer phase.
- Approval expiry is a server-owned infrastructure default; no new product-level numeric limit was invented.

## 10. Confirmation

No D.7 agent runtime, D.8 workflow engine, AI provider, Redis, microservice, second authorization system or second audit system was introduced.
