# ATLAS — Architecture Blueprint (Revision 2)

**Version:** 2.0 — Phase 2.2.1 review remediation
**Date:** 01 Dec 2026
**Status:** Architecture design for product-lead approval. **No implementation, schema, stack selection or provisioning authorised.**
**Authority:** `docs/product/PRODUCT_DECISIONS.md`, `docs/product/PHASE_1_REQUIREMENTS.md`, `ARCHITECTURE_DECISIONS_REGISTER.md`.
**Diagrams:** `diagrams/01-system-context.mmd` … `diagrams/08-customer-controlled-deployment.mmd` (updated in this revision).

---

## 0. Authoritative foundation and assumptions

Documents read directly from the repository: Phase 1 requirements (**99 AR identifiers = 98 active + 1 superseded AR-087**, plus 8 NFRs), remediation report, traceability matrix (AT-R01–100), readiness report, product decisions (PD-01–08), architecture decisions register (AD-01–28), Phase 2 discovery, Phase 2.1 validation report and five AD-09–13 dossiers, Phase 2 technology research, reconciliation and all seven competitor dossiers.

**Findings from inspection:**

- No contradiction between approved PD decisions and AD-01–08 rulings.
- Missing source material persists: original Phase 0 file (confirmed in conversation, not in repo) and AT-R01–24 original wording (marked "Source unavailable"). No missing material was fabricated.
- AD-23, AD-24 and AD-26 block technology locks, not architecture shape. Their register definitions are used in §1.
- **No technology is selected.** PostgreSQL, Temporal, React, Keycloak and model providers remain candidates.

**Assumptions (explicit, not decisions):**

- "One portable application artefact" (AD-07) means **one versioned release** that can run in two execution roles — web/API process and worker process — from the same build, dependencies and version. It does **not** mean two independently versioned products (see §10).
- Tickets and invoices are **future extensibility examples** of typed entities, not additions to the 12 approved first-release capabilities (Phase 0 §14). First-release entities are organisation, person/contact, company, lead, opportunity, deal, task, activity.
- Numeric performance, availability and recovery targets remain product decisions (AD-15); none are invented here.

---

## 1. Architectural dependencies AD-23, AD-24, AD-26

**AD-23 — RLS performance and covert-channel behaviour.** Question: how tenant row policies and integrity checks behave under an ATLAS-shaped workload, including pooling and privilege bypass. Verified: superusers/`BYPASSRLS` bypass RLS; table owners bypass unless forced; FK/unique checks bypass; transaction pooling breaks `SET`/`RESET`. Affects AD-10 database lock, not AD-01–08. **Designable now:** application scoping, transaction-scoped context, tenant-scoped integrity constraints (§5), non-privileged runtime role. Recommendation: RLS is optional defence-in-depth; resolve by benchmark before AD-10 lock. Product-lead approval required for final DB.

**AD-24 — Workflow engine operational cost and failure modes.** Question: durable-execution service vs queue + ATLAS state machine at ATLAS scale. Affects engine product, not durable semantics. **Designable now:** engine-neutral `WorkflowPort`, immutable versions, instance state, idempotency keys, outbox/inbox patterns (§8). Recommendation: smaller implementation behind abstraction; resolve before engine lock. Product-lead approval required.

**AD-26 — LLM provider terms, residency and metering.** Question: which providers meet tool-calling, residency, retention and cost-control needs. Affects provider choice, not adapter architecture. **Designable now:** normalized tool schema, provider adapters, ATLAS-owned orchestration and approval (§7). Recommendation: keep providers swappable; resolve before provider lock. Product-lead approval required.

---

## 2. System context (Diagram 1)

Actors/external systems: organisation members (web SPA), future desktop client (reuses APIs, not built now), external OIDC identity provider, AI model providers (through adapters), external integrations/email, portable storage (relational, durable transport, blob, secrets), SaaS environment now and customer-controlled environment later.

Trust boundaries: browser→API (TLS + token validation); API→trust gateway (every request and every internal call); platform→IdP; platform→model providers; platform→integrations; tenant↔tenant inside storage; SaaS↔future customer-controlled environment (configuration boundary).

Full diagram: `diagrams/01-system-context.mmd`.

---

## 3. Logical architecture (Diagram 2)

| Component                 | Responsibility                                                                                                | Owns                              | Depends on                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------- |
| Web SPA                   | Presentation, views, dashboards                                                                               | UI state                          | API contract                                |
| API boundary              | Versioned REST, request context, errors, pagination                                                           | Contract version                  | Trust gateway                               |
| Trust gateway             | Identity verification, tenant/workspace context, authorization decisions, opaque denial references            | Decision records                  | IdP, policy engine, audit                   |
| Identity & access         | Users, orgs, workspaces, teams, roles, principals                                                             | Membership graph                  | IdP, gateway                                |
| Data Foundation           | **Generic data substrate**: metadata, persistence mechanisms, associations, lists, shared query/repo services | Schema metadata + persistence     | Storage adapters, audit                     |
| CRM & Sales               | **CRM business truth**: companies, contacts, leads, opportunities, pipelines, lifecycle rules, invariants     | CRM entity behaviour              | Data Foundation contracts, gateway          |
| Work Management           | Tasks, activities and their behaviour                                                                         | Task behaviour                    | Data Foundation contracts, gateway          |
| Workflow engine           | Definitions, versions, instances, approvals, retries, history                                                 | Durable instance state            | Transport abstraction, gateway, audit       |
| Agent platform            | Registry, orchestration, context, tools, budgets                                                              | Agent lifecycle + runs            | Gateway, data contracts, workflow, adapters |
| Provider adapters         | Normalized model/tool interface                                                                               | Provider translation              | Model providers                             |
| Integration layer         | Connectors, webhooks (future), notifications                                                                  | Connection configs                | Gateway, audit                              |
| Audit & execution history | **Durable, tamper-resistant security audit** + workflow/agent execution records                               | Evidence                          | Storage                                     |
| Observability             | **Operational** logs, traces, metrics, health                                                                 | Telemetry                         | Instrumentation                             |
| Background execution      | Scheduling, async jobs                                                                                        | Job envelopes with tenant context | Transport, gateway                          |

Full diagram: `diagrams/02-logical-components.mmd`.

---

## 4. Module boundaries and ownership (Diagram 3)

Nine modules; one deployable unit. **Business truth and persistence mechanisms are deliberately separated.**

| Module          | Owns (business truth or mechanism)                                                                                                                               | May access                                           | Must not access                                             |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------- |
| Platform Core   | Organisations, workspaces, users, teams, roles, principals                                                                                                       | Governance, config                                   | Business records                                            |
| Data Foundation | **Mechanisms only**: object/attribute metadata, record persistence, associations, lists/entries substrate, repository and query services. No CRM/task semantics. | Storage, audit                                       | Business rules of CRM/Work; no universal EAV business model |
| CRM & Sales     | **Business truth**: companies, contacts, leads, opportunities, pipelines, lifecycle, validation, invariants                                                      | Data Foundation public contracts, gateway, audit     | Other modules' repositories; direct storage                 |
| Work Management | **Business truth**: activities, tasks, assignment and completion behaviour                                                                                       | Data Foundation contracts, gateway, audit            | CRM internals                                               |
| Workflow        | Definitions, versions, instances, approvals, retries, history                                                                                                    | Data Foundation contracts, gateway, transport, audit | Agent internals; direct storage                             |
| Intelligence    | Agent definitions/runs, orchestration, context, tools, provider adapters                                                                                         | Data Foundation contracts, Workflow, gateway, audit  | Direct storage; ungoverned model calls                      |
| Integration     | Connectors, connection configs, webhook subscriptions (future), notifications                                                                                    | Gateway, audit, Data Foundation contracts            | Internal module state                                       |
| Governance      | Audit, policy, quotas, **security monitoring** (not operational telemetry ownership)                                                                             | Events/interfaces from all modules                   | Business repositories                                       |
| Experience      | Web SPA, design system, views                                                                                                                                    | Versioned API only                                   | Server internals                                            |

**Public internal interfaces:** `TenantContext`, `Principal`, `ScopedDecision`, `RecordRepository`, `AssociationService`, `ListService`, `WorkflowPort`, `AgentRunPort`, `ToolRegistry`, `AuditSink`, `EventBus`.
**Events:** `RecordCreated/Updated/Deleted`, `MembershipChanged`, `PrincipalRevoked`, `ApprovalRequested/Decided`, `WorkflowCompleted/Failed`, `AgentRunCompleted`, `IntegrationFailed` — all tenant-tagged.
**Communication:** synchronous in-process public contracts for commands/queries; tenant-tagged events for reactions; no shared mutable state or cross-module repository imports (CI-enforced, AR-027).

**Extraction triggers (future, evidence-based):** sustained worker contention requiring independent scaling; distinct availability/compliance boundary; measured delivery coupling. No extraction without evidence and product-lead approval (AD-01).

Full diagram: `diagrams/03-domain-boundaries.mmd`.

---

## 5. Data architecture

### 5.1 Ownership and structure

- Every business row carries `tenant_id`; workspace-scoped entities also carry `workspace_id`. Tenant is the hard boundary; workspace is a soft boundary inside it.
- Typed core entities for first release: organisation, person/contact, company, lead, opportunity, deal, task, activity (AR-017). Ticket/invoice are future extensibility examples, not §14 additions.
- Associations are typed, labelled, bidirectional, many-to-many (AR-019). Lists are process overlays with list-only attributes and never duplicate masters (AR-021/022).
- Flexible fields use metadata definitions plus bounded structured values with generated/expression indexes; **no universal string-slot/EAV business storage** (AR-020; AD-02).
- Audit: append-only, tamper-resistant events for human/workflow/agent/integration mutations (AR-073). Distinct from operational telemetry (§11).
- Execution records: workflow run/step (AR-045) and agent traces with context, decisions, tools, changes, actor (AR-054).

### 5.2 Multi-layer tenant isolation

1. **Request layer:** tenant/workspace resolved from authenticated principal, never from user parameters (AR-002).
2. **Repository layer:** every query includes tenant scope; tenant-less query rejected.
3. **Policy layer:** gateway evaluates org → app → object → record → field → action → tool with explicit deny (AR-008/009).
4. **Integrity layer:** tenant-scoped foreign keys and composite uniqueness keys (`tenant_id` + entity ID + natural key) so a row cannot reference or duplicate another tenant's record. Uniqueness and referential checks must include tenant scope; no cross-tenant references by construction.
5. **Database policy layer (candidate):** row policies as defence-in-depth only; runtime role must not be superuser/`BYPASSRLS` and must not own tables (evaluate `FORCE ROW LEVEL SECURITY`). Privileged backup/maintenance operations run under controlled context that must not silently filter or expose rows.
6. **Worker/job layer:** tenant context travels in the job envelope and is revalidated at execution (§6.4). Jobs cannot widen scope.
7. **Agent/integration layer:** scoped principal through the gateway; no raw table access (AR-011/012/050).
8. **Event layer:** tenant-tagged events; consumers validate tag before acting.

### 5.3 Transaction-scoped context and pooling (precise)

- Tenant identity is carried **inside the transaction**, not in a session variable that survives connection reuse. Safe model: resolve principal/tenant at request start; set tenant context for the transaction; clear it deterministically at transaction end (success or failure) via a guaranteed cleanup boundary; reject queries without active context.
- **Session pooling is not inherently safe**: a session-set value can leak across requests when a connection is reused unless every request re-initializes and clears it. Transaction-scoped context with guaranteed reset is the required model; this is compatible with either session or transaction pooling because context lifetime matches the transaction.
- Final pooling mode and policy mechanism remain part of AD-10; no product chosen.
- Background workers and scheduled jobs re-establish tenant context per unit of work from the job envelope, never from a pooled connection's residual state.

### 5.4 Transactions, migration, deletion

Aggregate-level transactions; bulk operations idempotent; versioned metadata migrations with rollback (AR-023); backup/restore tested (AR-076) without invented RPO/RTO; soft deletion where appropriate with retention-aware hard deletion; no cross-tenant references.

---

## 6. Identity, authorization and the trust gateway

### 6.1 Distinct concepts

- **Authentication:** external IdP verifies human identity and issues tokens.
- **Authorization:** ATLAS policy engine decides access with explicit deny.
- **Trusted execution context:** a validated, scoped context carrying original principal and limits.
- **Module communication:** internal calls between modules — not a grant of trust by virtue of being in-process.

### 6.2 Principals

Human user, service identity, agent identity, integration identity — all first-class and auditable. Platform Core maps IdP identity → ATLAS user → organisation membership → workspace → team → role → policy. Agents and integrations receive their own least-privilege principals (AR-011).

### 6.3 Internal-call authorization model (no circular dependency)

A module is **not** trusted because it is inside the process. Two validated patterns:

1. **Propagated scoped decision** — gateway issues a decision object containing original principal ID, tenant/workspace, allowed operation, resource scope, purpose, expiry and correlation ID. A module may invoke another module with that decision attached. The receiving module validates the decision's signature/expiry/scope before acting. This is a _bounded delegation_, not a new grant.
2. **Fresh gateway decision** — for any operation outside the decision's scope, or for privileged/system actions, the module calls the gateway for a new decision.

The gateway depends only on policy data and identity facts; it never calls business modules. Modules call the gateway, never the reverse — no circular dependency. Confused-deputy is prevented because the delegated decision names the original principal and limited purpose; a module cannot substitute its own authority.

### 6.4 System-initiated and asynchronous operations

- System-initiated operations use an explicit `SystemOperation` principal with narrow purpose and approval trail — never an implicit superuser (AR-078).
- Queued jobs, scheduled workflows and agent runs carry the original principal reference plus a scoped decision. **Authorization is revalidated at actual execution time**: membership revocation, role changes or permission changes invalidate the decision; the operation is denied and audited rather than executed (review finding 7.4).
- Worker privilege boundaries: workers receive only the permissions in the job's scoped decision; no ambient elevated role; no shared service account with broad access.

### 6.5 Decision lifetime, revocation and denial response

- Propagated decisions are short-lived; expiry is a product decision (AD-15) — no value invented. Revocation takes effect at next decision/execution-time revalidation.
- Externally, a denial returns an **opaque correlation/reference ID** only — no policy IDs, rule names or internal structure. Detailed decision reasoning is written to protected audit records accessible only to authorised administrators (review finding 7.3).
- Full diagram: `diagrams/04-tenant-authz-flow.mmd`.

---

## 7. Agent architecture (Diagram 5)

### 7.1 Managed resource

Agent definition: identity, owner, version, instructions, tool allowlist, knowledge references, model setting, autonomy tier, budget, enabled state. Run record: trace of context, decisions, tools, changes, actor, outcome (AR-049/054).

### 7.2 Execution path

Trigger/request (untrusted) → gateway resolves user + agent principal → load agent version → assemble permission-filtered typed context → orchestrator chooses deterministic path or model call → provider adapter → model proposes tool call (untrusted) → gateway authorises tool + parameters → approval gate if tier requires → tool executes through operation layer (tenant-scoped, idempotent) → result validated → ledger written → outcome returned.

### 7.3 Approval bound to the exact operation

An approval record contains an **operation fingerprint**: requesting principal, agent ID and version, tool identity and version, **exact normalized parameters**, target resource identity and **resource version**, tenant/workspace, authorization decision reference, expiry and status (AR-053).

- Execution is permitted only if the presented operation's fingerprint matches the approved fingerprint.
- **Material change** — parameter change, resource version change, permission change, agent config/version change, tenant context change, or expired approval — invalidates the approval. The run must obtain fresh authorization and, where required, fresh approval. It must **never** silently execute a modified operation.
- Replay protection: approval carries a one-time execution token consumed when the operation is admitted; duplicate execution attempts are rejected.
- Idempotency: tool operations carry idempotency keys so retries do not duplicate side effects (AR-044).
- Ledger consistency: tool execution and ledger write are coordinated through a durable intent/outbox pattern (§8.5) — a database transaction cannot atomically cover an external side effect. If the process crashes after an external side effect but before the ledger write, recovery reconciles using the operation fingerprint and idempotency key; the ledger is never silently lost.

### 7.4 Controls

Model is not an authority; every tool call authorised per operation; untrusted trigger payloads/documents/tool outputs cannot select unlisted tools; context filtered by record/field policy; least-privilege agent principal; budgets and kill switch (AR-055); provider failure handled by adapter retry/fallback with failed run recorded; traces for every run. Full diagram: `diagrams/05-agent-execution-sequence.mmd`.

---

## 8. Workflow architecture and crash consistency (Diagram 6)

### 8.1 Model

Published immutable definition version; triggers (record/schedule/manual/internal events); typed steps and conditions; instance state persisted; approval waits quiesce instance; retries with classified failures; dead-letter and manual replay; per-step history (AR-038–045). A **queue moves jobs; the ATLAS state machine owns durability, versions, approvals, retries and history** (AD-09, ARK-21).

### 8.2 Failure boundaries and treatments

| Failure                                                                | Treatment                                                                                                                                                                                                                                           |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DB commit succeeds, job publication fails                              | **Transactional outbox**: state change and outbox row commit together; a relay publishes the event. No lost trigger.                                                                                                                                |
| Duplicate job delivery                                                 | Consumer uses inbox/deduplication keyed by event ID; idempotent consumers; duplicate delivery produces no duplicate step.                                                                                                                           |
| Worker crashes after external side effect, before recording completion | Step intent persisted before call; completion reconciled by idempotency key/outcome query; no silent duplicate; ledger updated on recovery.                                                                                                         |
| Duplicate approval submission                                          | Approval uses one-time token + state-transition rule (`waiting → decided`); second submission rejected; decision audited once.                                                                                                                      |
| Cancellation during execution                                          | Cancellation requested → instance state `cancel_requested`; running step checks cancellation boundary before external call; if side effect already occurred, compensating action where supported, else recorded as unresolved with human follow-up. |
| Definition changes while instances running                             | Instances pin their published version; new versions affect new instances only; patching/migration of in-flight instances requires explicit policy, never silent swap.                                                                               |
| Retry safety / permanent failure                                       | Idempotency key preserved across retries; classified failure → dead-letter; manual replay with same key.                                                                                                                                            |

### 8.3 State-transition ownership

The ATLAS workflow engine owns instance state transitions (`created → running → waiting → complete/cancelled/error`) and validates every transition. Transport events never directly mutate instance state; they request a transition that the engine validates and persists.

### 8.4 Recovery

On restart, engine scans for instances in non-terminal states and outbox/inbox records, resumes from persisted step boundaries, revalidates authorization (§6.4) and reconciles external side effects via idempotency keys. Execution history is appended at each transition; it is not reconstructed from logs.

### 8.5 Outbox/inbox as patterns

Transactional outbox (persist state + event together) and inbox (deduplicate inbound events) are evaluated as **architectural patterns**, not selected packages. They are compatible with any durable transport candidate (AD-24 open).

### 8.6 Guarantee boundary

ATLAS can guarantee its own state, ledger and at-least-once event delivery. It **cannot** guarantee that an external API is idempotent; where an external system lacks idempotency support, ATLAS must record the limitation and require human review rather than claim atomicity. Full diagram: `diagrams/06-workflow-execution-sequence.mmd`.

---

## 9. API and integration architecture

REST `/v1` resource-oriented contract with documented OpenAPI; every request through gateway; opaque denial reference (§6.5); cursor pagination and documented filters; idempotency keys on mutations; published rate limits with 429 + retry contract (AR-005/066); internal module interfaces never exposed externally. Webhooks and connector registry remain P2 design constraints (AR-062/065). GraphQL, MCP and marketplace deferred (AD-16–18) unless a documented requirement makes them necessary.

---

## 10. Deployment architecture (Diagrams 7–8) — reconciled

**AD-07 refinement:** one **versioned release artefact** (same build, dependencies, configuration schema and version) runs in two **execution roles**:

- **Application role:** serves web assets and API, hosts trust gateway.
- **Worker role:** executes workflow steps, scheduled jobs and agent runs.

Both roles are produced from the same release and share the same code; they are **not** separate products, independently versioned components or separate deployment architectures. Scaling roles independently is an operational choice, not a product split.

First-release SaaS: these two roles, portable storage (relational, transport, blob), managed secrets, external IdP, model-provider egress, external integrations, OTel-style telemetry, configuration via environment, versioned migrations, backups to blob store. No invented RPO/RTO.

Future customer-controlled deployment: same release and roles with adapters for customer IdP, approved/local model provider, customer storage and keys, customer telemetry. Full self-hosting, customer-owned upgrades and backups are future capabilities, not first-release scope. Diagrams: `diagrams/07-saas-deployment.mmd`, `diagrams/08-customer-controlled-deployment.mmd`.

---

## 11. Cross-cutting quality architecture

| Concern           | Mechanism                                                            | Requirements           | Risk            |
| ----------------- | -------------------------------------------------------------------- | ---------------------- | --------------- |
| Security          | Gateway, explicit deny, scoped principals, opaque denials            | AR-008–016, AR-050     | ARK-01/07/08/20 |
| Tenant isolation  | 8-layer model incl. integrity keys and transaction context           | AR-001/002, NFR-02     | ARK-01/02/19    |
| Reliability       | Durable state, outbox/inbox, idempotency, recovery, backups          | AR-038–045, AR-076     | ARK-04/05/21    |
| Performance       | Typed core, indexes, budgets                                         | AR-017/020, AR-005     | ARK-03          |
| Accessibility     | Design system, responsive web                                        | AR-037, NFR-08         | —               |
| Observability     | **Operational** traces/metrics/logs only                             | AR-075/086             | —               |
| **Durable audit** | **Tamper-resistant append-only evidence, separate retention/access** | AR-073/045/054, NFR-05 | ARK-15          |
| Maintainability   | Module contracts, business truth vs mechanism split                  | AR-027/030             | ARK-11          |
| Testability       | CI boundary/security/restore tests                                   | AR-080, NFR-01         | ARK-17          |
| Data protection   | Encryption baseline; customer keys later                             | AR-074/095             | ARK-15          |
| Portability       | One release, adapters, no proprietary core                           | AR-003/081/082         | ARK-13/14       |
| Cost governance   | Budgets, adapters, metering later                                    | AR-005/055/090         | ARK-09/22/23    |

**Audit vs telemetry:** security audit records are durable, append-only, access-controlled and retained per policy; operational logs/traces/metrics are diagnostic, may be sampled and are retained per operational policy. Neither substitutes for the other.

---

## 12. Unknowns and stop points

Technology products remain unresolved: AD-09/10/11/12/13. Numeric targets and dashboard metrics remain product decisions (AD-14/15). Phase 0 file and AT-R01–24 wording remain unavailable. Independent monday.com study absent (AD-27) — does not block architecture. No implementation, schema, scaffold, package install, provisioning, desktop or full self-hosting is authorised.

**Ready for product-lead review of the corrections.** Not ready for implementation until technology decisions are approved.
