# ATLAS — D.8 Full Workflow Platform

**Status:** Implemented and verified against hosted PostgreSQL. D.9/D.10 remain unstarted.

## 1. Implemented scope and slice outcomes

Capability 11 (Basic workflow), traced to AR-038–AR-045, AR-073 and NFR-03. Workflow owns definitions, versions, instances, step evidence and operational history; D.6 remains the sole owner of approvals, exact-operation fingerprints, one-time tokens, generic execution records, outbox/inbox and reconciliation.

| Slice | Outcome | Evidence |
| --- | --- | --- |
| 1 Registry and immutable versions | Definition/version/step tables, draft/publish lifecycle, checksum, database-enforced immutability | `workflow_platform` migration; publish/immutability test |
| 2 Structured editor | Sectioned S-18 editor (no canvas): trigger, typed steps, conditions, validation, publish | `apps/web/src/workflow-pages.tsx`; unit and web flow tests |
| 3 Manual initiation and history | Authorized manual run, durable instance, pinned version, idempotent replay | Hosted D.8 test |
| 4 Step executor and cancellation | Durable step progression, per-step authorization, lease, cancellation boundary | Hosted D.8 test |
| 5 D.6 approval and resume | Approval step creates a D.6 approval; resume consumes the one-time token and continues the same instance | Hosted D.8 test |
| 6 Retry, dead letter and replay | Classified failures, capped exponential backoff with full jitter, dead letter, authorized replay with immutable original | Hosted D.8 test + unit backoff test |
| 7 Trigger intake | Manual, record event, schedule and allowlisted internal event through the D.6 outbox; per-occurrence dedup | Hosted D.8 test |
| 8 pg-boss worker and recovery | Worker role, deterministic job ids, D.6 inbox dedupe, expired-lease recovery to `unresolved` | Worker module; hosted duplicate-delivery and recovery test |
| 9 Unresolved outcomes | `unresolved` terminal state requiring reconciliation; no automatic retry | Hosted recovery/reconcile test |
| 10 Dashboard and activity context | Dashboard executions area combines real agent and workflow runs, permission-filtered | Hosted dashboard assertion; web dashboard test |
| 11 Hardening and hosted CI | Tenant isolation, revocation, adversarial inputs, regression suite | Hosted run below |

## 2. Architecture and migration summary

- **PostgreSQL is authoritative:** `workflow_definition`, `workflow_version`, `workflow_step`, `workflow_instance`, `workflow_step_run`, `workflow_instance_event`, `workflow_schedule`. All tenant/workspace scoped with composite FKs, forced RLS, and transaction-local context.
- **Immutable versions:** `workflow_version` and `workflow_step` are protected by database triggers once published.
- **D.6 links:** `workflow_step_run.approval_id` references `wf_approval`; `d6_execution_id` references `wf_execution`. No approval, fingerprint, token or execution logic is duplicated.
- **History separation:** `workflow_instance_event` is append-only (`SELECT, INSERT`); `audit_event` remains the immutable audit trail.
- **Migration:** forward-only `apps/api/migrations/20261211000000_workflow_platform.mjs`. No applied migration was modified.
- **Trigger delivery:** CRM mutations publish `crm.record.*` rows to the existing `wf_outbox` in the same transaction through `apps/api/src/events/platform-events.ts`; the workflow relay claims only its event types with fenced leases.
- **pg-boss:** `apps/api/src/workflow/worker.ts` uses the queue only to request advancing an instance; jobs carry no business truth. `apps/api/src/workflow/worker-main.ts` is the background process entry point (`npm run worker`).

## 3. API and UI routes delivered

API under `/v1/workflows`:

- `GET /`, `POST /`
- `GET /actions`
- `GET /executions`, `GET /executions/:id`, `POST /executions/:id/resume`, `POST /executions/:id/cancel`, `POST /executions/:id/replay`, `POST /executions/:id/reconcile`
- `GET /:id`, `PATCH /:id`, `PUT /:id/draft`
- `POST /:id/versions/:versionId/publish`, `POST /:id/enable`, `POST /:id/disable`, `POST /:id/run`

Web routes: `/workflows`, `/workflows/:id`, `/workflows/executions/:id`. The "Workflows" navigation area is server-authorized by `workflow.read`. OpenAPI was updated in `apps/api/src/openapi.ts`.

## 4. AD-15 decisions and final values

All values are configurable engineering defaults, not product promises. Numeric product values remain AD-15 open decisions.

| Decision | Value used | Rationale / authority |
| --- | --- | --- |
| Retry attempts | 5 | Blueprint §24; matches bounded industry practice |
| Backoff | Capped exponential, full jitter: `random(0, min(60s, 1s × 2^(attempt−1)))` | AWS Builders' Library guidance |
| Step lease | 300 s | Same lease discipline as D.6/D.7 |
| Approval expiry | Consumed from D.6 (1 h infrastructure default) | D.6 owns it; no new value invented |
| Minimum schedule interval | 5 minutes | Prevents accidental every-minute load; configurable |
| Schedule timezone | UTC | Consistent with existing server-owned calendar behaviour; product decision open |
| Operational history retention | Retained in first release | AD-15/NFR-05 open |
| Recursion cap | 5 chained internal-event instances | AR-046 is P1 design constraint; value configurable |
| Maximum workflow steps | 25 | Engineering bound |
| Internal-event allowlist | `workflow.instance.completed`, `agent.run.completed` | Stable first-release taxonomy |
| Replay scope | Failed, dead-letter or reconciled runs only; same pinned version; current authority; new linked instance | Secure replay defaults T3-18 |

## 5. Security and tenant-isolation evidence

- Agent/workflow principals are named ATLAS identities, never the requesting human's session.
- Every step authorizes the actual principal, tenant, workspace, action and resource through TrustGateway.
- Missing tenant/workspace fails closed; cross-tenant access is 403 with an opaque reference.
- Explicit deny overrides grants, and current permissions override a prior approval (hosted test).
- Strict Zod schemas reject forged fields and malformed tool inputs.
- Untrusted trigger text cannot introduce an unregistered action.
- Approval is bound to the exact operation; resource-version change invalidates it.
- Runtime role remains non-owner, non-superuser, `NOBYPASSRLS`; RLS is forced.
- Traces store references and redacted summaries, never credentials.

## 6. Approval, retry, recovery and replay guarantees

- Approval waits quiesce the instance; resume re-authorizes, revalidates the resource version and consumes the D.6 token exactly once.
- Transient failures retry with backoff; permanent failures are classified; exhaustion dead-letters.
- A worker lease expiry with an in-flight step becomes `unresolved` with reconciliation evidence and is never auto-retried.
- Replay creates a new linked instance and never edits the original history.
- Duplicate transport delivery is removed by the D.6 inbox unique key.

## 7. Tests and exact results

- `npm run check`: **PASS** — typecheck, lint, format, API unit tests **63 passed**, web unit tests **41 passed**, both production builds.
- Hosted PostgreSQL workflow: **19 tests, 19 passed, 0 failed, 0 skipped**; migration `20261211000000_workflow_platform` applied; disposable container stopped and removed.
- Regression: all D.1–D.7 suites passed in the same hosted run.
- No local PostgreSQL or Docker was started.

## 8. Hosted CI and commit

Workflow: https://github.com/Code-with-L/Atlas.Co/actions/runs/47858290557  
Verified implementation commit: `83bd780b264271e549476b66c2345ee07fad352f9347ce4f413a3fd2f8300d54`

## 9. Known limitations and deferred requirements

- Live AI provider integration remains gated by AD-26; D.7's provider-neutral runtime and mock adapter are unchanged.
- No visual workflow canvas, marketplace, external webhook triggers, MCP, multi-agent orchestration or environment promotion (explicitly excluded).
- Trigger/schedule materialisation is tenant-scoped by design (no cross-tenant polling under forced RLS); durable events remain pending until the tenant's relay runs. No event is lost.
- Numeric retry, expiry, retention and schedule values remain AD-15 product decisions.
- Partial replay (AR-048) is P2 and not implemented.
- Production pooling, backups/RPO/RTO, OTel backend and deployment rehearsal remain D.9/D.10.

## 10. Confirmation

D.8 workflow definitions, triggers, engine, worker, approvals, history and screens are implemented. D.9 and D.10 were not started, and no second identity, authorization, approval, audit or execution-state system was introduced.
