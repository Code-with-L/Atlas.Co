# ATLAS Incident and Recovery Runbook

**Status:** Preparation artifact. No incident severity SLA or on-call commitment is invented here.
**Scope:** API, workflow worker, PostgreSQL, durable approvals/executions, outbox/inbox and agent runs.

## 1. Principles

- PostgreSQL is the durable source of truth. pg-boss state is transport state and is never used to reconstruct business history.
- Do not delete or rewrite execution history to "unstick" a run. Recover forward with reconciliation.
- Preserve evidence: correlation IDs, audit events, instance and step IDs, timestamps, and the exact error. Do not paste credentials or record contents into tickets.
- Tenant isolation and authorization are never relaxed to resolve an incident.
- An uncertain external side effect is `unresolved` until a human reconciles it. Never retry it blindly.

## 2. Detection signals

| Signal | Where |
| --- | --- |
| API unavailable or slow | `GET /health/live`, `GET /health/ready`, logs |
| Database unavailable | readiness `database: unavailable`; PostgreSQL logs |
| Worker stopped | No worker log heartbeat; jobs accumulate in pg-boss |
| Workflow stuck | `workflow_instance.status = 'running'` with expired `lease_expires_at` |
| Outbox backlog | Pending `wf_outbox` rows growing |
| Approval backlog | Pending `wf_approval` rows past expected review |
| Tenant or auth anomaly | Audit denials, unexpected cross-scope errors |
| Credential exposure | Secret-scan alert, unexpected provider activity |

## 3. Severity (qualitative)

- **Critical:** suspected cross-tenant exposure, authorization bypass, credential compromise, or total API outage.
- **High:** workflow or agent execution stalled across many instances; database down; worker down.
- **Medium:** one workflow family stalled; approval backlog; repeated transient failures.
- **Low:** single run needs reconciliation; documentation or configuration question.

No numeric response/resolution target is approved. Record actual timestamps instead.

## 4. Procedure: API unavailable

1. Check `/health/live`. If live but not ready, read `/health/ready` checks.
2. Check the database check. If unavailable, follow the database procedure.
3. Inspect API logs by correlation ID; confirm no configuration change (`Invalid environment configuration`).
4. Restart the API only after capturing the error. The process holds no durable business state, so a restart is safe.
5. Verify `/health/ready` and one authenticated read before declaring recovery.

## 5. Procedure: database restart / disconnect

1. Confirm PostgreSQL is back and accepting connections.
2. API pool: existing code handles `57P01`/reset by discarding the connection; restart the process if readiness stays failed after the database is healthy.
3. Worker: pg-boss reconnects with fresh connections; confirm `PgBoss.on('error')` is logging and the consumer re-registers. Restart the worker if it does not reconnect.
4. Verify durable state: list recent workflow and agent executions; they must still show pre-restart history.
5. Run the expired-lease recovery path (`recoverExpiredExecutions`, `recoverExpired`) for anything left `running` with an expired lease.
6. Do not replay terminal runs.

## 6. Procedure: worker crash and expired leases

1. Identify stuck instances: `workflow_instance.status IN ('running')` with `lease_expires_at <= now()`, and `wf_execution.status = 'running'` likewise.
2. Restart the worker (`npm run worker`). The lease claim prevents two workers from driving one instance.
3. Call the workflow service recovery operation for the affected tenant (or wait for the worker's recovery tick where deployed).
4. A step that may have had an external effect becomes `unresolved` with reconciliation evidence. Do not transition it to `completed`.
5. An operator with authority inspects the linked D.6 execution, reconciles the outcome, then marks the workflow run reconciled. A replay creates a new linked instance.

## 7. Procedure: outbox backlog

1. Confirm pending `wf_outbox` rows and their event types.
2. Confirm the tenant-scoped relay is running; the relay only sees its own tenant because RLS is forced.
3. If a relay is stuck, inspect the claimed rows' `lease_expires_at`. Expired claims are reclaimed with a new lease token; the old worker cannot acknowledge.
4. Never mark an event published without processing it.
5. Record backlog size and recovery time; no throughput target is approved.

## 8. Procedure: approval mismatch, expiry or replay

1. Read the approval status, expiry and fingerprint from `/v1/durable/approvals/:id`.
2. If expired or materially changed: do not reuse. Cancel the linked run and create a new approval from the current exact operation.
3. If already consumed: a second admission is a replay. It is rejected by design; inspect the original execution instead.
4. If the approver lacks authority: current permissions override the prior approval; an authorized approver must decide.

## 9. Procedure: suspected tenant-isolation or authorization incident

1. Treat as **Critical**. Do not attempt to hide it.
2. Stop the affected surface if necessary (disable triggers, scale worker to zero).
3. Preserve audit and logs. Do not delete rows.
4. Identify the exact request path, tenant IDs, correlation ID and response content.
5. Verify the runtime role is not a superuser, owner or `BYPASSRLS`, and that transaction-local context was set.
6. Notify the product/security owner. Opaque references are for external responses; internal diagnosis uses protected audit.
7. Add a failing regression test that reproduces the path before the fix.

## 10. Procedure: credential exposure

1. Revoke/rotate the credential at its source immediately.
2. Redact it from any ticket or chat; never copy the value.
3. Search logs and the repository for the value; logs redact common credential keys but cannot guarantee source text.
4. Restart consumers with the new value.
5. Record the rotation in audit/operations notes without the secret.

## 11. Recovery verification

- [ ] `/health/ready` reports ready.
- [ ] One authenticated read and one governed mutation succeed.
- [ ] No instance remains `running` with an expired lease.
- [ ] Every `unresolved` run has a reconciliation record and an owner.
- [ ] Outbox pending count is stable or decreasing.
- [ ] Audit history is intact; no evidence was deleted.
- [ ] Incident timeline recorded with actual timestamps.

## 12. Open operational decisions

Deployment product, pooling mode, OTel backend, backup schedule/RPO/RTO, on-call ownership and incident SLAs remain open. This runbook does not invent them.
