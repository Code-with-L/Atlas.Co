# ATLAS — Implementation Plan

**Version:** 1.0  
**Status:** Authoritative engineering implementation programme. This plan does **not** authorise implementation to begin.  
**Date:** 03 Dec 2026  
**Product authority:** PRD v1.1, Application Flow Specification v1.0, Brand & Design Brief v1.0, PRODUCT_DECISIONS PD-01–PD-10.  
**Architecture authority:** Approved blueprint Revision 2, AD-01–AD-08 principles, Phase 3.5 technology decisions and the architecture component/domain/flow documents.  
**Document type:** Dependency-aware programme for the first usable web release.

---

## A. Document control and planning authority

### A.1 Purpose

This plan translates accepted product, flow, design and architecture decisions into an executable engineering sequence. It tells the team what to build, in what order, why that order is necessary, what each phase must deliver, what must be tested and what gates must be passed before proceeding.

It is a planning document only. It does not create application code, schemas, migrations, packages, CI workflows, infrastructure or provider configuration.

### A.2 Audience

- Engineering leads and implementation planners.
- Product lead and product reviewers.
- Architecture, security, QA, operations and design reviewers.
- Future workstream owners.

### A.3 Authoritative sources inspected

| Source                                                        | Role                                                                    |
| ------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `docs/product/ATLAS_PRODUCT_REQUIREMENTS_DOCUMENT.md` v1.1    | Product authority; 12 capabilities, AR/NFR traceability and acceptance. |
| `docs/product/ATLAS_APPLICATION_FLOW_SPECIFICATION.md` v1.0   | Approved journeys, screens, states and interaction behaviour.           |
| `docs/product/ATLAS_BRAND_AND_DESIGN_BRIEF.md` v1.0           | Brand, tokens, responsive and accessibility design standards.           |
| `docs/product/PRODUCT_DECISIONS.md`                           | PD-01–PD-10, including PD-09 and PD-10.                                 |
| `docs/product/REQUIREMENT_TRACEABILITY_MATRIX.md`             | AT-R01–AT-R100 dispositions and unavailable-source record.              |
| `docs/architecture/ATLAS_ARCHITECTURE_BLUEPRINT.md`           | Approved architecture baseline and module ownership.                    |
| `docs/architecture/ARCHITECTURE_COMPONENT_CATALOG.md`         | Component responsibilities and forbidden dependencies.                  |
| `docs/architecture/DOMAIN_BOUNDARIES.md`                      | Nine bounded modules and internal contract rules.                       |
| `docs/architecture/ARCHITECTURE_FLOWS.md`                     | Trust, agent, workflow, tenant and audit flows.                         |
| `docs/architecture/ARCHITECTURE_TRACEABILITY_MATRIX.md`       | Architecture requirement coverage and technology closure.               |
| `docs/architecture/ARCHITECTURE_DECISIONS_REGISTER.md`        | AD-01–AD-28 status.                                                     |
| `docs/architecture/INITIAL_TECHNOLOGY_STACK.md`               | Approved technology direction.                                          |
| `docs/architecture/PHASE_3_5_TECHNOLOGY_DECISIONS.md`         | Selection rationale and remaining technical decisions.                  |
| `docs/architecture/IMPLEMENTATION_READINESS_ASSESSMENT.md`    | Readiness gates and open conditions.                                    |
| `docs/architecture/PHASE_3_OPEN_DECISIONS.md`                 | Active open-decision register.                                          |
| Relevant AD dossiers and Phase 3.2/3.3/3.4 validation reports | Supporting evidence for database, workflow and provider gates.          |

All listed paths existed and were inspected. No substitute path was required.

### A.4 Planning assumptions

- No implementation has begun.
- No team capacity or calendar deadline is assumed.
- Relative sizing uses S / M / L only where useful; no dates or invented velocity.
- Product scope is the 12 capabilities in PD-07.
- The repository is the source of truth for what exists; research validation dependencies are not application dependencies.
- Requirements with P1, P2 or Future priority are not promoted by this plan.
- No unresolved provider, package or numeric value is silently chosen.
- Evidence is required at every gate; a report saying “done” is not evidence.

### A.5 Scope and exclusions

This plan covers the first web release only. Explicit exclusions are listed in §N.

### A.6 Conflict rules

1. PD-01–PD-10 and PRD v1.1 govern product meaning.
2. Application Flow Specification governs journeys and interaction states.
3. Brand & Design Brief governs visual and accessibility design.
4. Architecture documents govern ownership, trust, data and workflow boundaries.
5. Phase 3.5 supersedes historical “technology undecided” statements.
6. PD-09 and PD-10 supersede former open task/activity and dashboard-metric questions.
7. If a genuine source conflict remains, it enters §J as a gate; implementers must not choose silently.

---

## B. Current repository and readiness baseline

### B.1 Repository structure

Inspected repository root contains:

- `docs/` — authoritative product, architecture, research and validation documentation.
- `validation/` — disposable research/validation harnesses, scripts and stored results.
- `ATLAS_Research_Review_Package.docx`
- `ATLAS_Research_Review_Package.pdf`

There is no `.git` directory.

### B.2 Application code and scaffold

| Item                                     | Status      |
| ---------------------------------------- | ----------- |
| Application source code                  | None found. |
| Frontend scaffold                        | None found. |
| Backend scaffold                         | None found. |
| Root `package.json` / manifest           | None found. |
| TypeScript config                        | None found. |
| Vite config                              | None found. |
| Application CSS / design tokens          | None found. |
| Application UI components                | None found. |
| Application test suite                   | None found. |
| Application database schema or migration | None found. |
| Application deployment config            | None found. |
| Application infrastructure definition    | None found. |

### B.3 Validation-only artifacts

Found under `validation/`:

- Phase 3.2/3.3 package manifests and installed node modules for disposable validation harnesses.
- Disposable PostgreSQL harness scripts, dumps and result JSON files.
- Phase 3.4 harness scripts and result files.
- PgBouncer and RLS test artifacts.

These are research evidence and reproducible experiments. They are **not** production application code, frontend dependencies, application schemas or infrastructure definitions. They may inform test patterns and reliability acceptance but must not be copied into the application as a scaffold.

### B.4 What can be reused

- Requirement IDs and acceptance criteria from the PRD/source inventory.
- Journey and screen inventory from the Application Flow Specification.
- Brand tokens and design standards from the Brand & Design Brief.
- Architecture module and ownership model.
- Validated transport and database evidence.
- Test-pattern ideas from validation harnesses.
- Disposable environment setup knowledge, subject to security review.

### B.5 Readiness verdict

Phase 3.5 verdict was **READY WITH EXPLICIT CONDITIONS**. The conditions in §J must be scheduled into the correct phase. No product-level blocker prevents planning, but several implementation-choice decisions are required before specific workstreams can start.

---

## C. Implementation strategy

### C.1 Modular monolith first

The initial delivery structure is a modular monolith because:

- The 12 capabilities share identity, tenancy, authorization, audit and workflow foundations.
- Splitting services early would duplicate trust and data ownership.
- AD-01 requires one deployable unit with enforced internal boundaries.
- One versioned release with application and worker roles is sufficient for first release.

Microservices, separate workflow services, separate search services and second clients are not introduced.

### C.2 Trust and tenant foundations first

Backend identity, organization context, tenant scoping, explicit-deny authorization and audit must precede business features because every later capability depends on them. A record, task, agent action or workflow step created without these controls would be invalid by design.

### C.3 Shared experience foundation before detailed screens

The application shell, navigation, design tokens and shared interaction states must precede detailed screens. Otherwise each capability would reinvent loading, empty, error, permission and responsive behaviour.

### C.4 Agents and workflows build on governance

Agent and workflow implementations require:

- Named identities and scoped principals.
- Trust gateway decisions.
- Tool authorization.
- Append-only audit.
- Durable execution state.
- Idempotency and outbox/inbox patterns.
- Execution-time authorization revalidation.

They must not be built as isolated “AI features” or queue wrappers.

### C.5 Vertical slices over disconnected infrastructure

The programme should deliver working end-to-end slices. Each slice connects a user journey, screen/interaction, backend operation, data ownership, authorization, audit evidence and tests. Early phases build foundations; later phases expose visible product value continuously.

### C.6 Balance correctness and visible progress

The plan avoids two failures:

- Spending the entire early programme on abstractions with no usable product.
- Delivering screens that are disconnected from real persistence, authorization and audit.

---

## D. Phase and milestone roadmap

Relative sizing: S / M / L planning labels only; no calendar estimates.

### D.0 Phase 0 — Pre-implementation closure

- **Objective:** Close only decisions genuinely needed to begin repository and application foundation work; map every other decision to its dependent phase.
- **Relative size:** S.
- **Prerequisites:** This plan accepted for planning.
- **Workstreams:** Repository policy, package-manager policy, standards baseline, minimum scaffold policy, CI/quality conventions, decision-owner mapping.
- **Deliverables:** Repository and package-manager policy; confirmation of already-approved TypeScript/Node, Express, Vite/React, PostgreSQL and pg-boss direction; baseline coding, security and testing standards; minimum backend/frontend scaffold dependencies; CI and quality-control conventions; decision-owner map; phase gates; test-plan skeleton.
- **Capabilities:** All indirectly.
- **AR IDs:** AR-080, NFR-01 planning foundation.
- **Architecture modules:** Governance, Experience, Platform Core.
- **Dependencies:** Only §J items scoped to pre-implementation foundation.
- **Acceptance criteria:** D.0 decisions are closed; every other open decision has owner, dependent phase, blocking scope and evidence requirement; no provider or numeric value is silently selected; useful foundation work can begin without feature-specific library, provider or AD-15 decisions.
- **Tests/evidence:** Repository/package policy record; confirmed stack record; standards review; CI convention review; decision-owner map review.
- **Exit gate:** Application foundation may begin. Frontend support libraries, backend supporting packages, migration runner, concrete OIDC product, AI provider, AD-15 values, PgBouncer production policy, external-side-effect constraints, coverage percentage and backup targets remain gated per §J.
- **Risks/failure conditions:** Over-closing unrelated product decisions; under-closing decisions needed by D.1; selecting a provider, migration runner or numeric value to appear complete.

### D.1 Phase 1 — Repository and application foundation

- **Objective:** Establish production repository structure, quality controls and one versioned artefact direction.
- **Relative size:** M.
- **Prerequisites:** D.0 exit.
- **Workstreams:** Repo/tooling, backend foundation, frontend foundation, database/migration discipline, CI/quality controls.
- **Deliverables:** Application source structure; TypeScript build configuration; REST/OpenAPI conventions; error model; environment configuration pattern; migration ledger convention; baseline CI checks; coding standards. Minimum scaffold dependencies are selected within their own workstreams.
- **Capabilities:** Enabling foundation; no new user-facing capability.
- **AR IDs:** AR-023, AR-027, AR-061, AR-063, AR-080, NFR-01, NFR-06.
- **Architecture modules:** Platform Core, Data Foundation, API boundary, Experience, Governance.
- **Dependencies:** D.0 repository/standards decisions. Migration runner is not required until the first application schema migration; frontend support libraries are selected in the frontend workstream before use; backend supporting packages are selected in the backend workstream before use.
- **Acceptance criteria:** One artefact can be built in application and worker roles; no application code bypasses agreed boundaries; migration ledger convention is defined without selecting a runner; errors are centralized; no unresolved provider or numeric value is selected.
- **Tests/evidence:** Build evidence, module-boundary check, OpenAPI skeleton validation, migration ledger convention check, CI baseline report.
- **Exit gate:** Foundation is reviewable and does not contain business features.
- **Risks/failure conditions:** Creating a second product/service; copying validation dependencies as app packages; selecting a migration runner or provider too early.

### D.2 Phase 2 — Identity, organisation and tenant foundation

- **Objective:** Deliver authentication, organisation root, workspace context, tenant isolation, authorization and audit foundations.
- **Relative size:** L.
- **Prerequisites:** D.1; OIDC product decision gate for identity integration.
- **Workstreams:** Identity/auth, tenant context, trust gateway, authorization, audit, API request context, frontend auth/session shell.
- **Deliverables:** OIDC integration boundary; organisation/workspace model; principal mapping; transaction-local tenant context; layered policy evaluation with explicit deny; opaque denial responses; append-only audit sink; sign-in/sign-out/session-expiry flows.
- **Capabilities:** 1 Organisation registration, 2 Authentication, 3 Workspace, 4 Teams and permissions (foundational portion), 12 Audit history foundation.
- **AR IDs:** AR-001, AR-002, AR-004, AR-006–AR-013, AR-027, AR-028, AR-037, AR-073, AR-074, AR-078, AR-080, AR-082, NFR-02, NFR-04, NFR-05.
- **Architecture modules:** Platform Core, Trust Gateway, Governance, API boundary, Experience.
- **Dependencies:** Concrete OIDC product for integration; tenant integrity design; non-privileged DB role.
- **Acceptance criteria:** Cross-tenant access fails on all surfaces; missing context fails closed; explicit deny overrides grants; credentials are not in source/config; audit records authentication and mutations; workspace scope is enforced.
- **Tests/evidence:** Cross-tenant negative suite; policy grant/deny test; session/revocation test; credential scan; audit append-only test.
- **Exit gate:** Trusted execution context and tenant isolation are proven before tenant-owned business records.
- **Risks/failure conditions:** Custom IAM; session-level tenant state; privileged DB role; policy logic in UI.

### D.3 Phase 3 — Shared experience foundation

- **Objective:** Establish the application shell, navigation, design tokens and shared states.
- **Relative size:** M.
- **Prerequisites:** D.1; design tokens selected from brief; D.2 for authenticated shell.
- **Workstreams:** Frontend shell, design system, routing, API client, accessibility, responsive behaviour.
- **Deliverables:** White sidebar, ivory workspace, context control, account controls, Geist Sans hierarchy, token layer, shared buttons/inputs/cards/tables/dialogs/feedback, loading/empty/error/denied states, 1440px/390px responsive checks.
- **Capabilities:** Shared shell enabling all user-facing capabilities.
- **AR IDs:** AR-028, AR-032–AR-037, AR-061, AR-063, NFR-08.
- **Architecture modules:** Experience only; uses versioned API.
- **Dependencies:** Frontend support-library decisions made in the frontend workstream before use; PRD/AFS/Brand authorities.
- **Acceptance criteria:** Shared states work on every shell surface; token snapshots pass; navigation reflects permissions; no client-side authorization authority.
- **Tests/evidence:** Component tests, token snapshots, responsive tests, accessibility checks, navigation tests.
- **Exit gate:** Screens can be added without redefining shell behaviour.
- **Risks/failure conditions:** Multiple component libraries; uninspected third-party templates; visual drift from BizLink direction.

### D.4 Phase 4 — Core CRM foundation

- **Objective:** Deliver typed customer/company records, leads, opportunities and pipeline behaviour on the shared foundation.
- **Relative size:** L.
- **Prerequisites:** D.2 and D.3.
- **Workstreams:** Data Foundation mechanisms, CRM & Sales business truth, typed fields, associations, lists/views, CRM screens.
- **Deliverables:** Customer/company records; shared identity across modules; labelled typed associations; lead records; Opportunity canonical records; pipeline stage/list behaviour; filtered views vs managed lists; related-record navigation.
- **Capabilities:** 5 Customer and company records, 6 Leads and opportunities, 7 Pipelines.
- **AR IDs:** AR-017–AR-022, AR-026 design constraint only, AR-033 P1 design constraint only, AR-073, NFR-02.
- **Architecture modules:** Data Foundation, CRM & Sales, Experience, Governance.
- **Dependencies:** Tenant integrity, trust gateway, shared components; migration runner selected before the first application schema migration.
- **Acceptance criteria:** Wrong types rejected; invalid fields leave records unchanged; shared record ID across modules; list-only attributes do not modify masters; unauthorized records never exposed; no separate Deal entity.
- **Tests/evidence:** Type validation tests, shared-record integration tests, association tests, managed-list/filtered-view tests, cross-tenant tests.
- **Exit gate:** CRM truth is functional and persistent before dependent capabilities.
- **Risks/failure conditions:** Universal EAV business model; duplicate masters; separate Deal entity; full-text search infrastructure.

### D.5 Phase 5 — Activities, tasks and dashboard

- **Objective:** Deliver PD-09 minimum tasks/activities and PD-10 dashboard end-to-end.
- **Relative size:** M.
- **Prerequisites:** D.4.
- **Workstreams:** Work Management, dashboard view, frontend record/task/activity screens, audit evidence.
- **Deliverables:** Task create/view/edit/complete; required title; optional description/assignee/due date/related record; Open/Completed status; derived overdue state; manual notes/calls/meetings/logged email activities; chronological record context; four dashboard areas.
- **Capabilities:** 8 Activities and tasks, 9 Dashboard.
- **AR IDs:** AR-024 P1 source preserved, AR-032, AR-036 P1 not promoted, AR-045 dependency, AR-073, PD-09, PD-10.
- **Architecture modules:** Work Management, Experience, Governance, Data Foundation contracts.
- **Dependencies:** CRM records for associations; dashboard permission-aware queries.
- **Acceptance criteria:** PD-09 task rules pass; email is logged not sent; activity history not represented as audit; dashboard values live and permission-filtered; empty states accurate; no hardcoded metrics.
- **Tests/evidence:** Task CRUD/status tests, overdue derivation test, activity chronology test, dashboard seeded-record test, empty-state test, permission-negative test.
- **Exit gate:** Visible business value exists with persistence, permissions and audit.
- **Risks/failure conditions:** Promoting AR-024/AR-036 to P0; notifications/reminders; invented dashboard metrics.

### D.6 Phase 6 — Durable approval and execution foundation

- **Objective:** Establish the minimum ATLAS-owned durable approval-wait and execution primitives required by agent execution, before agent runtime and full workflow work.
- **Relative size:** M.
- **Prerequisites:** D.2 and D.4.
- **Workstreams:** Workflow primitives, Governance, Trust Gateway, Data Foundation contracts, execution-state contracts.
- **Deliverables:** Persisted approval state; exact-operation fingerprint contract; one-time approval tokens; expiry handling; replay protection; stable idempotency controls; execution-time authorization revalidation; safe resume behaviour; necessary outbox/inbox contracts; durable execution-state contracts.
- **Capabilities:** Technical foundation only; not a new user-facing workflow capability.
- **AR IDs:** AR-039, AR-042, AR-043, AR-044, AR-045, AR-053, AR-073; relevant to AR-038 and AR-049–AR-056 without delivering their full capabilities.
- **Architecture modules:** Workflow primitives, Governance, Trust Gateway, Data Foundation contracts.
- **Dependencies:** Trust gateway, append-only audit, tenant context, execution-time authorization model.
- **Acceptance criteria:** Approval state survives process restart; fingerprint mismatch, expiry and replay are rejected; one-time tokens cannot be reused; safe resume does not silently re-execute a changed operation; idempotency prevents duplicate effects; authorization is revalidated at resume/execution; outbox/inbox and execution-state contracts are defined once.
- **Tests/evidence:** Approval persistence test, fingerprint-change test, expiry/replay test, idempotency test, revocation-at-resume test, safe-resume test, execution-state contract test.
- **Exit gate:** Durable approval and execution primitives are available for reuse by both agent and workflow work. This is the only approval/execution-state implementation; no second implementation may be created in D.7 or D.8.
- **Risks/failure conditions:** Building a user-facing workflow too early; duplicating approval logic later; weakening exact-operation fingerprinting; relying on pg-boss as state authority.

### D.7 Phase 7 — Agent platform

- **Objective:** Build managed agents, provider-neutral execution, tool authorization, execution traces and governed approval interactions on the D.6 foundation.
- **Relative size:** L.
- **Prerequisites:** D.2, D.3, D.4 and D.6.
- **Workstreams:** Intelligence, tool registry, provider adapters, approval interaction, execution records, frontend agent/approval surfaces.
- **Deliverables:** Agent registry/configuration; named least-privilege agent identity; normalized tool schema; provider adapter contract; deterministic/mock provider adapter; deterministic-first orchestration; permission-filtered context; tool authorization; execution trace; outcomes including failed/halted/unresolved; activity-context events.
- **Capabilities:** 10 Functional AI agent.
- **AR IDs:** AR-011, AR-012, AR-025 P1 design constraint, AR-049–AR-056, AR-060 P1 design constraint, AR-063, AR-073, NFR-03.
- **Architecture modules:** Intelligence, Trust Gateway, Governance, Experience; consumes D.6 Workflow primitives.
- **Dependencies:** D.6 durable approval/execution primitives; mock provider adapter for runtime/governance tests. Live AI provider selection and live provider acceptance remain behind AD-26.
- **Acceptance criteria:** No standing credentials; every tool call is authorized; untrusted input is denied; approval uses the D.6 fingerprint/token implementation; material change invalidates approval; replay is prevented; traces are complete; model never authorizes itself; all governance tests pass with a mock provider.
- **Tests/evidence:** Tool authorization tests, prompt-injection adversarial tests, fingerprint-change rejection, duplicate approval test, revocation test, trace completeness test, mock-adapter swap test.
- **Exit gate:** Agent is governed and inspectable before consequential live use; live vendor acceptance is separately gated by AD-26. D.7 does not require D.8 and may proceed independently or concurrently with D.8 after D.6 passes its exit gate.
- **Risks/failure conditions:** Chat-first redesign, vendor-owned loop, generic confirmation dialog, stale approval reuse, premature live provider lock.

### D.8 Phase 8 — Full workflow platform

- **Objective:** Build the broader user-facing basic workflow capability on the D.6 durable execution and approval primitives.
- **Relative size:** L.
- **Prerequisites:** D.2, D.4 and D.6.
- **Workstreams:** Workflow module, full workflow definitions and execution, pg-boss transport integration, worker role, cancellation/replay, frontend workflow screens.
- **Deliverables:** Versioned immutable definitions; pinned in-flight versions; trigger taxonomy; typed actions; execution history; approval waits using D.6; cancellation; retry classification; dead-letter handling; controlled replay; external-effect reconciliation.
- **Capabilities:** 11 Basic workflow. This is the actual first-release user-facing workflow capability.
- **AR IDs:** AR-038–AR-045, AR-046 P1 design constraint, AR-048 P2 deferred, AR-073.
- **Architecture modules:** Workflow, Background execution, Governance, Experience, Trust Gateway.
- **Dependencies:** D.6 primitives, trust gateway, audit, data contracts, pg-boss schema ownership and worker role. D.7 is not a prerequisite. If a workflow step needs to invoke an agent, that is a later explicit integration contract between completed capabilities, not a phase dependency.
- **Acceptance criteria:** Restart/recovery tests pass; duplicate delivery produces no duplicate business effect; versions pinned; revoked permissions denied at execution; external uncertainty recorded; pg-boss never mutates workflow truth; D.6 approval and execution-state logic is reused rather than duplicated.
- **Tests/evidence:** Forced-restart test, duplicate-delivery test, version-pin test, approval test using D.6, DLQ/replay test, reconciliation test, execution-history test.
- **Exit gate:** The full basic workflow capability is proven independently of transport state and without duplicating D.6. D.8 does not require D.7 and may proceed independently or concurrently with D.7 after D.6 passes its exit gate.
- **Risks/failure conditions:** Treating queue state as workflow state; silent retry of external effects; unbounded recursion; duplicate approval implementation.

### D.9 Phase 9 — Integration and hardening

- **Objective:** Verify mandatory controls already implemented in dependent phases and harden cross-cutting operational behaviour.
- **Relative size:** L.
- **Prerequisites:** D.2–D.8 features implemented; controls in §H delivered in their dependent phases.
- **Workstreams:** Security verification, tenant isolation evidence, observability completion, accessibility verification, reliability verification, production database/pooling verification, backup/restore rehearsal, test automation completion.
- **Deliverables:** Tenant isolation evidence matrix; RLS/FK/unique verification; PgBouncer policy evidence; permission revalidation evidence; OTel logs/traces/metrics verification; structured audit separation evidence; backup/restore evidence; worker/database restart evidence; full NFR verification.
- **Capabilities:** All 12, cross-cutting verification.
- **AR IDs:** AR-001, AR-002, AR-008–AR-013, AR-073–AR-080, AR-082, NFR-01–08.
- **Architecture modules:** Governance, Platform Core, Data Foundation, Workflow, Intelligence, Experience, Operations.
- **Dependencies:** PgBouncer policy, backup targets, NFR-01 threshold for final sign-off.
- **Acceptance criteria:** All mandatory gates in §H pass; accessibility audit complete; no unresolved cross-tenant or privilege bypass; backup restore evidence recorded; §H controls are shown to have been implemented earlier, not first built here.
- **Tests/evidence:** Security suite, adversarial suite, accessibility audit, performance/load measurements, restore test, restart/recovery test, NFR report.
- **Exit gate:** Release candidate ready for controlled release checks.
- **Risks/failure conditions:** Treating hardening as the first implementation of mandatory controls; invented coverage or RPO values; unresolved privileged pooler user.

### D.10 Phase 10 — Release preparation

- **Objective:** Prepare deployment, migrations, observability, acceptance and controlled release.
- **Relative size:** M.
- **Prerequisites:** D.9 exit; release-only decisions in §J closed.
- **Workstreams:** Deployment, migrations, release coordination, operational runbooks, acceptance sign-off, incident readiness.
- **Deliverables:** Environment configuration separation; secret handling; migration execution runbook; application/worker release coordination; health/readiness checks; telemetry backend wiring; backup schedule and restore runbook; incident/recovery runbook; release acceptance pack.
- **Capabilities:** All 12.
- **AR IDs:** AR-023, AR-076, AR-080, AR-086, NFR-01, NFR-04–08.
- **Architecture modules:** Operations, Governance, API boundary, Experience.
- **Dependencies:** Backup/RPO/RTO, coverage threshold, OTel backend/exporter, secrets adapter.
- **Acceptance criteria:** Controlled release and rollback criteria documented; all capability and NFR evidence linked; no open release blocker without product-lead exception.
- **Tests/evidence:** Deployment rehearsal, migration rehearsal, rollback/forward-recovery record, acceptance sign-off, health check evidence, observability check.
- **Exit gate:** Product-lead release approval.
- **Risks/failure conditions:** Deploying without runbooks; irreversible migration without recovery path; missing release evidence.

### Programme-wide governance (applies to D.0–D.10)

This is governance, **not a delivery phase**. It has no prerequisite, objective, deliverable, relative size or exit gate of its own. Delivery phases are D.0–D.10 only.

- No phase begins without prior exit gate approval.
- Dependency graph: D.0 → D.1 → D.2; D.1 and D.2 → D.3; D.2 and D.3 → D.4 → D.5; D.2 and D.4 → D.6; then D.6 → D.7 and D.6 → D.8 independently; D.7 and D.8 → D.9 → D.10. The graph is acyclic.
- D.7 and D.8 are independent consumers of D.6. Neither phase is a prerequisite for the other, and they may proceed independently or concurrently after D.6 passes its exit gate.
- D.6 is the single owner of shared durable approval/execution-state primitives. D.7 and D.8 consume those primitives; neither may create a second implementation.
- If a workflow step needs to invoke an agent, or an agent needs to trigger a workflow, that is an explicit integration contract between completed capabilities, not a phase dependency.
- Features may not skip trust, tenant, audit or test gates.
- Deferred requirements are not smuggled into a phase.
- Slices may overlap phases only when their dependencies are satisfied.

---

## E. Workstream breakdown

| Workstream                            | Owns                                                                                                                                                                       | Depends on                                                                                                                        | Must not duplicate                                              |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Repository/tooling foundation         | Repo structure, build config, CI skeleton, quality checks                                                                                                                  | D.0 repository/package/standards decisions                                                                                        | Validation harnesses as app scaffold                            |
| Backend application foundation        | TypeScript/Express app, error model, config, API conventions                                                                                                               | Repo foundation; backend supporting packages selected before use                                                                  | Business module logic                                           |
| Database and migrations               | Migration ledger, constraint discipline, non-privileged role pattern                                                                                                       | Migration runner selected before first application schema migration                                                               | pg-boss internal schema                                         |
| Identity/authentication               | OIDC boundary, token validation, session, user mapping                                                                                                                     | Trust foundation, IdP product                                                                                                     | Custom IAM                                                      |
| Tenant context/isolation              | Org/workspace context, transaction-local context, negative tests                                                                                                           | DB foundation, identity                                                                                                           | Session-level tenant state                                      |
| Authorization/trust gateway           | Layered policy, explicit deny, scoped decisions, opaque denials                                                                                                            | Identity, tenant context                                                                                                          | Business modules as policy authority                            |
| Audit history                         | Append-only audit sink and protected access                                                                                                                                | Trust, DB                                                                                                                         | Activity history/telemetry                                      |
| Frontend application shell            | Navigation, context, account controls, responsive shell                                                                                                                    | Design tokens, auth                                                                                                               | Second client                                                   |
| Design tokens/components              | Tokens, shared components, states, accessibility patterns                                                                                                                  | Brand Brief                                                                                                                       | Component library selection by accident                         |
| CRM and sales                         | Company/contact/customer, leads, opportunities, pipelines                                                                                                                  | Data Foundation contracts, gateway                                                                                                | Generic EAV or duplicate masters                                |
| Tasks and activities                  | PD-09 task/task activity behaviour                                                                                                                                         | CRM records, audit                                                                                                                | Notification delivery, recurring tasks                          |
| Dashboard                             | PD-10 live areas and navigation                                                                                                                                            | CRM, tasks, executions, gateway                                                                                                   | New metrics                                                     |
| Durable approval/execution foundation | Persisted approval state, exact-operation fingerprints, one-time tokens, expiry/replay, idempotency, revalidation, outbox/inbox and execution-state contracts, safe resume | Gateway, audit, tenant context; delivered once in D.6                                                                             | Duplicated approval or execution-state logic in D.7/D.8         |
| Agent runtime/adapters                | Agent registry, orchestration, provider adapter contract, mock adapter                                                                                                     | D.6 primitives, gateway, audit, tool registry                                                                                     | Vendor-owned loop; premature live provider lock                 |
| Agent approvals/records               | Agent-specific approval interaction, tool authorization, traces, outcomes                                                                                                  | D.6 primitives and D.7 agent runtime                                                                                              | Generic confirmation dialog; reimplementing fingerprints/tokens |
| Workflow engine/transport             | Full workflow definitions, versions, triggers, execution history, pg-boss transport integration                                                                            | D.6 primitives, gateway, audit, worker role; agent invocation only through a later explicit integration contract after D.7 exists | Queue as workflow truth; duplicating D.6 primitives             |
| Observability/operations              | OTel logs/traces/metrics, health, runbooks                                                                                                                                 | Release decisions                                                                                                                 | Audit replacement                                               |
| Testing/security/release              | Test pyramid, security suite, acceptance evidence                                                                                                                          | All workstreams                                                                                                                   | Coverage threshold invention                                    |

Ownership follows the nine approved modules: Platform Core, Data Foundation, CRM & Sales, Work Management, Workflow, Intelligence, Integration, Governance and Experience. Workstreams are engineering lenses, not new domains. The durable approval/execution foundation is a Workflow/Governance technical primitive owned once in D.6; the agent capability is delivered in D.7 and the full user-facing workflow capability is delivered in D.8. D.7 and D.8 consume D.6 independently.

---

## F. Vertical delivery slices

A slice is complete only when behaviour, persistence, authorization, audit and tests are demonstrated.

Implementation phase IDs use `D.x`. Application Flow Specification journey IDs use `AFS-Jx`. They are different namespaces. `AFS-J21` is the journey map, not a user journey, and is not used as a slice reference. All screen IDs below were checked against Application Flow Specification v1.0.

| Slice | AFS journey ID and title                                                                                                        | AFS screen IDs   | Implementation phase |
| ----- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------- | -------------------- |
| F.1   | AFS-J1 First visit and organisation registration; AFS-J3 Initial workspace access                                               | S-02, S-03       | D.2, D.3             |
| F.2   | AFS-J2 Authentication, sign-in, sign-out and session expiry; AFS-J20 Organisation/workspace context changes                     | S-01, S-21, S-23 | D.2                  |
| F.3   | AFS-J5 Creating, viewing, editing and managing customer/company records                                                         | S-06, S-07       | D.4                  |
| F.4   | AFS-J6 Lead creation and progression into opportunities                                                                         | S-08, S-09       | D.4                  |
| F.5   | AFS-J7 Opportunity management and pipeline-stage progression                                                                    | S-10             | D.4                  |
| F.6   | AFS-J8 Creating, assigning, editing and completing tasks                                                                        | S-11, S-12       | D.5                  |
| F.7   | AFS-J9 Recording notes, calls, meetings and logged email interactions; AFS-J10 Viewing chronological activity history           | S-13             | D.5                  |
| F.8   | AFS-J11 Dashboard loading, metrics, empty states and navigation                                                                 | S-05             | D.5                  |
| F.9   | AFS-J12 Starting an agent interaction and reviewing execution; AFS-J13 Agent tool execution requiring no approval               | S-14, S-15, S-17 | D.7                  |
| F.10  | AFS-J14 Agent actions requiring approval; AFS-J15 Approval, rejection, expiry, replay prevention and material operation changes | S-16, S-17       | D.6, D.7             |
| F.11  | AFS-J16 Basic workflow creation/configuration; AFS-J17 Workflow execution, failure, retry and completion                        | S-18, S-19       | D.8                  |
| F.12  | AFS-J18 Audit-history inspection                                                                                                | S-20             | D.2, D.9             |

### F.1 Register organisation and access workspace

- **AFS journey:** AFS-J1 / AFS-J3.
- **Implementation phase:** D.2 / D.3.
- **Screen:** S-02, S-03.
- **Backend:** organisation creation, identity mapping, workspace context.
- **Data owner:** Platform Core.
- **Authorization:** creator mapping, tenant context.
- **Audit:** tenant root creation event.
- **Tests:** registration, tenant isolation, workspace access.

### F.2 Authenticate and enforce tenant boundaries

- **AFS journey:** AFS-J2 / AFS-J20.
- **Implementation phase:** D.2.
- **Screen:** S-01, S-21, S-23.
- **Backend:** OIDC validation, session, gateway, tenant context.
- **Data owner:** Platform Core / Trust Gateway.
- **Authorization:** token validation, explicit deny, missing-context fail-closed.
- **Audit:** session/decision records.
- **Tests:** token failure, cross-tenant access, revoked session.

### F.3 Create and manage customer/company record

- **AFS journey:** AFS-J5.
- **Implementation phase:** D.4.
- **Screen:** S-06 / S-07.
- **Backend:** typed record operations, associations.
- **Data owner:** CRM & Sales using Data Foundation mechanisms.
- **Authorization:** record/field scoped decisions.
- **Audit:** mutation events.
- **Tests:** type validation, shared identity, cross-tenant negative.

### F.4 Create lead and progress to opportunity

- **AFS journey:** AFS-J6.
- **Implementation phase:** D.4.
- **Screen:** S-08 / S-09.
- **Backend:** lead/opportunity domain operations.
- **Data owner:** CRM & Sales.
- **Authorization:** record/action scoped.
- **Audit:** creation/progression events.
- **Tests:** no duplicate master, no separate Deal entity.

### F.5 Move opportunity through pipeline

- **AFS journey:** AFS-J7.
- **Implementation phase:** D.4.
- **Screen:** S-10.
- **Backend:** list/entry stage operation.
- **Data owner:** CRM & Sales.
- **Authorization:** pipeline action permission.
- **Audit:** stage change event.
- **Tests:** managed list vs filtered view, invalid stage rejection.

### F.6 Create, assign, edit and complete task

- **AFS journey:** AFS-J8.
- **Implementation phase:** D.5.
- **Screen:** S-11 / S-12.
- **Backend:** PD-09 task operations and overdue derivation.
- **Data owner:** Work Management.
- **Authorization:** task/assignee/related-record checks.
- **Audit:** task mutations.
- **Tests:** title required, status, overdue, unauthorized assignee.

### F.7 Record activity and view chronological history

- **AFS journey:** AFS-J9 / AFS-J10.
- **Implementation phase:** D.5.
- **Screen:** S-13.
- **Backend:** manual activity logging.
- **Data owner:** Work Management.
- **Authorization:** record/activity visibility.
- **Audit:** activity creation evidence; activity history not audit.
- **Tests:** type/summary validation, chronology, related-record permission.

### F.8 View dashboard metrics from persisted records

- **AFS journey:** AFS-J11.
- **Implementation phase:** D.5.
- **Screen:** S-05.
- **Backend:** PD-10 permission-filtered queries.
- **Data owner:** Dashboard view definitions over CRM/Work/execution records.
- **Authorization:** org/workspace/record scope on every metric.
- **Audit:** no audit event required for read; verification evidence required.
- **Tests:** seeded values, empty states, inaccessible records absent.

### F.9 Initiate agent action and inspect execution

- **AFS journey:** AFS-J12 / AFS-J13.
- **Implementation phase:** D.7.
- **Screen:** S-14 / S-15 / S-17.
- **Backend:** agent runtime, adapter, tool authorization.
- **Data owner:** Intelligence.
- **Authorization:** agent identity and per-tool decisions.
- **Audit:** execution trace and tool result.
- **Tests:** deterministic-first, tool denial, trace completeness.

### F.10 Require approval for consequential agent operation

- **AFS journey:** AFS-J14 / AFS-J15.
- **Implementation phase:** D.6 / D.7.
- **Screen:** S-16 / S-17.
- **Backend:** fingerprint, one-time token, revalidation.
- **Data owner:** Intelligence / Governance.
- **Authorization:** current approver permissions.
- **Audit:** approval decision and mutation or denial.
- **Tests:** material change, expiry, duplicate, revoked permission.

### F.11 Execute basic workflow and inspect outcome

- **AFS journey:** AFS-J16 / AFS-J17.
- **Implementation phase:** D.8.
- **Screen:** S-18 / S-19.
- **Backend:** ATLAS workflow state machine over pg-boss.
- **Data owner:** Workflow.
- **Authorization:** execution-time revalidation.
- **Audit:** step history and decision evidence.
- **Tests:** version pin, idempotency, restart, failure/retry.

### F.12 Inspect immutable audit history

- **AFS journey:** AFS-J18.
- **Implementation phase:** D.2 / D.9.
- **Screen:** S-20.
- **Backend:** append-only audit query.
- **Data owner:** Governance.
- **Authorization:** audit-specific permission.
- **Audit:** read access may be recorded; events immutable.
- **Tests:** update/delete failure, opaque denial, scope filtering.

---

## G. Technical implementation sequence

1. **Configuration and environment:** define configuration boundaries, secrets interface, environment separation and release identity.
2. **Migration discipline:** establish versioned SQL ledger, checksum validation, forward-only repair and controlled roles.
3. **Tenant integrity:** implement org/workspace ownership, tenant-scoped keys and repository scoping before business tables are exposed.
4. **Transaction context:** establish tenant context per transaction, deterministic cleanup and no session-level tenant state.
5. **Authentication:** integrate chosen OIDC product, validate tokens and resolve identity to ATLAS principals.
6. **Authorization:** implement trust gateway, layered evaluation, explicit deny, scoped decisions and opaque denial references.
7. **Module interfaces:** define public contracts for Data Foundation, CRM/Work, Workflow, Agent and Audit; enforce no cross-module repository access.
8. **API conventions:** implement REST `/v1` patterns, OpenAPI generation, validation, idempotency keys and centralized errors.
9. **Frontend routing/data boundaries:** implement permission-derived routes, typed API client and server/client state separation.
10. **Design tokens/components:** implement semantic tokens and shared interaction states before detailed screens.
11. **CRM/task/domain operations:** implement typed records, associations, lists, PD-09 tasks and activities.
12. **Durable approval/execution primitives:** implement persisted approval state, exact-operation fingerprints, one-time tokens, expiry/replay rules, stable idempotency, execution-time revalidation, safe resume, outbox/inbox and execution-state contracts.
13. **Queue/worker integration:** establish application and worker roles, pg-boss connection handling, error listeners and graceful shutdown.
14. **Agent adapters/runtime:** add provider adapter contract, deterministic/mock provider tests, tool registry, ordered execution and traces; defer live provider acceptance to AD-26.
15. **Full workflow state/recovery:** build immutable versions, validated transitions, triggers, retry classification, cancellation and reconciliation on the D.6 primitives; do not reimplement approval or execution-state logic.
16. **Observability/audit separation:** add OTel instrumentation, structured logs and ensure durable audit is separate.
17. **Hardening/release:** execute §H and §K before release approval.

Detailed API contracts and database schemas are produced during implementation under the approved architecture; they are not defined here.

---

## H. Security and reliability gates

These are mandatory release controls. Each control must be designed before dependent work, implemented before the feature uses the affected boundary, automatically verified before the relevant phase exit, and operationally verified before production release. D.9 verifies controls already delivered in their dependent phases; it is not the first implementation point.

| Control                                            | Design gate                                 | Implementation gate                                            | Automated verification / phase exit                      | Operational verification / release gate |
| -------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------- |
| Tenant isolation across requests/jobs              | D.0/D.1 policy and boundary design          | D.2 before tenant-owned business records                       | D.2 cross-surface negative suite; rechecked D.9          | D.10 production config review           |
| Tenant-scoped FKs and composite uniqueness         | D.1/D.2 data design                         | D.2 before business schema use                                 | D.2 constraint negative tests; rechecked D.4/D.9         | D.10 migration review                   |
| No privileged app DB role / BYPASSRLS              | D.1/D.2 role design                         | D.2 before application DB access                               | D.2 role assertion; rechecked D.9                        | D.10 DB access review                   |
| No forced privileged PgBouncer backend user        | D.2/D.9 pooling design                      | Before production pooling configuration; not local development | D.9 pooler config test                                   | D.10 production pooler review           |
| Transaction-local tenant context + cleanup         | D.1/D.2 context design                      | D.2 before repositories are used                               | D.2 reuse/rollback leak tests; rechecked D.9             | D.10 connection lifecycle review        |
| Explicit-deny authorization                        | D.0/D.2 policy design                       | D.2 before business, agent or workflow actions                 | D.2 grant+deny tests; rechecked D.9                      | D.10 audit reasoning review             |
| Permission revalidation at execution               | D.2 request model; D.6 durable model        | D.2 for requests; D.6 for durable/async resume                 | D.2/D.6 revocation tests; exercised D.7/D.8              | D.10 worker/agent run review            |
| Agent tool authorization and scoped identities     | D.6/D.7 gateway and identity design         | D.7 before consequential agent actions                         | D.7 per-tool deny tests; rechecked D.9                   | D.10 agent run audit                    |
| Exact-operation approval fingerprints              | D.6 primitive design                        | D.6 before any consequential agent approval                    | D.6 fingerprint-change test; exercised D.7/D.8           | D.10 approval audit review              |
| Approval expiry/replay prevention/idempotency      | D.6 primitive design                        | D.6 before approval use; consumed by D.7/D.8                   | D.6 expiry/duplicate/idempotency tests                   | D.10 replay runbook                     |
| Outbox/inbox recovery and duplicate delivery       | D.6 contract design                         | D.6 primitives; D.8 workflow delivery handling                 | D.6/D.8 restart/duplicate tests                          | D.10 recovery drill                     |
| Uncertain external-effect reconciliation           | D.6/D.7/D.8 boundary design                 | Before live external side effects in D.7/D.8                   | D.7/D.8 UNKNOWN outcome tests                            | D.10 incident runbook                   |
| Immutable audit separated from telemetry           | D.1/D.2 evidence design                     | D.2 before auditable mutations                                 | D.2 update/delete failure tests; rechecked D.9           | D.10 retention/access review            |
| Worker/database restart recovery                   | D.1 worker design; D.6/D.8 execution design | D.1 worker role; D.6/D.8 durable recovery                      | D.8 restart tests; rechecked D.9                         | D.10 production recovery drill          |
| DLQ and controlled replay                          | D.8 failure-design                          | D.8 before workflow failure handling is exposed                | D.8 DLQ/replay tests; rechecked D.9                      | D.10 operator procedure                 |
| Backup and restore evidence                        | D.1/D.10 restore design                     | D.10 release procedure; restore design may begin earlier       | D.9/D.10 restore integrity test                          | D.10 scheduled restore rehearsal        |
| Secret handling and provider credential protection | D.1 policy; D.7 provider boundary           | D.1 store interface; D.7 provider credentials                  | D.1/D.7 credential scan and rotation test; rechecked D.9 | D.10 secrets audit                      |

No release proceeds with an unmitigated failed control unless the product lead explicitly accepts the named risk.

---

## I. Testing strategy

### I.1 Preserved requirement

AR-080 requires automated tests for business rules, permissions, tenant boundaries, workflows, agent actions and failure scenarios before sign-off. NFR-01 requires a CI report listing each P0 ID with a passing test. The exact coverage threshold is an open product decision; no percentage is invented.

### I.2 Test pyramid

| Level                           | Scope                                                                         | Evidence                            |
| ------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------- |
| Unit                            | Domain rules, validation, state transitions, derived overdue logic            | Unit test reports.                  |
| Domain/module boundary          | Public contracts, no cross-module repository access, ownership                | Boundary check reports.             |
| Database integration            | Constraints, transaction context, migrations, RLS behaviour                   | DB integration reports.             |
| Tenant/authorization            | Cross-tenant surfaces, explicit deny, field/action/tool checks                | Security suite report.              |
| API contract                    | `/v1` schemas, errors, idempotency keys, unknown versions                     | Contract test report.               |
| Frontend component/interaction  | Tokens, states, forms, navigation, responsiveness                             | Component and browser test reports. |
| End-to-end journeys             | The 12 vertical slices                                                        | E2E journey reports.                |
| Agent/workflow failure/recovery | Tool denial, approval changes, restart, duplicate delivery, DLQ               | Reliability test reports.           |
| Accessibility                   | Keyboard, labels, status text, contrast, responsive                           | Accessibility audit report.         |
| Performance/load                | Latency, throughput, lock waits, contention measured without invented targets | Measurement report.                 |
| Backup/restore/deployment       | Restore integrity, migration rehearsal, release/rollback                      | Operational evidence pack.          |

### I.3 Evidence rules

- A requirement is not tested because a test exists; evidence must link to the AR ID and expected behaviour.
- Failing categories block release.
- Measurements without thresholds are recorded, not declared passed against invented limits.
- NFR-01 report lists P0 IDs and passing test evidence; coverage number remains open.

---

## J. Open decisions and pre-implementation gates

### J.1 Decision register

| Item                                 | Undecided                                                             | Why it matters                                           | Dependent phase                                                        | Blocking scope                                                                                                   | Evidence to close                                    | Responsible activity                               |
| ------------------------------------ | --------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------- |
| Concrete OIDC provider               | Product/operation model                                               | Authentication acceptance and session/recovery behaviour | D.2                                                                    | Blocks identity workstream; not all implementation                                                               | Standards/MFA/recovery/licence/ops/security review   | Architecture + security validation                 |
| AI provider / AD-26                  | Provider, version, terms, retention, residency, metering, rate limits | Live functional agent vendor lock                        | D.7 live adapter and live acceptance; D.6/D.7 mock runtime can precede | Blocks live provider adapter and live vendor acceptance; not provider-neutral runtime, contracts or mock testing | Verified current terms and capabilities              | Product lead + architecture/legal/privacy review   |
| AD-15 numeric values                 | Retry, expiry, budgets, quotas, latency, RPO/RTO, coverage            | Configuration and acceptance                             | D.6–D.9                                                                | Some block feature config; some release only                                                                     | Product-led decision record per metric               | Product decision gate                              |
| Search freshness                     | AR-026 freshness contract                                             | P1 full-text search behaviour                            | Beyond first release                                                   | Deferred beyond first release                                                                                    | Documented freshness decision                        | P1 planning                                        |
| PgBouncer production policy          | Pool mode, role mapping, context mechanism                            | Tenant isolation under pooling                           | D.9/D.10                                                               | Blocks production deployment; not local development or feature implementation                                    | Config review + leak test evidence                   | Architecture/ops review                            |
| External-side-effect reconciliation  | Per-integration constraints                                           | Uncertain outcomes cannot be atomic                      | D.7/D.8 live side effects                                              | Blocks corresponding live external side effects; unrelated foundations can proceed                               | Integration capability/reconciliation record         | Architecture + product review                      |
| Migration runner product             | Tool and licence                                                      | Database implementation execution                        | Before first application schema migration                              | Blocks schema/migration execution; not repository or application scaffold                                        | Licence/security review and raw SQL support evidence | Architecture validation within database workstream |
| Frontend support libraries           | Router, data client, validation, form, test tools                     | Frontend scaffolding consistency                         | D.3 frontend workstream before use                                     | Blocks frontend use, not backend foundation or unrelated documentation                                           | Docs/licence review, one tool per role               | Frontend workstream validation                     |
| Express supporting packages/versions | Validation, logger, security headers, OpenAPI generator               | Backend foundation                                       | D.1 backend workstream before use                                      | Blocks backend use, not frontend or documentation work                                                           | Maintained-version/security evidence                 | Backend workstream validation                      |
| NFR-01 coverage threshold            | Coverage percentage                                                   | Release sign-off                                         | D.9/D.10                                                               | Blocks final release sign-off; writing and running tests can proceed                                             | Product-led threshold                                | Product decision gate                              |
| Backup retention/RPO/RTO             | Operational targets                                                   | Production backup acceptance                             | D.10 release gate                                                      | Blocks production acceptance; early restore-design work can proceed                                              | Product decision + restore evidence                  | Product + ops validation                           |
| Remaining readiness blockers         | Test plan, worker runbook, telemetry backend, secrets adapter         | Execution readiness                                      | D.1–D.9                                                                | Specific to each item                                                                                            | Approved plan/runbook/config decision                | Phase gate owner                                   |

### J.2 Resolved and no longer open

The following are resolved and must not be reopened:

- Dashboard metric definitions — PD-10.
- Minimum activities/tasks behaviour — PD-09.
- Opportunity/Deal naming — Phase 3.5 confirmation.
- PostgreSQL family, pg-boss transport and selected stack — Phase 3.5.
- Cloud provider and deployment product are not selected; none is introduced by this plan.

### J.3 Gate discipline

A decision blocks only its dependent scope:

- D.0 closes only repository/package policy, approved stack confirmation, baseline standards, minimum scaffold dependency policy and CI/quality conventions.
- Frontend support libraries are selected in the frontend workstream before their use; they do not block backend foundation work.
- Backend supporting packages are selected in the backend workstream before their use; they do not block unrelated frontend or documentation work.
- The migration runner is selected before the first application schema migration, not before repository or application scaffolding.
- The concrete OIDC provider blocks identity integration that requires it, not unrelated foundation work.
- AI provider selection blocks the live provider adapter and live vendor acceptance, not the provider-neutral runtime, contracts or mock testing.
- AD-15 values block only the features and acceptance criteria that require those values.
- PgBouncer production configuration blocks production deployment, not local development or feature implementation.
- External-side-effect reconciliation constraints block corresponding live external side effects, not unrelated agent/workflow foundations.
- The coverage percentage blocks final NFR-01 release sign-off, not writing or running tests.
- Backup retention/RPO/RTO block corresponding production acceptance decisions, not early restore-design work.

Each phase gate checks only decisions relevant to that phase.

---

## K. Deployment and release strategy

### K.1 Environments

Use separated development, test/staging and production configurations. Configuration values, secrets and provider endpoints differ by environment; application behaviour and version remain consistent.

### K.2 Secrets

Secrets come from a managed store approved in the implementation plan. No credentials in source, config files, telemetry or audit evidence.

### K.3 Migrations

- Apply versioned SQL migrations in order.
- Never edit an applied migration; add a compensating forward migration.
- Validate checksums and drift.
- Rehearse migration and recovery before production.
- pg-boss owns its internal schema migration; application ledger does not.

### K.4 Application and worker release

One versioned artefact runs in two roles:

- Application role serves web assets and REST API.
- Worker role executes pg-boss jobs, workflow steps and agent runs.

Release both roles from the same build/version. Coordinate rollout so workers and application understand the same contract.

### K.5 Health and observability

- Health/readiness checks report instance identity and dependency status without leaking sensitive detail.
- OTel direction provides traces, metrics and logs.
- Structured telemetry includes tenant/workspace/correlation identifiers where safe.
- Operational telemetry is not audit evidence.

### K.6 Backup and restore

- Backup/restore procedures are rehearsed with integrity checks.
- RPO/RTO and retention remain product decisions until resolved.
- Restore evidence is required before release sign-off.

### K.7 Incident and recovery readiness

Runbooks cover:

- Database restart and worker reconnection.
- DLQ inspection and controlled replay.
- Approval expiry/fingerprint invalidation.
- External `UNKNOWN` reconciliation.
- Secret rotation.
- Failed migration forward recovery.
- Rollback criteria.

### K.8 Controlled release and rollback

Release proceeds when:

- All phase exit gates pass.
- §H controls pass.
- NFR evidence is complete.
- Release-only decisions are closed or explicitly accepted.
- Product lead approves sign-off.

Rollback is by controlled redeploy plus forward migration where data has changed; restore is the last resort and requires approved recovery targets.

### K.9 Deployment product neutrality

No cloud provider, container platform or deployment product is selected here. Those choices require separate evidence and approval.

---

## L. Traceability and completion criteria

### L.1 Requirement accounting preserved

| Check                  | Count/status                                    |
| ---------------------- | ----------------------------------------------- |
| AR identifiers         | 99                                              |
| Active AR requirements | 98                                              |
| AR-087                 | Superseded by AR-003; not active                |
| NFRs                   | 8                                               |
| P0                     | 45                                              |
| P1                     | 21                                              |
| P2                     | 20                                              |
| Future                 | 12                                              |
| AT-R01–AT-R24          | Original wording unavailable; not reconstructed |

### L.2 Active AR assignment

Assignment to a phase is a plan, not a delivery claim.

| Scope group                     | Active AR IDs                                                                                                                                                                                                                                                                                                                                                          | Treatment / phases / slices                                                                                                                   |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| P0 first-release mandatory (45) | AR-001, AR-002, AR-004, AR-006, AR-007, AR-008, AR-009, AR-010, AR-011, AR-012, AR-013, AR-017, AR-018, AR-019, AR-020, AR-021, AR-022, AR-023, AR-027, AR-028, AR-032, AR-037, AR-038, AR-039, AR-040, AR-041, AR-042, AR-043, AR-044, AR-045, AR-049, AR-050, AR-051, AR-052, AR-053, AR-054, AR-055, AR-056, AR-061, AR-063, AR-073, AR-074, AR-078, AR-080, AR-082 | D.2–D.8 build; D.9–D.10 verify/release; slices F.1–F.12; verified by security, domain, API, E2E, agent/workflow and NFR evidence.             |
| P1 near-term (21)               | AR-005, AR-014, AR-015, AR-016, AR-024, AR-025, AR-026, AR-029, AR-033, AR-035, AR-036, AR-046, AR-059, AR-060, AR-065, AR-066, AR-075, AR-076, AR-077, AR-079, AR-086                                                                                                                                                                                                 | Design constraints only where a first-release capability depends on them; AR-024/036 minimum via PD-09 without promotion; otherwise deferred. |
| P2 design-for-later (20)        | AR-003, AR-030, AR-034, AR-047, AR-048, AR-057, AR-058, AR-062, AR-064, AR-067, AR-068, AR-081, AR-083, AR-084, AR-085, AR-088, AR-090, AR-094, AR-096, AR-097                                                                                                                                                                                                         | No first-release implementation; preserve boundaries and interfaces.                                                                          |
| Future (12)                     | AR-031, AR-069, AR-070, AR-071, AR-072, AR-089, AR-091, AR-092, AR-093, AR-095, AR-098, AR-099                                                                                                                                                                                                                                                                         | Documented direction only; no first-release deliverable.                                                                                      |

All 98 active IDs are accounted for. AR-087 is excluded. AT-R01–AT-R24 remain unavailable.

### L.3 NFR traceability

| NFR    | Phase / verification                                                |
| ------ | ------------------------------------------------------------------- |
| NFR-01 | D.9/D.10; CI report per P0 ID; coverage threshold open.             |
| NFR-02 | D.2–D.9; cross-surface security suite.                              |
| NFR-03 | D.7; adversarial tool/input tests.                                  |
| NFR-04 | D.1/D.7/D.9; static credential scan and rotation test.              |
| NFR-05 | D.2–D.8; structured tenant-tagged log schema assertions.            |
| NFR-06 | D.1/D.5; contract tests and OpenAPI review.                         |
| NFR-07 | D.5–D.8; fault-injection at budget boundaries; numeric values open. |
| NFR-08 | D.3–D.9; token snapshots and accessibility checks.                  |

### L.4 Product decision traceability

| Decision | Phase / preservation                                               |
| -------- | ------------------------------------------------------------------ |
| PD-01    | Startup scope; no enterprise-only complexity in first release.     |
| PD-02    | One shared foundation; no module-owned identity/audit/workflow.    |
| PD-03    | Agent platform built with identities, tools, approvals and traces. |
| PD-04    | Future customer-controlled direction only.                         |
| PD-05    | No operational self-hosting in first release.                      |
| PD-06    | One web SPA; desktop deferred.                                     |
| PD-07    | Exactly 12 capabilities; §F slices.                                |
| PD-08    | Functional, persistent, tested; no fake functionality.             |
| PD-09    | D.5 task/activity minimum; no P1 promotion.                        |
| PD-10    | D.5 dashboard metrics; no invented metrics.                        |

### L.5 Architecture module traceability

| Module          | Phases / workstreams                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------- |
| Platform Core   | D.2 identity, tenancy, workspace, principals.                                                       |
| Data Foundation | D.1/D.4 typed mechanisms, constraints, repositories.                                                |
| CRM & Sales     | D.4 records, leads, opportunities, pipelines.                                                       |
| Work Management | D.5 tasks and activities.                                                                           |
| Workflow        | D.6 durable approval/execution primitives; D.8 full workflow state, versions, triggers and history. |
| Intelligence    | D.7 agent runtime, tools, adapters, execution records.                                              |
| Integration     | Future connectors/webhooks; no first-release registry.                                              |
| Governance      | D.2–D.9 audit, policy, quota boundaries, security monitoring.                                       |
| Experience      | D.3–D.8 shell, views, dashboards, approval UI.                                                      |

### L.6 Completion evidence

A requirement is complete only when linked evidence shows:

- Behaviour against its acceptance criteria.
- Persistence where applicable.
- Authorization/tenant boundary result.
- Failure-path result where specified.
- Automated or documented verification appropriate to the requirement.
- No unresolved conditional value affecting its acceptance.

---

## M. Risks and implementation governance

### M.1 Principal risks

- Building disconnected UI before trust/data foundations.
- Duplicating domain ownership or module repositories.
- Treating pg-boss state as workflow truth.
- Treating activity history as audit history.
- Reusing validation dependencies as application packages.
- Promoting P1/P2/Future requirements through examples.
- Selecting providers or numeric limits without authority.
- Pooling/privilege bypass of tenant isolation.
- Uncontrolled external side effects and unresolved outcomes.
- Missing release evidence or unapproved scope expansion.

### M.2 Change control

- Scope changes require product-lead decision.
- Architecture boundary changes require architecture decision governance.
- Requirement wording/priority changes occur first in product authority, not in code or plan.
- Technology additions require licence/security/ops evidence.
- Open decisions close with recorded evidence and owner.

### M.3 Traceability maintenance

Every implementation change that affects a capability or requirement must update implementation evidence links, not rewrite source requirements.

### M.4 Phase exit approval

Each phase exit requires:

- Deliverables reviewed.
- Required tests passed.
- Evidence linked.
- Open decisions relevant to the phase closed.
- No unmitigated failed security/reliability gate.
- Explicit approval to proceed.

### M.5 Anti-expansion rules

Do not add:

- New user-facing modules.
- Desktop client.
- Marketplace/app builder.
- Redis or dedicated search.
- SSR.
- Vendor agent platform.
- Full self-hosting.
- Custom IAM.
- Unrestricted autonomous agents.

---

## N. Explicit exclusions

First-release implementation excludes:

- Full operational self-hosting.
- Desktop or second client.
- Marketplace / app SDK.
- Application builder and tenant-defined custom objects.
- Advanced service operations.
- Complete marketing automation.
- Extensive mobile/native application.
- Advanced predictive analytics.
- Unrestricted autonomous agents.
- Separate Deal entity.
- Dedicated search infrastructure and Redis/cache dependency.
- SSR framework.
- Custom IAM.
- Vendor-specific agent platform.
- Temporal-class workflow engine.
- BullMQ as workflow transport.
- GraphQL primary API, MCP server, webhooks and connector registry.
- Multi-agent orchestration, AI-generated workflow drafts and advanced agent inventory.
- Environment promotion gates and portable configuration export/import.
- Integrated email sending/synchronization, calendar integrations, reminders, recurring tasks and advanced task automation.

These remain deferred or excluded per the source authorities.

### N.1 Stop

This plan authorises planning only. No application implementation is authorised until the product lead explicitly authorises work after review.

## Progress tracking — implementation authorisation

| Phase | Status | Evidence |
| ----- | ------ | -------- |
| D.0 Pre-implementation closure | **COMPLETE** under explicit product-lead authorisation. Decisions recorded in `docs/product/D0_D1_IMPLEMENTATION_REPORT.md`. | `README.md`, root `package.json`, app manifests, lockfile, `.gitignore`, formatter/lint configuration. |
| D.1 Repository and application foundation | **COMPLETE** under explicit product-lead authorisation. No business capability implemented. | `apps/api`, `apps/web`, verification evidence in `docs/product/D0_D1_IMPLEMENTATION_REPORT.md`. |
| D.2 Identity, organisation and tenant foundation | **IMPLEMENTED** under explicit product-lead authorisation. OIDC provider decision recorded in `AD-11A_OIDC_PROVIDER_DECISION.md`; migration runner selected as `node-pg-migrate`. Database integration suite authored but not executed in this environment — see `docs/product/D2_IMPLEMENTATION_REPORT.md`. | `apps/api/src/identity`, `apps/api/src/authorization`, `apps/api/src/tenancy`, `apps/api/migrations`, `apps/web/src/pages.tsx`; non-database checks PASS. |
| D.3 Shared experience foundation | **IMPLEMENTED** under product-lead authorisation; hosted integration suite passed. | `apps/web/src/components`, `apps/web/src/auth-context.tsx`, D.3 hosted CI evidence. |
| D.4 Core CRM foundation | **IMPLEMENTED** under product-lead authorisation; hosted integration suite passed. | `apps/api/src/crm`, `apps/api/migrations/20261205000000_crm_foundation.mjs`, `apps/web/src/crm-pages.tsx`. |
| D.5 Activities, tasks and dashboard | **IMPLEMENTED** under product-lead authorisation; hosted integration suite passed. | `apps/api/src/work`, `apps/api/migrations/20261206000000_work_management.mjs`, `apps/web/src/work-pages.tsx`. |
| D.6 Durable approval and execution foundation | **IMPLEMENTED** under product-lead authorisation; idempotency, server-authoritative binding, identity, recovery, lease fencing and audit corrections verified against hosted PostgreSQL. Evidence in `docs/product/D6_IMPLEMENTATION_REPORT.md`. | `apps/api/src/d6`, forward-only migrations `20261207000000_durable_execution.mjs` and `20261208000000_durable_execution_corrections.mjs`, `pg-boss@12.40.0` transport adapter. |
| D.7 Agent platform | **IMPLEMENTED** under product-lead authorisation; provider-neutral runtime with mock adapter, governed tools, exact-operation D.6 approvals, traces, budgets and kill switch verified against hosted PostgreSQL. Evidence in `docs/product/D7_IMPLEMENTATION_REPORT.md`. | `apps/api/src/agent`, `apps/api/src/routes/agents.ts`, forward-only migration `20261209000000_agent_platform.mjs`, `apps/web/src/agent-pages.tsx`. Live provider remains gated by AD-26. |
| D.8 Full workflow platform | **IMPLEMENTED** under product-lead authorisation; immutable versions, pinned instances, trigger taxonomy, typed actions, D.6 approvals, retry/dead-letter/replay, recovery and workflow screens verified against hosted PostgreSQL. Evidence in `docs/product/D8_IMPLEMENTATION_REPORT.md`. | `apps/api/src/workflow`, `apps/api/src/routes/workflows.ts`, forward-only migration `20261211000000_workflow_platform.mjs`, `apps/web/src/workflow-pages.tsx`. |
| D.9 Integration and hardening | **HARDENING EVIDENCE RECORDED** under product-lead authorisation; tenant-isolation matrix, append-only privilege correction, security headers, log redaction, accessibility and index hardening verified against hosted PostgreSQL. Release-only items (pooler policy, backup/RPO/RTO, OTel backend, coverage threshold) remain open, so D.9 is not declared fully closed. Evidence in `docs/product/D9_HARDENING_REPORT.md`. | `apps/api/src/security`, `apps/api/src/logger.ts`, `apps/api/src/app.ts`, migrations `20261212000000_hardening_indexes.mjs` and `20261213000000_hardening_append_only_revokes.mjs`, `apps/web/src/accessibility.test.tsx`. |
| D.10 Release preparation | **PREPARATION ARTIFACTS DELIVERED** under product-lead authorisation; environment separation, production config validation, migration/release/incident/backup runbooks and the release acceptance pack are committed. Release-only decisions and product-lead approval remain pending, so D.10 is not declared complete. Evidence in `docs/product/D10_IMPLEMENTATION_REPORT.md`. | `docs/07-operations/*`, `.env.example`, `docs/product/D10_RELEASE_ACCEPTANCE.md`. |

This progress entry records execution status only. It does not change the approved roadmap, requirements, priorities, architecture or product scope.
