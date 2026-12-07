# ATLAS D.8 — Pre-Build Blueprint

**Milestone:** D.8 Full Workflow Platform (capability 11, Basic workflow)
**Status:** Pre-build research and design gate. No D.8 code is authorised by this document.
**Date:** 07 Dec 2026
**Repository:** `Code-with-L/Atlas.Co`, branch `main`, SHA-256 Git.

Authority order used throughout: the four accepted product documents and `PRODUCT_DECISIONS.md`; the architecture decisions register and Phase 3.5 closure; the implementation plan for phase scope. Where the PRD leaves a value open, this blueprint records it as open rather than inventing it.

---

## 1. Confirmed repository baseline

| Area | Confirmed state at `ce12003` (07 Dec 2026) |
| --- | --- |
| Git | `main`, clean, synchronized with `origin/main`, SHA-256 object format. |
| API | TypeScript, Express 5, modular monolith under `apps/api/src` with modules `agent`, `authorization`, `crm`, `d6`, `db`, `http`, `identity`, `routes`, `services`, `tenancy`, `testing`, `work`. |
| Web | React 19 + Vite + TypeScript SPA under `apps/web/src`, with `AppShell`, shared `components/ui.tsx`, `pages.tsx`, `crm-pages.tsx`, `work-pages.tsx`, `agent-pages.tsx`, `auth-context.tsx`, `api.ts`, `routes.ts`. |
| API conventions | REST `/v1`, per-domain routers, `requirePrincipal`, server scope from `x-atlas-organization` / `x-atlas-workspace`, Zod body schemas, opaque `reference` on denial, OpenAPI at `/v1/openapi.json`. |
| Authorization | Single `TrustGateway` with layered role grants and explicit deny; opaque denial references; protected audit records. |
| Tenancy | Transaction-local `app.tenant_id` / `app.workspace_id`, composite tenant FKs, forced RLS on tenant tables, non-owner `atlas_app` role with no `BYPASSRLS`. |
| Audit | Append-only `audit_event`, separate from operational history and telemetry. |
| D.6 | `apps/api/src/d6` owns durable approvals, exact-operation fingerprints, one-time tokens, execution state, outbox/inbox, lease fencing and reconciliation. |
| D.7 | `apps/api/src/agent` owns agent registry, tool registry, provider-neutral runtime, mock adapter, traces, budgets and kill switch; runs link to D.6. |
| Migrations | `20261203000000` … `20261210000000_agent_budget_consumption`; forward-only, node-pg-migrate. |
| CI | `.github/workflows/d2-postgres-verification.yml` runs the full integration suite against a disposable PostgreSQL service container; `npm run check` covers typecheck, lint, format, unit tests and builds. |
| Dependencies | pg-boss 12.40.0 (MIT), pg, express, zod, jose, pino; React, React Router, Vite, Vitest on the web. |

No workflow definition, instance, worker or workflow screen exists yet.

---

## 2. Research findings and sources

Access date for all sources: **07 Dec 2026**. Labels: **[F]** documented vendor fact, **[I]** engineering inference, **[R]** ATLAS recommendation.

### 2.1 Salesforce Flow

- **[F]** Flow Builder is the current declarative automation tool; Workflow Rules are retired and Process Builder is being retired. Flows are versioned metadata records; only one version is active at a time, and activating a new version deactivates the previous one. Inactive versions remain available for rollback. Sources: Salesforce Help, "Triggers for Autolaunched Flows" (https://help.salesforce.com/s/articleView?id=platform.flow_concepts_trigger.htm&language=en_US&type=5); Salesforce Admins, "Improve Automation With Winter '26 Flow Features" (https://admin.salesforce.com/blog/2025/improve-automation-with-winter-26-flow-features-be-release-ready).
- **[F]** Flow Builder provides a canvas of trigger, logic, action and data elements, plus debugging. The vendor's own release notes describe ongoing complexity (collapsible paths, mouse controls) rather than a simple form.
- **[I]** Strengths: explicit activation, retained history, debugger. Weaknesses for ATLAS: canvas-first authoring, implicit recursion/order-of-execution traps, governor limits and a very large action surface.
- **[R]** Adopt explicit activation and version history. Avoid a canvas and unbounded action surface.

### 2.2 HubSpot Workflows

- **[F]** Workflows are created from scratch, with AI, or from templates; the editor is trigger-first. Enrollment triggers can be filter-based, event-based, schedule-based or webhook-based. Re-enrollment and unenrollment are explicit settings. Turning on a workflow is a review-and-publish step. Source: HubSpot Knowledge Base, "Create workflows" (last updated 12 Nov 2026) (https://knowledge.hubspot.com/workflows/create-workflows).
- **[F]** Revision history lists changes with date, event and user, allows viewing and reverting a revision, and warns that a revert on an enabled workflow starts executing immediately. Source: HubSpot Knowledge Base, "View and revert changes to your workflow" (last updated 21 Sep 2026) (https://knowledge.hubspot.com/workflows/view-workflow-changes).
- **[I]** Strengths: legible trigger-first mental model, explicit enrollment semantics, revision history. Weaknesses: plan-gated action surface, re-enrollment edge cases, and a builder that grows into a large canvas.
- **[R]** Adopt trigger-first configuration, explicit enablement and revision visibility. Avoid webhook triggers, re-enrollment complexity and subscription-gated behaviour.

### 2.3 ServiceNow Flow Designer

- **[F]** Flow Designer models a trigger (record, schedule, application), actions, flow logic, subflows and data pills, with a test feature and run details for troubleshooting. Sources: ServiceNow Community, "Understanding ServiceNow Flow Designer: Triggers, Actions, Subflows" (https://www.servicenow.com/community/developer-articles/understanding-servicenow-flow-designer-triggers-actions-subflows/ta-p/3439672); ServiceNow product documentation (https://docs.servicenow.com/).
- **[I]** Strengths: reusable typed actions, explicit data references, execution details. Weaknesses: low-code sprawl, IntegrationHub dependencies and a platform-scale vocabulary far beyond ATLAS's first release.
- **[R]** Adopt typed action contracts, reusable steps and execution details. Avoid the integration marketplace and low-code scripting surface.

### 2.4 n8n

- **[F]** n8n autosaves edits as drafts; publishing makes a workflow live and locks production executions to the published version. Version history supports restore, unpublish and publishing another version. Source: n8n docs, "Save and publish workflows" (https://docs.n8n.io/build/understand-workflows/save-and-publish-workflows.md).
- **[F]** Executions are listed and filtered by workflow, status (Failed, Running, Success, Waiting) and start time. Failed executions can be retried either with the original workflow or the currently saved workflow; a retry resumes from saved execution state, keeps completed node results, and re-processes the failed node. Source: n8n docs, "View all executions" (https://docs.n8n.io/build/understand-workflows/understand-executions/view-all-executions.md).
- **[F]** Error workflows are configured per workflow and receive a structured payload via an Error Trigger. Source: n8n docs, "Handle errors gracefully" (https://docs.n8n.io/build/flow-logic/handle-errors-gracefully.md).
- **[I]** Strengths: clean draft/published separation, fast execution inspection and honest retry semantics. Weaknesses: freeform node canvas, arbitrary code/HTTP nodes, and retries that can repeat a partially executed node.
- **[R]** Adopt draft/publish separation, status-filtered execution list and immutable history on replay. Avoid the freeform canvas, arbitrary code and unsafe retries.

### 2.5 Cross-product problems observed

- Editors that hide what will actually run in production.
- Ambiguous "enabled/active/published" states.
- Version drift between what the user edits and what executes.
- Failure lists without step-level cause.
- Retries that repeat side effects or silently reuse old versions.
- Approval prompts that do not show the exact operation.
- Permission models that are invisible until an action fails.

ATLAS answers these with a structured editor, explicit draft/published versions, pinned instances, a step timeline, exact-operation approvals through D.6, and trustworthy terminal states.

---

## 3. First-release workflow scope

Capability 11 only, traced to AR-038–AR-045:

- Workflow definitions with draft and published states; publish creates an immutable version (AR-039).
- In-flight instances pin the version they started with (AR-039, AR-038).
- Trigger taxonomy: manual, record event, schedule, internal event (AR-040); external webhooks deferred (AR-062).
- Typed actions with validated inputs and outputs; invalid types fail before activation (AR-041).
- Supported conditions over typed values.
- Manual initiation from the UI.
- Execution history per run and per step with actor, input, output, decision and outcome (AR-045).
- Approval waits through D.6 (AR-042).
- Cancellation with boundary checks.
- Transient/permanent failure classification with capped exponential backoff and jitter (AR-043).
- Controlled retry and replay with current authorization (AR-044, T3-18).
- Dead-letter inspection and replay.
- External-side-effect uncertainty recorded as unresolved and reconciled; no exactly-once claim.
- Permission revalidation at every execution boundary.
- Append-only audit evidence (AR-073).

---

## 4. Explicit exclusions

From the authorities, not extended by this blueprint:

- AI-generated workflow drafts or AI-built workflows.
- Drag-and-drop visual workflow canvas.
- Marketplace or public workflow templates.
- External webhook triggers (AR-062 deferred).
- MCP integrations.
- Multi-agent workflow orchestration.
- Advanced environment promotion, configuration export/import.
- Unapproved integrations and any capability outside the twelve first-release capabilities.
- Live AI provider integration (AD-26 open; D.7 mock adapter only).
- Workflow invocation of agents as a phase dependency; any such link is a later explicit integration contract.
- A second identity, authorization, approval, audit or execution-state system.
- Redis, microservices or a different queue platform.

---

## 5. Workflow domain model

Workflow module owns definitions, versions, instances, step runs, trigger intake and operational history. D.6 remains the owner of approvals, exact-operation fingerprints, one-time tokens, generic execution records, outbox/inbox mechanics and reconciliation records. The Workflow module links to D.6 rows; it never re-implements them.

### Tables (proposed, Workflow-owned)

| Table | Purpose | Key constraints |
| --- | --- | --- |
| `wf_definition` | Named workflow in a tenant/workspace. | `(org, ws, name)` unique; `(org, ws, id)` unique; workspace composite FK; `enabled` flag. |
| `wf_definition_version` | Immutable published or editable draft source. | `(definition_id, version)` unique; `(org, ws, id)` unique; `state IN ('draft','published')`; checksum; published rows protected by a DB immutability trigger. |
| `wf_step` | Ordered typed step inside a version. | `(version_id, position)` unique; `(version_id, step_key)` unique; `(org, ws, id)` unique; cannot be added to a published version. |
| `wf_instance` | One run of a definition, always pinned to a version. | `(org, ws, definition_id, trigger_event_id)` unique (trigger dedup); `(org, ws, idempotency_key)` unique; status check; lease fields; composite FKs. |
| `wf_step_run` | Per-attempt step evidence: actor, input, output, decision, outcome. | `(instance_id, step_key, attempt)` unique; optional `approval_id` FK to `wf_approval`; optional `d6_execution_id` FK to `wf_execution`; composite tenant FKs. |
| `wf_instance_event` | Append-only operational transition history. | `(instance_id, sequence)` unique; `GRANT SELECT, INSERT` only. |
| `wf_schedule` | Durable schedule state per published version. | `(org, ws, definition_id)` unique; `next_run_at`; `FOR UPDATE SKIP LOCKED` dispatch. |

Trigger events are delivered through the existing D.6 `wf_outbox` (see §6), so no second outbox is created.

### Ownership boundaries

- **Workflow:** definition/version/step lifecycle, instance/step business state, trigger matching, schedule materialisation, retry classification, replay policy, operator resolution links.
- **D.6:** approval record, exact-operation fingerprint, one-time token, generic execution state for consequential steps, outbox/inbox mechanics, lease fencing, reconciliation record.
- **TrustGateway:** every authorization decision.
- **Governance/Audit:** immutable evidence.
- **Data Foundation:** tenant constraints and RLS mechanics.

---

## 6. Trigger taxonomy and delivery

| Trigger | First-release behaviour | Source |
| --- | --- | --- |
| Manual | Authenticated user with `workflow.execute` starts a workflow with typed input. | AR-040 |
| Record event | CRM record created/updated produces a durable event; matching enabled definitions create one instance each. Deletion deferred until explicitly required. | AR-040 |
| Schedule | Published version has a cron expression; a worker tick materialises due occurrences deterministically. | AR-040 |
| Internal event | Allowlisted ATLAS event names delivered through the same outbox. First mandatory member: `workflow.instance.completed` (self-contained). `agent.run.completed` is optional when D.7 is present. Recursion cap applies (AR-046 is P1 design constraint, not a first-release commitment). | AR-040, plan L306 |

**Durable delivery [R].** The CRM mutation and its `crm.record.*` outbox row commit in one transaction through the approved D.6 outbox implementation (a shared event-publication contract, not a second outbox). The Workflow trigger relay claims relevant event types with the fenced `claimOutbox` lease, matches definitions, inserts instances, and acknowledges with `markOutboxPublished`. Manual and schedule triggers insert the same shape of event (`workflow.trigger.*`) so there is one intake path.

**Deduplication.** `wf_instance` has a unique `(organization_id, workspace_id, definition_id, trigger_event_id)`. Duplicate transport delivery or a repeated relay cannot create a second instance. The event id is deterministic: record events use the outbox event id; schedule events use `schedule:<scheduleId>:<next_run_at ISO>`; manual events use a caller idempotency key.

**Exactly one instance.** AR-040's acceptance is "exactly one workflow instance starts" per trigger event *per matching definition*. A fan-out to several definitions is intentional and each pair is unique.

**Tenant context.** Trigger payloads are untrusted. Only allowlisted fields are persisted; tenant/workspace come from the outbox row and are revalidated against the definition, never from the payload.

---

## 7. Typed action catalogue

Workflow action registry, analogous to but separate from the D.7 agent tool registry. Each declaration requires: key, version, description, strict Zod input schema, output schema, required TrustGateway action, risk tier, approval requirement, handler key and idempotency behaviour.

First-release actions [R]:

| Key | Risk | Permission | Behaviour |
| --- | --- | --- | --- |
| `crm.record.lookup` | read_only | `crm.read` | Typed lookup by id or search; returns a bounded record reference. |
| `crm.record.update` | approval_required | `crm.update` | Exact patch on one record; approval bound through D.6; executed through the existing CRM service. |
| `work.task.create` | low_risk_write | `work.create` | Creates a task via the existing Work service with a stable idempotency key. |
| `work.activity.record` | low_risk_write | `work.create` | Records an activity through the existing Work service. |
| `workflow.request_approval` | approval step | `approval.request` | Creates a D.6 approval for the exact following operation. |
| `workflow.condition` | logic | none | Typed predicate over trigger/step output. |
| `workflow.stop` | terminal | none | Completes the instance with a declared outcome. |

No raw SQL, HTTP request, shell, code execution, filesystem or provider-owned tool is registerable. Inputs are normalized and validated before authorization; unexpected fields are rejected by strict schemas.

---

## 8. Definition and version lifecycle

```
Draft (editable) --publish--> Published vN (immutable) --new draft--> Draft vN+1
                                  |
                                  +--> instances pin vN forever
```

- Creating a workflow creates definition + draft v1.
- Publishing validates the complete draft (trigger, every step's input/output contracts, condition references, reachable terminal step), computes a checksum, marks the version published, and records audit.
- Published versions and their steps cannot be updated or deleted (database trigger plus no repository mutation function).
- Editing after publish creates a new draft version copied from the latest published version.
- Enabling/disabling affects new trigger intake only; running instances are unaffected.
- An instance always stores `version_id`; the engine reads steps from that version, never "latest".

---

## 9. Execution state machine

Instance statuses align with AFS F.10:

| Status | Meaning | Allowed next |
| --- | --- | --- |
| `created` | Instance persisted from pinned version. | `running`, `cancelled`, `failed` |
| `running` | A step is executing under revalidation. | `waiting`, `retrying`, `completed`, `failed`, `dead_letter`, `unresolved`, `cancel_requested` |
| `waiting` | Approval or event wait; instance quiesced. | `running` (authorised resume), `cancelled`, `failed`, `unresolved` |
| `retrying` | Transient failure awaiting backoff. | `running`, `failed`, `dead_letter`, `cancel_requested` |
| `cancel_requested` | Cancellation boundary set. | `cancelled`, `completed`, `failed`, `unresolved` |
| `completed` | Terminal success. | none |
| `cancelled` | Terminal cancellation. | none |
| `failed` | Terminal classified failure. | none (controlled replay creates a new instance) |
| `dead_letter` | Terminal exhausted/permanent failure retained for inspection. | none (controlled replay creates a new instance) |
| `unresolved` | External outcome uncertain; reconciliation required. | none until reconciled; then a new or linked resolution |

Step statuses: `pending`, `running`, `waiting_approval`, `completed`, `failed`, `retrying`, `skipped`, `cancelled`, `dead_letter`, `unknown`.

Transitions are validated server-side and persisted with an append-only `wf_instance_event` row in the same transaction. Workers claim instances with `FOR UPDATE SKIP LOCKED`, a unique `lease_token` and `lease_expires_at`; a superseded worker cannot mutate state (same fencing discipline proven in D.6).

---

## 10. Retry and failure policy

Classification:

- **Transient:** serialization/deadlock, connection reset, lock timeout, provider/transport 5xx, timeouts where the operation is idempotent.
- **Permanent:** validation, permission denied, not found, conflict, malformed definition, unsupported action.
- **Unknown:** an external side effect may have occurred without a confirmed result. Never auto-retried. Marked `unresolved`, linked reconciliation record, human follow-up.

Backoff [R]: capped exponential with full jitter, `delay = random(0, min(cap, base × 2^(attempt−1)))`, following the AWS Builders' Library guidance that jitter prevents synchronized retry storms (https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter).

Proposed internal defaults pending AD-15 (see §24): 5 total attempts, base 1 s, cap 60 s. These are configurable engineering defaults, not product promises.

Retries reuse the same step idempotency key. A retry never re-runs a completed step and never re-executes a step whose external effect is uncertain.

---

## 11. Approval integration with D.6

1. The approval step builds the exact `OperationIntent` from the pinned version, step key, normalized action parameters, target resource id/version and workflow/version/step identifiers inside the normalized parameters.
2. `DurableService.requestApproval` creates the approval (server-owned principal, tenant, workspace, expiry and binding reference).
3. The instance enters `waiting` and the step run stores `approval_id`; no mutation occurs.
4. S-16/S-19 shows the exact operation, fingerprint, target, workflow identity/version, step, requesting principal, authorization reference and expiry.
5. An authorised approver decides through D.6; the decision is one-time and audited.
6. Resume revalidates current permission for the requesting principal, checks approval `approved` and unconsumed, rebuilds the exact operation from stored state, and compares the fingerprint. Any material change (parameter, resource version, workflow version, step, tenant/workspace) blocks admission and marks the approval unusable.
7. `DurableService.initiateExecution` consumes the one-time token and creates the D.6 execution; the action executes; the D.6 execution completes or fails.
8. Replay, duplicate resume and changed operations are rejected by D.6 idempotency and token rules.

No workflow-owned approval table, token or fingerprint exists.

---

## 12. Worker and pg-boss responsibilities

**pg-boss [R]:**
- Owns its internal schema and migrations (T3-15).
- Queue `atlas.workflow.instance` carries only `{ instanceId, organizationId, workspaceId, attempt }`.
- Deterministic job id `workflow-instance:<instanceId>:<attempt>` suppresses duplicate publication.
- Provides at-least-once delivery, backoff, DLQ and OTel hooks; it is never business truth.

**ATLAS worker [R]:**
- Re-establishes tenant context per unit of work from the job envelope.
- Records delivery in the existing D.6 inbox (`consumer = 'workflow.engine'`, `event_id = job id`) for deduplication.
- Loads authoritative instance state; ignores jobs that request an illegal transition.
- Executes one bounded slice, persists step/instance results, then acknowledges.
- Handles `PgBoss.on('error')`, PostgreSQL `57P01`/reset, graceful shutdown and deterministic pool close.
- Running instances whose lease expires are recovered to `unresolved` when a step may have had an external effect, otherwise reclaimed safely.

Queue state is never displayed in the product.

---

## 13. Database ownership and migrations

Workflow owns `wf_*` workflow tables (namespaced to avoid confusion with D.6 `wf_approval`/`wf_execution`; final prefix to be chosen in implementation, e.g. `workflow_definition`). D.6 keeps its tables. pg-boss owns its schema.

Proposed forward-only migration `20261211000000_workflow_platform.mjs`:

- Create definition/version/step/instance/step-run/event/schedule tables.
- Composite workspace FKs and `(org, ws, id)` unique keys.
- `ENABLE` and `FORCE ROW LEVEL SECURITY` with the established transaction-local tenant policy.
- Grants to `atlas_app`: full CRUD on mutable tables; `SELECT, INSERT` only on history tables.
- Immutability triggers for published versions and steps.
- Indexes for list, trigger dedup, claim, schedule due, and execution history.
- No modification of earlier migrations.

---

## 14. API contracts and endpoint proposal

All under `/v1`, authenticated, authorised, tenant-scoped. OpenAPI updated.

| Method | Path | Action |
| --- | --- | --- |
| GET | `/workflows` | `workflow.read` |
| POST | `/workflows` | `workflow.create` |
| GET | `/workflows/:id` | `workflow.read` |
| PATCH | `/workflows/:id` | `workflow.create` (draft metadata) |
| POST | `/workflows/:id/versions` | `workflow.create` (new draft) |
| POST | `/workflows/:id/versions/:versionId/publish` | `workflow.publish` |
| POST | `/workflows/:id/enable` \| `/disable` | `workflow.publish` |
| POST | `/workflows/:id/run` | `workflow.execute` |
| GET | `/workflows/executions` | `workflow.read` |
| GET | `/workflows/executions/:id` | `workflow.read` |
| POST | `/workflows/executions/:id/cancel` | `workflow.cancel` |
| POST | `/workflows/executions/:id/replay` | `workflow.replay` |
| POST | `/workflows/executions/:id/reconcile` | `workflow.replay` |
| GET | `/workflows/actions` | `workflow.read` |

Request schemas are strict. Clients never supply principal, tenant, workspace, version state, status, fingerprint, approval token or execution id. Worker operations are service methods in the worker process, not browser routes.

---

## 15. Frontend route and component proposal

| Route | Screen |
| --- | --- |
| `/workflows` | S-18 list, filters, recent executions |
| `/workflows/new` | Structured create form |
| `/workflows/:id` | Definition detail, versions, executions |
| `/workflows/:id/edit` | Draft editor (§ visual design) |
| `/workflows/executions` | Execution list |
| `/workflows/executions/:id` | S-19 detail with timeline and approval panel |

Components in `apps/web/src/workflow-pages.tsx`: `WorkflowListPage`, `WorkflowCreatePage`, `WorkflowDetailPage`, `WorkflowEditorPage`, `WorkflowExecutionPage`, `WorkflowExecutionListPage`, `TriggerEditor`, `StepEditor`, `PublishReview`, `ExecutionTimeline`, `ApprovalPanel`, `StatusBadge`.

Navigation: one "Workflows" area gated by `workflow.read` in `routes/me.ts`. Shell, tokens and shared primitives are reused. No canvas component.

---

## 16. TrustGateway and tenant isolation

New actions [R]:

- `workflow.read`, `workflow.create`, `workflow.publish`, `workflow.execute`, `workflow.cancel`, `workflow.replay` for humans.
- `workflow.manage` for the worker service identity only (restricted allowlist), covering instance claim/transition and replay internals.

Grants [R]: owner all; admin read/create/publish/execute/cancel/replay; member read/execute; worker only `workflow.manage` plus existing execution/durable capabilities. All remain subject to explicit deny and workspace scope; `workflow.*` actions are workspace-specific.

Execution-time revalidation: the requesting principal's current role, membership, workspace access and deny rules are checked at instance start and before every step with a consequential effect or approval admission. The worker never receives ambient authority; each step gets a scoped decision.

Tenant context is transaction-local and re-established from the job envelope; job payload cannot widen it. Cross-tenant and cross-workspace reads/writes are denied by application predicates plus forced RLS. Denials are opaque to the caller and detailed only in protected audit.

---

## 17. Audit and telemetry

**Audit (append-only, `audit_event`):** workflow created, version created, published, enabled/disabled, instance started, step authorised/denied/completed/failed, approval requested/decided (through D.6), instance completed/failed/cancelled/unresolved, replayed, reconciled. Each event carries tenant, workspace, actor, action, resource, correlation id, decision reference and safe detail.

**Operational history:** `wf_instance_event`, `wf_step_run` (inputs/outputs/decisions/actor).

**Telemetry:** structured logs and OTel metrics for enqueue, claim, attempt, retry, DLQ, reconnect, replay and schedule lag; tenant/instance correlated; no secrets or protected field values. The OTel exporter/backend remains a D.9/D.10 decision.

---

## 18. Security and threat considerations

- Untrusted trigger payloads, manual inputs, and step outputs: strict schemas, no dynamic tool/action resolution from data.
- Prompt-style injection in payloads cannot introduce an action; the action set is pinned in the version.
- Forged ids: version, instance, step, approval and execution ids are validated against tenant/workspace by composite FKs and predicates.
- Approval replay and changed operation: D.6 token + fingerprint; revalidation at admission.
- Permission revocation: rechecked before each consequential step; denial audited.
- Worker compromise: scoped worker identity, fenced leases, no browser-reachable worker routes.
- Duplicate delivery: inbox dedup + instance unique keys + stable step idempotency.
- External uncertainty: unresolved state; no fake success; no automatic re-execution.
- Recursion: cap on chained internal-event instances (configurable; AR-046 P1 design constraint).
- Data exposure: execution detail respects workflow.read and related record permissions; no pg-boss internals; traces store references and safe summaries.
- RLS bypass: runtime role remains non-owner, non-superuser, `NOBYPASSRLS`; tests assert forced RLS.

---

## 19. Test strategy

**Unit:** canonical definition checksum, schema validation, trigger matching and dedup keys, condition evaluation, backoff with injected RNG, transition table, replay eligibility, redaction.

**Hosted PostgreSQL integration:**
- Definition CRUD, publish immutability, version list.
- Version pin: publish v2 while v1 instance waits; v1 completes on v1 (AR-039).
- One instance per trigger event per definition; duplicate delivery no-op.
- Manual/schedule/internal trigger materialisation.
- Approval wait and authorised resume; approval replay; changed operation invalidation; revocation after approval blocks.
- Step history actor/input/output/outcome (AR-045).
- Transient retry with backoff; permanent classification; dead letter; controlled replay creates a linked new instance with immutable original.
- Cancellation before/while running; no further external call.
- Forced restart: instance resumes at the wait with no repeated step (AR-038).
- Duplicate step replay creates no duplicate business effect (AR-044).
- Worker lease expiry reclaim; stale worker fenced.
- Unknown external outcome → unresolved + reconciliation; no auto-retry.
- Cross-tenant/cross-workspace denial; explicit deny; RLS/role assertions.
- Schedule tick dedup.

**Adversarial:** forged tenant/version/principal, unregistered action, malformed typed input, injection-like payload, approval fingerprint change, replay without permission.

**Regression:** D.1–D.7 suites unchanged and green.

---

## 20. CI and hosted PostgreSQL verification

Continue using `.github/workflows/d2-postgres-verification.yml` (ephemeral PostgreSQL 18 service container, migrations via node-pg-migrate, `npm run test:db`, cleanup). Extend `apps/api/src/integration.test.ts` (or a workflow integration test included by `test:db`). No local PostgreSQL or Docker. `npm run check` is required before every push. Final acceptance requires the hosted workflow passing on the exact final commit.

---

## 21. Migration and recovery strategy

- Forward-only; never edit an applied migration.
- Additive tables/indexes/triggers only; existing data untouched.
- Down migration is for disposable environments only.
- Restore strategy prefers a new compensating forward migration; destructive failure uses a verified backup (RPO/RTO remain AD-15).
- Worker crash: persisted instance state is authoritative; lease reclaim; uncertain step → unresolved.
- Database restart: instances resume from state; inbox/outbox prevent duplicate effects.
- Dead letter: retained, inspectable, replayable only with current authority.
- No queue-state reconstruction of business history.

---

## 22. Dependency-aware implementation sequence

Each slice is vertical: database, service, authorization, audit, API, UI where relevant, unit tests, hosted PostgreSQL tests, acceptance evidence.

| # | Slice | Backend | DB | Auth | Audit | UI | Tests/evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Definition registry and versions | repository/service for create/list/get, draft copy, publish | definition, version, step tables + RLS + immutability triggers | `workflow.read/create/publish` | created, version.created, published | S-18 list, detail, version history | CRUD, immutability, cross-tenant |
| 2 | Structured editor and typed action catalogue | action registry, validation, checksum | steps persist | publish permission | publish/reject | Editor with steps, conditions, validation, publish review | Schema rejection, invalid publish |
| 3 | Manual initiation and instance history | instance create, pin version, step-run history skeleton | instance, step_run, instance_event | `workflow.execute` | instance.started | Start action, S-19 skeleton | Pin version, history fields |
| 4 | Step executor with deterministic actions | engine loop, conditions, lookup/task/activity handlers, cancellation boundary | step results | per-action TrustGateway decisions | step.completed/failed, cancelled | Timeline, cancel | AR-041, AR-045, cancellation |
| 5 | Approval wait and resume | approval step → D.6 request; resume → D.6 consume + execute | approval/d6 execution links | approval.* and workflow.execute | approval via D.6, resume | Approval panel with exact operation | AR-042, replay, change invalidation, revocation |
| 6 | Retry classification, backoff, dead letter, replay | classifier, attempt scheduler, DLQ, controlled replay | attempts, failure class, replay link | `workflow.replay` | retrying, dead_letter, replayed | Failure detail, replay action | AR-043/044, fault injection |
| 7 | Trigger intake: record, schedule, internal | outbox event contract, relay, schedule ticker, dedup | schedule table; outbox reuse | `workflow.manage` worker | instance.started with trigger | Trigger config, execution source | AR-040, exactly-one, dedup |
| 8 | pg-boss worker and crash recovery | queue registration, inbox dedup, lease reclaim, error handling, shutdown | inbox reuse | worker identity | recovered | none | Forced restart, duplicate delivery, stale lease |
| 9 | Unresolved external outcome and reconciliation | unresolved path, D.6 reconciliation link, operator resolve | reconciliation link | `workflow.replay` | unresolved/reconciled | Unresolved state and action | No auto-retry, human resolution |
| 10 | Dashboard and activity context | execution read model; no fake activities | none | permission-filtered | none | Dashboard outcomes, activity context | Visibility filtering |
| 11 | Hardening and evidence | adversarial tests, docs, RLS assertions | none | deny tests | completeness | state gallery | Full regression + hosted CI |

D.8 exit gate: all AR-038–AR-045 acceptance evidence passes, duplicate delivery cannot duplicate a business effect, versions remain pinned, authorization is revalidated, uncertainty is never reported as success, D.6 is reused, and the hosted workflow passes on the final commit.

---

## 23. Acceptance criteria

| ID | Criterion | Evidence |
| --- | --- | --- |
| AR-038 | Instance survives process termination/restart at an approval wait with no repeated step. | Forced-restart hosted test. |
| AR-039 | Publishing v2 mid-run leaves the v1 instance on v1. | Version-pin hosted test. |
| AR-040 | Each trigger type starts exactly one instance per matching definition. | Trigger tests + dedup test. |
| AR-041 | Invalid typed input fails before activation. | Publish validation unit/integration test. |
| AR-042 | Approval wait resumes only after an authorised decision. | Approval hosted test. |
| AR-043 | Transient retries succeed with backoff; permanent failure classified and preserved. | Fault-injection hosted test. |
| AR-044 | Replayed step creates no duplicate record. | Duplicate-delivery hosted test. |
| AR-045 | Each step shows actor, input, output and outcome. | History assertion. |
| AR-073 | Audit is append-only. | Existing security test + workflow audit assertions. |
| NFR-03 | Untrusted inputs cannot alter action set or authority. | Adversarial tests. |
| D.8 gate | pg-boss never mutates workflow truth; D.6 not duplicated. | Architecture assertions and code review evidence. |

---

## 24. Remaining decisions and owners

| Decision | Why it matters | Recommended value | Owner / status |
| --- | --- | --- | --- |
| Retry count | Bounds retries and DLQ | 5 total attempts, configurable | AD-15 product decision; internal default pending |
| Backoff base/cap/jitter | Prevents retry storms | 1 s base, 60 s cap, full jitter | Engineering default; AD-15 if product-visible |
| Step timeout / job expiry | Frees stuck workers | 300 s lease, pg-boss expiry per queue policy | Engineering default pending AD-15 |
| Approval expiry | Stale approval reuse | Consume D.6 value; do not invent | AD-15 product decision |
| Schedule minimum interval | Prevents overload | 5 minutes minimum, configurable | Engineering default pending product input |
| Schedule timezone | User expectation | Server UTC provisionally, as in D.5 | Product decision |
| Execution history retention | Storage/legal | Retain indefinitely in first release | AD-15 / NFR-05 |
| Recursion cap | Chained-event loops | Small configurable cap (e.g. 5) | AR-046 P1 design constraint; value open |
| Max steps per definition | Bounds runs | 25 | Engineering bound |
| Internal event allowlist | Stable taxonomy | `workflow.instance.completed` mandatory; `agent.run.completed` optional | Product-confirmable |
| Replay scope | Safety | Failed/dead-letter/unresolved only, same pinned version, current authority, new linked instance | Secure replay defaults T3-18 |
| Production pooling | AD-10 | Deferred | D.9/D.10 |
| Backup/RPO/RTO | AD-15 | Deferred | D.9/D.10 |
| OTel exporter/backend | T3-11 | Deferred | D.9/D.10 |
| Coverage threshold | NFR-01 | Deferred | Product decision |
| Secrets adapter | Deployment | Deferred | D.9/D.10 |

No D.8 decision depends on an unrelated D.9/D.10 item.

---

## 25. Cross-references

- Product: `docs/product/ATLAS_PRODUCT_REQUIREMENTS_DOCUMENT.md` (§E.11, §H, AR-038–AR-045, AR-073), `docs/product/ATLAS_APPLICATION_FLOW_SPECIFICATION.md` (D.16, D.17, S-18, S-19, S-16, §H), `docs/product/PRODUCT_DECISIONS.md` (PD-02, PD-07, PD-08, PD-10), `docs/product/ATLAS_IMPLEMENTATION_PLAN.md` (D.8), `docs/product/PRD_OPEN_PRODUCT_DECISIONS.md`.
- Architecture: `docs/architecture/ARCHITECTURE_DECISIONS_REGISTER.md` (AD-03, AD-04, AD-09, AD-10, AD-13, AD-15, AD-26), `docs/architecture/PHASE_3_5_TECHNOLOGY_DECISIONS.md` (T3-02, T3-04, T3-14, T3-15, T3-18, T3-20, secure replay defaults, pg-boss operational requirements), `docs/architecture/WORKFLOW_ENGINE_EVALUATION.md`, `docs/architecture/ATLAS_ARCHITECTURE_BLUEPRINT.md` (§6.3–6.4, §7.3, §8), `docs/architecture/DOMAIN_BOUNDARIES.md`, `docs/architecture/ARCHITECTURE_COMPONENT_CATALOG.md`, `docs/architecture/ARCHITECTURE_FLOWS.md`.
- Prior phases: `docs/product/D6_IMPLEMENTATION_REPORT.md`, `docs/product/D7_IMPLEMENTATION_REPORT.md`.
- Design: `docs/design/D8_WORKFLOW_VISUAL_DESIGN.md`, `docs/design/assets/d8/`.
