# ATLAS — Architecture Flows (Revision 2)

**Status:** Blueprint companion. Diagrams also stored in `diagrams/`.

---

## 1. Authenticated tenant request — `diagrams/04-tenant-authz-flow.mmd`

1. Client sends token + org/workspace context to API boundary.
2. API validates token with external IdP (human) or resolves service/agent/integration principal.
3. Trust gateway resolves principal, tenant, workspace, request ID.
4. Policy engine evaluates org → app → object → record → field → action → tool with explicit deny.
5. **Deny:** API returns an **opaque reference/correlation ID only**; detailed rule reasoning is written to protected audit records; no data returned.
6. Allow: gateway issues a scoped decision; authorised command to module; repository query scoped by tenant; mutation audited; response returned.
7. Failure paths: invalid token → 401; missing tenant context → fail closed; cross-tenant parameter → rejected; policy unavailable → deny.

---

## 2. Internal module call (new)

1. Module A holds a validated **scoped decision** from the gateway (original principal, tenant/workspace, allowed operation, resource scope, purpose, expiry, correlation ID).
2. Module A calls Module B's public contract with that decision attached.
3. Module B validates decision integrity, expiry and scope before acting. If the requested operation is outside scope, Module B requests a fresh decision from the gateway.
4. Gateway depends only on identity/policy data — never on business modules — so no circular dependency exists.
5. Delegation is attributed to the original principal; Module B cannot widen it (no confused deputy).
6. Decision expiry/revocation invalidates it; the call fails and is audited.

---

## 3. Agent execution — `diagrams/05-agent-execution-sequence.mmd`

1. Trigger/request (untrusted) → gateway resolves user + agent principal → load agent definition version → assemble permission-filtered typed context.
2. Orchestrator chooses deterministic path (no model call) or reasoning path.
3. Provider adapter sends normalized tool schemas; model returns a tool-call proposal (untrusted).
4. Gateway authorizes tool + exact parameters per operation.
5. If tier requires approval, create approval with **operation fingerprint** (§4).
6. Tool executes via operation layer with idempotency key; result validated; ledger appended; outcome returned.
7. Model is never the authority; no raw storage access; untrusted inputs cannot select unlisted tools; budgets and kill switch enforced.

---

## 4. Approval binding and execution (new)

- Fingerprint fields: requesting principal, agent ID/version, tool ID/version, exact normalized parameters, target resource ID + version, tenant/workspace, authorization decision reference, expiry, status.
- Execution admitted only when presented operation fingerprint matches approved fingerprint and approval token is unused.
- **Material change** (parameters, resource version, permissions, agent config/version, tenant context, expiry) invalidates approval → fresh authorization and, where required, fresh approval. Never silently execute a modified operation.
- One-time token consumed on admission; duplicate execution rejected.
- Tool call + ledger update coordinated via durable intent/outbox; crash after external side effect reconciled using fingerprint + idempotency key; no claim of atomic external transaction.

---

## 5. Workflow execution — `diagrams/06-workflow-execution-sequence.mmd`

1. Trigger → outbox event committed with state change (no lost publication).
2. Transport delivers at-least-once → consumer deduplicates via inbox/event ID.
3. Engine loads pinned immutable definition version; validates state transition.
4. Steps execute with idempotency keys; authorization revalidated at execution.
5. Approvals quiesce instance; one-time decision token; duplicate submissions rejected.
6. Failures classified; transient retried with backoff; permanent dead-lettered; manual replay uses same idempotency key.
7. Cancellation sets `cancel_requested`; running step checks boundary before external call; completed side effects get compensation where supported, otherwise human follow-up.
8. Definition changes affect new instances only; in-flight instances keep their version.
9. History appended at each transition; recovery reconciles from persisted state, not logs.
10. External systems without idempotency support are recorded as a limitation — ATLAS cannot guarantee their atomicity.

---

## 6. Tenant isolation across execution paths

| Path                | Context source                    | Revalidation                            |
| ------------------- | --------------------------------- | --------------------------------------- |
| Web/API             | Token + session                   | Every request                           |
| Background job      | Job envelope tenant               | At execution                            |
| Scheduled workflow  | Definition owner tenant           | At each step                            |
| Agent run           | Agent principal + invoking tenant | Per tool call                           |
| Integration/webhook | Connection's tenant               | Per event                               |
| Cross-module event  | Event tenant tag                  | Consumer validates                      |
| Backup/maintenance  | Controlled operational context    | Must not silently filter or expose rows |

Transaction-scoped tenant context is initialized per unit of work and cleared deterministically at transaction end; session-level state is never trusted across reused connections.

---

## 7. Data mutation and audit

1. Authorised command enters module through public contract.
2. Module validates business rules/invariants (CRM/Work) using Data Foundation mechanisms.
3. Repository writes within aggregate transaction with tenant scope and integrity keys.
4. Durable audit event appended (actor, tenant, action, resource version, correlation ID).
5. Tenant-tagged domain event published; consumers idempotent and revalidate authorization.
6. Failure rolls back mutation; no audit event for uncommitted change.

---

## 8. Membership revocation (execution-time)

1. Membership/role change emits `PrincipalRevoked` / `MembershipChanged`.
2. New requests and propagated decisions are evaluated against current membership.
3. Queued jobs, long-running workflow instances and agent runs revalidate at each step/tool call; revoked principals are denied and audited rather than executed.
4. Active sessions revalidate on next decision; no reliance on acceptance-time checks.

---

## 9. Audit vs operational telemetry

- **Security audit:** durable, append-only, tamper-resistant, protected access, retention per policy; records decisions, mutations, approvals, agent traces.
- **Operational telemetry:** logs, metrics, traces for diagnosis; may be sampled; different retention; never a substitute for audit evidence.

---

## 10. Deployment flows

SaaS and future customer-controlled deployment are **one versioned release in two execution roles** (application role and worker role), with adapters for IdP, providers, storage and telemetry. Customer-controlled deployment is future, not first release. Diagrams: `diagrams/07-saas-deployment.mmd`, `diagrams/08-customer-controlled-deployment.mmd`.
