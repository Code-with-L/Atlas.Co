# ATLAS — Authoritative Product Requirements Document

**Version:** 1.1 — refined with PD-09 and PD-10  
**Status:** Authoritative product specification for first-release scope. Detailed implementation of conditionally open items remains subject to the decisions in §O.  
**Date:** 02 Dec 2026  
**Product:** ATLAS  
**Owner:** Product lead  
**Document type:** Product authority for Application Flow Specification, Brand & Design Brief and Implementation Plan.

---

## A. Document control

### A.1 Purpose

This document defines what ATLAS is, who it serves, what users can do in the first release, how the approved capabilities behave, which requirements govern them, what is excluded, and how completion is verified. It is the product authority for downstream product-flow, design and implementation-planning documents.

This PRD does not author application screens, workflows beyond the approved capabilities, visual design, database schemas, migrations or implementation tasks.

### A.2 Intended audience

- Product lead and product reviewers.
- Application-flow specification authors.
- Brand and design authors.
- Implementation planners and architecture reviewers.
- Test and release planners.
- Security, operations and governance reviewers.

### A.3 Authority and precedence

1. Product-lead decisions in the current authorisation and in `PRODUCT_DECISIONS.md` PD-01–PD-08.
2. The canonical requirements baseline `PHASE_1_REQUIREMENTS.md` v2.0.
3. Product-lead conflict resolutions stated in §A.6 of this PRD.
4. This PRD for authoritative product interpretation.
5. Approved architecture and Phase 3.5 technology decisions for constraints that shape product behaviour.
6. Validation evidence and source inventories as supporting evidence, not new requirements.

Where historical sources say technology was undecided, Phase 3.5 is the current authority. Historical wording is preserved in the traceability record and is not treated as an open product question.

### A.4 Source references used in this document

- `REQ:Lx-Ly` → `docs/product/PHASE_1_REQUIREMENTS.md`, lines x–y.
- `PD-xx:Lx-Ly` → `docs/product/PRODUCT_DECISIONS.md`, lines x–y.
- `INV` → `docs/product/PRD_SOURCE_INVENTORY.md`.
- `OPEN-PRD` → `docs/product/PRD_OPEN_PRODUCT_DECISIONS.md`.
- `RECON` → `docs/product/PRD_SOURCE_RECONCILIATION_REPORT.md`.
- `OPEN:Lx` → `docs/architecture/PHASE_3_OPEN_DECISIONS.md` Revision 5.
- `T3-xx:Lx` → `docs/architecture/PHASE_3_5_TECHNOLOGY_DECISIONS.md`.
- `BLUEPRINT:§x` → `docs/architecture/ATLAS_ARCHITECTURE_BLUEPRINT.md`.
- `BOUNDARY:§x` → `docs/architecture/DOMAIN_BOUNDARIES.md`.
- `FLOWS:§x` → `docs/architecture/ARCHITECTURE_FLOWS.md`.

### A.5 Verified baseline counts

| Check                 | Verified result                                                                |
| --------------------- | ------------------------------------------------------------------------------ |
| AR identifiers        | 99                                                                             |
| Active requirements   | 98                                                                             |
| AR-087                | Superseded by AR-003; not active                                               |
| NFRs                  | 8                                                                              |
| P0                    | 45                                                                             |
| P1                    | 21                                                                             |
| P2                    | 20                                                                             |
| Future                | 12                                                                             |
| AT-R01–AT-R24         | Original wording unavailable                                                   |
| Original Phase 0 file | Not in repository; §§14–15 reproduced from product-lead-supplied specification |

Source: `REQ` headings, `REQ:L553-L564`, `REQUIREMENT_TRACEABILITY_MATRIX.md:L18-L47`, `PRODUCT_DECISIONS.md:L6`.

### A.6 Binding product-lead conflict resolutions applied

These are applied without reopening them:

1. **AR-005 90% example:** the source AC text is preserved exactly in the appendix. The 90% figure is **illustrative**, not a universal normative notification threshold. Actual budget and threshold values remain open under AD-15.
2. **Historical technology statements:** earlier “technology undecided” statements are historical evidence. Phase 3.5 decisions are current: PostgreSQL family, pg-boss transport, TypeScript/Express, React/Vite/TypeScript, REST/OpenAPI and OTel direction.
3. **Deal vs Opportunity:** Opportunity is the canonical commercial entity. Deal is commercial-stage terminology, not a separate entity or independent first-release model.
4. **Workflow engine:** pg-boss is the selected transport only. ATLAS owns workflow state, semantics, versions, approvals, retries, history, cancellation, idempotency and recovery.
5. **Authentication:** external OIDC is the approved boundary. The concrete identity-provider product remains undecided.
6. **Activities and tasks minimum:** PD-09 defines the first-release minimum without promoting AR-024, AR-036 or other P1 requirements to P0.
7. **Dashboard metrics:** PD-10 defines the first-release metric areas and product-level calculations. Performance, freshness and latency guarantees remain separate technical decisions.

### A.7 Change control

Changes to this PRD require explicit product-lead approval. Changes to approved requirement wording, priority or first-release capability scope must be made in the authoritative requirement source first, then reflected here and in the traceability appendix. Architecture or technology changes do not alter product capability scope unless the product lead explicitly approves a scope change.

No historical source record is deleted or rewritten by this PRD.

---

## B. Executive product definition

### B.1 Product vision

ATLAS gives startups one coherent operating platform for customer relationships, sales work, tasks, dashboards, governed AI agents and basic workflows. Modules share one business foundation, identity model, authorization system and application experience rather than creating separate systems for each function.

### B.2 Product summary

ATLAS is a web-first, modular, agent-first business operating platform for startups. The first release provides twelve user-facing capabilities: organisation registration, authentication, workspace, teams and permissions, customer and company records, leads and opportunities, pipelines, activities and tasks, dashboard, a functional AI agent, basic workflow and audit history.

Agents are managed platform resources with identities, permissions, tools and execution records. They are not chat interfaces attached to a model. Workflows are ATLAS-owned durable business processes; the selected pg-boss transport moves jobs but does not own workflow meaning.

### B.3 Product category

A modular business operating platform, **not a CRM clone** (`PD-02:L15-L18`). CRM and Sales are included modules, but they share identity, permissions, data mechanisms, workflow and agent foundations with the rest of the platform.

### B.4 Initial target market

Startups (`PD-01:L10-L13`). The architecture accommodates larger organisations later, but the first release must not add enterprise-only complexity. Startup-friendly onboarding and pricing are consequences recorded in PD-01; pricing details are not defined by this PRD.

### B.5 Problem being solved

Startups need customer records, sales process tracking, tasks, dashboards, automation and AI assistance in one operating environment. Building separate tools or separate identity and permission systems for each function creates duplicated data, inconsistent authorization and weak auditability. ATLAS addresses this through a shared platform foundation and governed agent/workflow behaviour.

This problem statement is derived from the approved product strategy and capability scope. It is not a market-research claim.

### B.6 Product value proposition

- One organisation and workspace foundation across capabilities.
- Shared business records rather than duplicate module masters.
- Central identity and authorization with explicit deny.
- Governed AI agents that act through recorded identities, scoped tools and approvals.
- Durable basic workflows with versioning, history and recovery.
- Audit history for human, workflow and agent mutations.
- One web application in the first release, with a future desktop client reusing the same APIs and rules.

### B.7 Product principles

1. **One foundation:** no module creates its own identity, audit or workflow subsystem (`PD-02:L15-L18`).
2. **Explicit ownership:** every business resource has tenant ownership (`AR-001`).
3. **Least privilege:** users, agents, services and integrations act through scoped principals (`AR-011`, `AR-012`, `AR-078`).
4. **Default private:** new records are private until access is deliberately widened (`AR-010`).
5. **Agent-first, governed:** model output is never an authority; tools and approvals are governed by ATLAS (`AR-050`, `AR-056`).
6. **Durable workflows:** workflow truth lives in ATLAS, not in the transport (`T3-02`, `T3-04`).
7. **Auditability:** durable audit is separate from operational telemetry (`BLUEPRINT:§11`, `FLOWS:§9`).
8. **Small first release:** exactly twelve user-facing capabilities (`PD-07:L40-L57`).

### B.8 Differentiation and boundaries

ATLAS differs from a conventional CRM by making the shared operating foundation and governed agents first-class product capabilities. It does **not** promise full autonomous agents, complete marketing automation, advanced service operations, a marketplace, a full application builder, extensive mobile, advanced predictive analytics, enterprise self-hosting or a second first-release client.

No market-size, customer-interview, quotation or competitor-performance claim is made here.

---

## C. Users and organisation model

### C.1 Organisation

An organisation is the tenant root. Every persisted business resource belongs to exactly one organisation (`AR-001`). Cross-organisation access exists only through explicitly authorised sharing; unauthorised access must return not-found or forbidden with no field value from the other tenant (`AR-001` AC).

Organisation identity, membership and principal mapping are resolved once per request, job or agent run and propagated to every repository call, background job, integration and tool invocation (`AR-002`). Missing tenant context must fail closed.

### C.2 Workspace

An organisation has one or more named workspaces holding records and configuration (`AR-004`). Workspace is a soft boundary inside the tenant; cross-workspace visibility without a grant fails. Development/test/production promotion gates are not first-release behaviour; they are AR-096 design-for-later.

### C.3 User categories and responsibilities

| Category                  | Responsibility in approved scope                                                                     | Source status                                                                                                                                                      |
| ------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Organisation member       | Authenticated user operating within assigned tenant/workspace permissions.                           | Foundational identity and authorization requirements AR-007–AR-013.                                                                                                |
| Administrator             | Administers organisation-level policy, identity mapping and permissions through governed operations. | Admin surface is part of AR-079 P1; exact first-release administrator capability catalogue is not fully specified. Do not invent detailed admin screens or powers. |
| Team lead                 | May receive team-based grants and individual exceptions.                                             | AR-014 is P1 near-term; not an automatic first-release commitment.                                                                                                 |
| Delegated administrator   | Performs scoped administrative duties without full workspace admin.                                  | AR-016 is P1 near-term; design-for-later.                                                                                                                          |
| Agent identity            | Named least-privilege principal for every agent run.                                                 | AR-011 P0; first-release mandatory.                                                                                                                                |
| Service / system identity | Named principal for explicit system-initiated or integration operations; never implicit superuser.   | AR-007 foundational; AR-078 P0.                                                                                                                                    |
| Integration principal     | Scoped identity for connector or external tool operations.                                           | AR-065 P1 and architecture boundaries; no first-release connector registry commitment.                                                                             |

Exact role titles, onboarding steps, team-lead authority and administrator UI are not established by the source baseline and are not invented here.

### C.4 Authentication versus authorization

Authentication is delegated to an external OIDC identity-provider boundary. ATLAS validates tokens and resolves the human identity. ATLAS owns authorization: organisation → application → object → record → field → action → tool evaluation, with explicit deny overriding grants (`AR-008`, `AR-009`). Policy reasoning is available in protected audit records; external denials expose only an opaque correlation reference (`BLUEPRINT:§6.5`, `FLOWS:§1`).

A concrete OIDC product is not selected. ATLAS must not build custom IAM.

### C.5 Agent and system identities

Every agent run has a recorded, least-privilege identity and never uses an administrator’s or maker’s standing credentials (`AR-011`). Authorization is evaluated per tool operation, not per agent (`AR-012`). System-initiated work uses a named principal with purpose and approval trail, never an undeclared superuser (`AR-078`).

### C.6 Explicit source assumptions not established

- Detailed personas and demographic profiles.
- Exact administrator, team-lead and member role hierarchy beyond source requirements.
- Concrete IdP product, account-recovery UX and MFA policy values.
- Pricing, subscription tiers and usage quotas.
- Specific first-release dashboard metric calculations.
- Detailed task/activity minimum behaviour where AR-024 is P1.

These are not product commitments.

---

## D. Product scope and release strategy

### D.1 Scope table

| #   | First-release capability     | Primary supporting ARs                 | Scope treatment                       | Key dependencies / conditions                                                                                                                                                                                                                                                                                     |
| --- | ---------------------------- | -------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Organisation registration    | AR-001, AR-003, AR-007                 | In scope                              | Tenant root, identity, tenant context. AR-003 is P2 design-for-later, not a first-release isolation-tier product.                                                                                                                                                                                                 |
| 2   | Authentication               | AR-013, AR-007                         | In scope                              | OIDC boundary approved; concrete provider open. SSO/MFA/session/API-token behaviour required by AR-013.                                                                                                                                                                                                           |
| 3   | Workspace                    | AR-004, AR-028, AR-006                 | In scope                              | Tenant context, shared navigation shell, tenant-scoped configuration. Promotion gates excluded.                                                                                                                                                                                                                   |
| 4   | Teams and permissions        | AR-008, AR-010, AR-014, AR-015, AR-016 | In scope with P1 portions conditional | Foundational layered authorization, explicit deny and default-private are P0. Team grants, explainability and delegated admin are P1 near-term.                                                                                                                                                                   |
| 5   | Customer and company records | AR-017–AR-020, AR-026                  | In scope                              | Typed core entities, shared foundation, labelled associations, validation. AR-026 full-text search is P1; first-release search is PostgreSQL indexed filtering only.                                                                                                                                              |
| 6   | Leads and opportunities      | AR-017–AR-019                          | In scope                              | Shared typed records and associations. Opportunity canonical; Deal is a stage term only.                                                                                                                                                                                                                          |
| 7   | Pipelines                    | AR-021, AR-022, AR-033                 | In scope                              | Lists/entries and distinction from filtered views. AR-033 multi-view presentation is P1.                                                                                                                                                                                                                          |
| 8   | Activities and tasks         | AR-017, AR-024; PD-09 minimum          | In scope — minimum defined by PD-09   | Create/view/edit/complete tasks; required title; optional description, assignee, due date and related record; Open/Completed status; overdue by local date. Manual notes/calls/meetings/email interactions with type, summary, actor, timestamp and related record where applicable. AR-024 and AR-036 remain P1. |
| 9   | Dashboard                    | AR-032; PD-10 metrics                  | In scope — metrics defined by PD-10   | Four live areas: open opportunities by pipeline stage; open and overdue task counts; latest activities; recent agent/workflow executions with status. Produces values from persisted records; permission-aware; no placeholders.                                                                                  |
| 10  | Functional AI agent          | AR-011, AR-012, AR-049–AR-056          | In scope; provider conditional        | Managed agent, trust gateway, tools, approvals, traces, budgets and untrusted-input handling. Concrete provider open.                                                                                                                                                                                             |
| 11  | Basic workflow               | AR-038–AR-045                          | In scope                              | ATLAS-owned durable state machine; pg-boss is transport only. Numeric retry values open.                                                                                                                                                                                                                          |
| 12  | Audit history                | AR-073, AR-045, AR-054                 | In scope                              | Append-only audit plus workflow/agent execution records.                                                                                                                                                                                                                                                          |

The twelve capabilities are the only first-release user-facing capabilities (`PD-07:L40-L57`). Architecture foundations are not additional modules.

### D.2 Release priority model

| Priority | Definition                                                                                               | Release treatment                                                                      |
| -------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| P0       | Must be implemented for the approved first release; user-facing capability or non-negotiable foundation. | Mandatory baseline, subject to documented scope.                                       |
| P1       | Near-term; first-release design must not preclude it.                                                    | Not automatically first-release. Conditional where it supports an approved capability. |
| P2       | Design-for-later constraint.                                                                             | Not delivered now; design must not preclude it.                                        |
| Future   | Documented direction only.                                                                               | No first-release implementation commitment.                                            |

Source: `REQ:L37-L46`.

### D.3 Deferred requirement groups

- **P1 Near-term (21):** AR-005, 014, 015, 016, 024, 025, 026, 029, 033, 035, 036, 046, 059, 060, 065, 066, 075, 076, 077, 079, 086.
- **P2 Design-for-later (20):** AR-003, 030, 034, 047, 048, 057, 058, 062, 064, 067, 068, 081, 083, 084, 085, 088, 090, 094, 096, 097.
- **Future (12):** AR-031, 069, 070, 071, 072, 089, 091, 092, 093, 095, 098, 099.

These remain visible in §P with their source wording. They are not promoted by being listed in an architecture document or example.

### D.4 Explicit first-release exclusions

The following are excluded (`REQ:L12-L14`, `PD-04`–`PD-07`, `PHASE_3_5`):

- Full enterprise self-hosting.
- Complete marketing automation.
- Advanced service operations.
- Third-party marketplace.
- Full application builder.
- Extensive mobile.
- Advanced predictive analytics.
- Unrestricted autonomous agents.
- A second client.
- Additional user-facing modules beyond the approved twelve.
- A separate Deal entity.
- Dedicated search infrastructure.
- Redis/cache infrastructure.
- SSR.
- Custom IAM.
- Vendor-specific agent platform.

No example, acceptance criterion or capability description in this PRD grants these capabilities first-release scope.

### D.5 Deployment and client strategy

SaaS is the first-release deployment direction. Customer-controlled deployment is a long-term direction on one shared core, with no full operational self-hosting in the first release (`PD-04`, `PD-05`, `AR-003`, `AR-095`). One web SPA is the only first-release client; desktop later reuses the same APIs, business logic, identity and permissions (`PD-06`, `AR-037`, `AR-088`).

---

## E. Functional capability specifications

Exact source wording for every referenced AR is in §P. The sections below describe product behaviour without inventing screens or implementation designs.

### E.1 Organisation registration

**Purpose and user value.** Establish the tenant root so users and all business resources belong to one organisation, enabling safe multi-tenant operation (`AR-001`, `AR-007`).

**Actors.** Organisation member initiating registration; identity system; ATLAS trust gateway.

**User-visible behaviour.**

- An organisation becomes the ownership root for its persisted business resources.
- Tenant context is resolved from the authenticated principal and propagated through every request, job and tool invocation (`AR-002`).
- Attempts to access another organisation’s record by ID, list, search, export, API or agent tool return not-found or forbidden with no field values from the other tenant (`AR-001`).
- Configuration is tenant-scoped; identical configuration names in different tenants remain isolated (`AR-006`).

**Business rules.**

- Tenant ownership is explicit on every persisted business resource.
- Missing tenant context fails closed.
- No cross-organisation path exists except explicitly authorised sharing.
- Isolation tiers and dedicated/customer-controlled deployment are design-for-later (`AR-003` P2), not first-release products.

**Inputs/outputs.** Known inputs are organisation identity, authenticated principal and tenant context. Outputs are tenant-owned resources, scoped configuration and authorization decisions. Registration screen fields and onboarding steps are not specified by the source.

**Validation/failure.** Cross-tenant access attempts fail with no leaked values; missing context fails closed; cross-tenant configuration reads fail.

**Permissions/boundaries.** Tenant root and trust gateway govern all operations.

**Dependencies.** Identity (`AR-007`), tenant context (`AR-002`), shared configuration (`AR-006`).

**Relevant ARs.** AR-001, AR-002, AR-003, AR-006, AR-007.

**Verification expectations.** Automated cross-surface integration tests for ID, list, search, export, API and agent tool access; missing-context failure test; tenant-scoped configuration test.

### E.2 Authentication

**Purpose and user value.** Let users authenticate once through a standards-based external identity provider while ATLAS controls business authorization.

**Actors.** Human user, external OIDC provider, ATLAS trust gateway, service/agent principals.

**User-visible behaviour.**

- SSO, MFA and session policy are supported through the external OIDC boundary (`AR-013`).
- Per-user API tokens exist and can be rotated without redeploy (`AR-013`).
- Old credentials are rejected after rotation; new credentials succeed (`AR-013` AC).
- No credential appears in source or configuration (`AR-013`, NFR-04).
- Failure paths: invalid token returns 401; missing tenant context fails closed; policy unavailability denies (`FLOWS:§1`).

**Business rules.**

- Authentication is external OIDC; ATLAS owns authorization.
- Provider choice remains open; no custom IAM.
- Service, agent and integration identities are resolved by ATLAS, not treated as shared admin accounts.

**Inputs/outputs.** Token, issuer/audience/identity claims, tenant/workspace context, session decision and opaque denial reference where applicable. Specific claims mapping is an implementation-time decision subject to source acceptance criteria.

**Validation/failure.** Token validation, expiry, revocation propagation, credential scan and rotation test. Denial reveals only an opaque correlation reference externally.

**Permissions/boundaries.** Every request passes the trust gateway; authorization revalidated at execution for queued and long-running work.

**Dependencies.** Organisation identity (`AR-007`), trust gateway (`AR-008`), tenant context (`AR-002`).

**Relevant ARs.** AR-007, AR-008, AR-009, AR-013, AR-078.

**Verification expectations.** Automated security tests and static credential scan; revocation propagation into queued jobs and agent runs.

**Condition.** Concrete IdP product open; provider selection must satisfy the criteria in `OPEN-PRD` §3 and §O.

### E.3 Workspace

**Purpose and user value.** Give each organisation named workspaces that hold records and configuration while preserving one tenant boundary.

**Actors.** Organisation member, administrator where permitted, trust gateway.

**User-visible behaviour.**

- A member can create a second workspace and add a customer record; that record is visible only in its workspace and tenant (`AR-004`).
- Cross-workspace visibility without a grant fails.
- Shared navigation shell remains consistent across modules (`AR-028`).
- Tenant-scoped configuration is read only within the owning tenant (`AR-006`).
- Environment promotion gates are not present.

**Business rules.** Tenant is the hard boundary; workspace is a soft boundary inside it. Promotion gates are AR-096 design-for-later.

**Inputs/outputs.** Workspace name, organisation context, records and configuration. No workspace-management screen design is specified.

**Validation/failure.** Cross-workspace access without grant fails; cross-tenant configuration reads fail.

**Permissions/boundaries.** Workspace visibility is mediated by tenant context and authorization.

**Dependencies.** Organisation registration, tenant context, shared navigation, tenant-scoped configuration.

**Relevant ARs.** AR-004, AR-006, AR-028, AR-096.

**Verification expectations.** Automated workspace isolation test and UI snapshot/consistency check for the shared shell.

### E.4 Teams and permissions

**Purpose and user value.** Control what each principal may do across organisation, application, object, record, field, action and tool layers.

**Actors.** Members, administrators, team leads (near-term), agents, trust gateway.

**User-visible behaviour.**

- Authorization is evaluated server-side on every request across all layers (`AR-008`).
- Explicit deny overrides grants and is explainable in protected policy records (`AR-009`; `AR-015` is P1).
- New records are private by default (`AR-010`).
- Team-based grants and individual exceptions are P1 near-term (`AR-014`).
- Delegated administration is P1 near-term (`AR-016`).
- External denials expose only an opaque correlation reference, not policy IDs or rule names (`BLUEPRINT:§6.5`).

**Business rules.** In-process location grants no trust. Decisions are scoped to original principal, tenant/workspace, operation, resource scope, purpose and correlation. Revocation is revalidated at execution time.

**Inputs/outputs.** Principal, tenant/workspace, operation, resource scope and policy decision. Outputs are allow/deny with audit evidence.

**Validation/failure.** Grant plus matching deny results in denial; denied field values are absent across UI, API, export, search and agent surfaces (`AR-008` AC); default-private records are not visible to ungranted members.

**Permissions/boundaries.** Central trust gateway is the sole authorization authority. Agents never use standing user/admin credentials.

**Dependencies.** Identity, tenant context, audit, agent identity.

**Relevant ARs.** AR-008–AR-016, AR-078.

**Verification expectations.** Automated policy tests, cross-surface security suite and revocation-propagation test.

**Condition.** AR-014, AR-015 and AR-016 are P1; they are not treated as first-release deliverables merely because this capability is in scope.

### E.5 Customer and company records

**Purpose and user value.** Maintain one shared, typed customer/company foundation reused across CRM, Sales, support-oriented design and future modules without duplicate masters.

**Actors.** Members with record permissions, administrators, agents with scoped tools.

**User-visible behaviour.**

- Core entities are strongly typed records with enforced constraints; no universal string-slot store for core fields (`AR-017`).
- A customer created in CRM is the same record with the same ID when opened from Sales or Support (`AR-018`).
- Relationships are typed, labelled, bidirectional and many-to-many (`AR-019`).
- Core fields are typed and validated; invalid values are rejected and the record is unchanged (`AR-020`).
- Bounded JSONB/flexible fields use metadata and structured values; tenant-defined custom objects are future (`AR-099`).
- First-release lookup and filtering use PostgreSQL indexed lookup. Permission-aware full-text search is AR-026 P1; no dedicated search service is introduced.

**Business rules.** One customer/company identity, no module-owned duplicates, typed core fields and tenant-scoped integrity. Deal is not a second entity.

**Inputs/outputs.** Typed field values, labels, associations and validation outcomes. Audit events record mutations.

**Validation/failure.** Wrong-type values rejected; invalid field values leave record unchanged; unauthorised records absent from all surfaces.

**Permissions/boundaries.** Record and field access through trust gateway; tenant/workspace scope on every operation.

**Dependencies.** Typed data foundation, associations, validation, audit.

**Relevant ARs.** AR-017–AR-020, AR-026, AR-099.

**Verification expectations.** Type-validation tests, shared-record integration test, association test, cross-tenant negative tests.

### E.6 Leads and opportunities

**Purpose and user value.** Track commercial records on the same business foundation as customers and companies.

**Actors.** Sales-oriented members, administrators, agents with scoped tools.

**User-visible behaviour.**

- Lead and Opportunity records reuse shared typed entity and association mechanisms (`AR-017`–`AR-019`).
- Opportunity is the canonical typed commercial entity.
- Deal is commercial-stage terminology used in pipeline UI and reporting; it is **not** a separate first-release entity and has no independent lifecycle.
- Contacts can be associated with opportunities with labels such as “Decision Maker” and queried from either side (`AR-019`).

**Business rules.** No duplicate Deal and Opportunity models. No module may create a separate customer or commercial master.

**Inputs/outputs.** Lead/opportunity typed values, associations and lifecycle stage labels. Specific sales stages are not defined by the source.

**Validation/failure.** Invalid typed values rejected; unauthorised records not returned.

**Permissions/boundaries.** Same as customer records.

**Dependencies.** Customer/company records, associations, field validation.

**Relevant ARs.** AR-017, AR-018, AR-019, AR-020.

**Verification expectations.** Shared-record test, association test, canonical-naming review ensuring no separate Deal entity.

### E.7 Pipelines

**Purpose and user value.** Represent process-specific lists and entries over opportunity records without changing master records.

**Actors.** Members using pipeline views, administrators.

**User-visible behaviour.**

- Lists model processes and carry list-only attributes; master records do not gain those fields (`AR-021`).
- Filtered views and explicitly managed lists are distinct: filtered membership changes with record data; managed list membership changes only by explicit action (`AR-022`).
- Table, Kanban, calendar and timeline views over one record set are P1 near-term (`AR-033`), not automatic first-release deliverables.
- A record edited in one view must show the updated value in another view when those views are implemented (`AR-033` AC).

**Business rules.** List-only attributes never mutate master records. Managed lists and filtered views must not be conflated.

**Inputs/outputs.** List membership, list-only attributes, filter definitions and record values. No specific pipeline layout is prescribed.

**Validation/failure.** Master records remain free of list-only fields; manual list removal does not reappear through a filter.

**Permissions/boundaries.** Views and lists are permission-aware; filtered views must not expose unauthorised records.

**Dependencies.** Customer/company records, leads/opportunities, shared query layer.

**Relevant ARs.** AR-021, AR-022, AR-033.

**Verification expectations.** List/view behaviour tests; P1 multi-view tests when implemented.

### E.8 Activities and tasks

**Purpose and user value.** Record and act on work associated with business records, and preserve a chronological context of interactions without confusing that context with the immutable audit trail.

**Actors.** Members, assignees, agents and workflows interacting with records.

**Approved minimum — PD-09.** Capability 8 is in the first release. PD-09 defines its minimum useful behaviour without promoting AR-024, AR-036 or other P1 requirements to P0. Original AR wording, priorities and acceptance criteria remain unchanged in §P.

**Task behaviour.**

- Users can create, view, edit and complete tasks.
- Every task belongs to exactly one organisation and workspace.
- Title is required; description is optional.
- A task may be assigned to an authorised organisation member; unassigned tasks are permitted.
- Due date is optional.
- A task may be associated with a relevant business record.
- Task status is `Open` or `Completed`.
- A task is overdue when it has a due date before the current local date and is not completed.
- All task mutations pass authorization and generate appropriate audit evidence.

**Activity behaviour.**

- Users can manually record notes, calls, meetings and email interactions.
- Email interactions are manually logged records, not sent emails.
- Each activity records its type, summary, actor, timestamp and related business record where applicable.
- Activities appear chronologically in the context of their related records.
- Relevant agent and workflow execution events can appear in activity history.
- Activity history must not be represented as a substitute for the immutable audit trail (`AR-073`).

**Inputs/outputs.** Task title, optional description/assignee/due date/related record, status; activity type, summary, actor, timestamp and related record where applicable. API and UI field details are outside this PRD.

**Validation/failure.** Invalid or unauthorised task/activity operations are denied; unauthorised records remain hidden; work items cannot expose cross-tenant data; mutations produce audit evidence.

**Permissions/boundaries.** Trust gateway, tenant and workspace scope apply to every task and activity. Assignment may widen access only within approved authorization rules.

**Dependencies.** Shared business records, tenant/workspace context, trust gateway, audit, agent/workflow execution records.

**Relevant ARs.** AR-017, AR-024, AR-036; PD-09.

**Verification expectations.** Task CRUD/completion/status/overdue tests; chronological activity-context test; audit evidence for mutations; authorization, tenant and workspace negative tests; test confirming activity history is not used as the audit trail.

**Explicit first-release exclusions.** Integrated email sending or synchronization, Calendar-provider integrations, Automated notification delivery and reminders, Recurring tasks and Advanced task automation are excluded. Notification behaviour remains P1 (`AR-036`) and is not promoted.

### E.9 Dashboard

**Purpose and user value.** Give users a live, permission-aware view of pipeline, tasks, recent activity and agent/workflow outcomes.

**Actors.** Members with dashboard access.

**Approved metrics — PD-10.** Product-level metric definitions are resolved; AR-032 wording and priority remain unchanged in §P.

**Pipeline area**

- Count of open opportunities grouped by pipeline stage.

**Tasks area**

- Count of open tasks.
- Count of overdue tasks, using the PD-09 definition of overdue.

**Recent activity area**

- Chronological display of the latest activity entries.
- Show activity type, actor, timestamp and related record where permitted.

**Agent and workflow outcomes area**

- Recent agent and workflow executions.
- Visible execution status, including running, awaiting approval, completed and failed where applicable.

**Shared dashboard rules.**

- All values derive from persisted live records.
- All queries respect organisation, workspace and record-level permissions.
- No hardcoded or placeholder metrics.
- Empty states accurately represent absence of data.
- Dashboard metrics never expose records the user cannot access.
- No arbitrary business-performance targets or claims are made.

**Inputs/outputs.** Persisted opportunity, task, activity and execution records; dashboard outputs limited to permitted data. No specific layout or visual design is defined here.

**Validation/failure.** Seeded records across the four areas produce correct live values; unauthorized records are absent; empty states are accurate; static or placeholder output fails.

**Permissions/boundaries.** Tenant, workspace and record-level authorization apply to every dashboard query.

**Dependencies.** Records, pipelines, tasks/activities, workflow and agent execution records, trust gateway.

**Relevant ARs.** AR-032; PD-10.

**Verification expectations.** Automated integration test with seeded records; permission-aware negative tests; empty-state tests; no invented performance, freshness or latency target.

### E.10 Functional AI agent

**Purpose and user value.** Provide a governed, managed agent that can perform scoped business operations under recorded identity and approval controls. See §G for the full product requirements.

**Actors.** Requesting user/trigger, agent principal, trust gateway, approver, provider adapter, tool operation layer.

**User-visible behaviour.**

- Authorised administrators can create, configure, inspect, execute, disable and audit an agent (`AR-049`).
- Unauthorised users are denied create/configure/disable operations (`AR-049` AC).
- Every run has a named least-privilege agent identity (`AR-011`).
- Tool calls are authorized per operation (`AR-012`).
- Sensitive actions require human approval (`AR-053`).
- Execution traces record context, chosen actions, changes, actor and outcome (`AR-054`).
- Untrusted trigger payloads, documents and tool outputs cannot cause unlisted tool calls (`AR-056`).

**Business rules.** Deterministic paths are preferred; model calls occur only where reasoning is required (`AR-051`). The model is not an authority. Approval binds the exact normalized operation. Budgets and kill switch halt execution (`AR-055`).

**Inputs/outputs.** Trigger, agent version, permission-filtered context, normalized tool proposal, approval decision, tool result and trace. Provider-specific formats stay inside adapters.

**Validation/failure.** Tool-level denial, approval-fingerprint mismatch, budget halt, untrusted-input denial and failed-run recording.

**Permissions/boundaries.** Trust gateway governs every model and tool call; no raw storage access; no unrestricted autonomous execution.

**Dependencies.** Trust gateway, agent registry, tools, workflow for approval waits, audit, provider adapter.

**Relevant ARs.** AR-011, AR-012, AR-025, AR-049–AR-056, AR-060.

**Verification expectations.** Authorised CRUD/execute/disable/audit test, security tests, adversarial input tests, approval-change rejection, adapter swap test when a second provider is introduced.

**Condition.** Concrete provider open; pricing, retention, residency, rate limits and contract terms must be verified before vendor lock.

### E.11 Basic workflow

**Purpose and user value.** Run durable business processes with approvals, retries, versioning and history. See §H for full product requirements.

**Actors.** Workflow author/admin, trigger source, approver, worker, operator inspecting history.

**User-visible behaviour.**

- Workflow instances persist state and survive process restart, including waits (`AR-038`).
- Publishing creates an immutable definition version; a run started on version 1 remains on version 1 if version 2 is published (`AR-039`).
- Supported trigger types are record events, schedule, manual and internal events; external webhook triggers are deferred (`AR-040`, `AR-062`).
- Actions and subflows have typed inputs/outputs (`AR-041`).
- Approval steps pause and resume instances only after an authorised decision (`AR-042`).
- Failures are classified; transient failures retry with backoff; permanent failures are preserved for inspection (`AR-043`).
- Retryable operations are idempotent (`AR-044`).
- Per-run and per-step history records inputs, outputs, decisions and actor identity (`AR-045`).

**Business rules.** ATLAS owns instance state transitions. pg-boss delivers jobs only. A transport event may request a transition; only ATLAS validates and persists it.

**Inputs/outputs.** Trigger, pinned definition version, typed action inputs, approval decision, step outputs and history records.

**Validation/failure.** Duplicate delivery must not duplicate a step; commit uncertainty resolved through idempotency and reconciliation; cancellation checked before external calls; definition changes never silently swap in-flight versions.

**Permissions/boundaries.** Tenant context and authorization revalidated at execution. Revoked principals cause denial and audit, not execution.

**Dependencies.** Trust gateway, audit, outbox/inbox, pg-boss transport.

**Relevant ARs.** AR-038–AR-045.

**Verification expectations.** Forced-restart test, version-pin test, approval test, duplicate-delivery idempotency test, dead-letter inspection, execution-history test.

**Condition.** Numeric retry, backoff and expiry values are AD-15 product decisions.

### E.12 Audit history

**Purpose and user value.** Provide durable evidence of human, workflow, agent and integration mutations.

**Actors.** Authorised auditors/admins, all mutation-producing principals.

**User-visible behaviour.**

- Audit events are append-only; API attempts to update or delete them fail (`AR-073`).
- Workflow and agent execution records capture actor, input, output, decision and outcome (`AR-045`, `AR-054`).
- Denials and policy decisions are recorded in protected audit evidence (`BLUEPRINT:§6.5`).
- Durable audit is distinct from operational telemetry (`FLOWS:§9`).

**Business rules.** Audit is immutable evidence; operational logs may be sampled and never substitute for audit. Tenant tagging is required for structured logs on mutations (NFR-05).

**Inputs/outputs.** Actor, tenant, action, resource version, correlation ID, decision and outcome. Exact retention is open.

**Validation/failure.** Update/delete attempts fail; missing audit for a committed mutation fails acceptance.

**Permissions/boundaries.** Audit access is protected; external denial reasoning remains opaque.

**Dependencies.** All capabilities, trust gateway, workflow and agent execution records.

**Relevant ARs.** AR-045, AR-054, AR-073, NFR-05.

**Verification expectations.** Append-only API test, trace completeness test, log-schema assertion.

---

## F. Shared platform requirements

These are cross-capability product requirements. Architecture mechanisms are cited only where needed to clarify product behaviour.

### F.1 Organisation and tenant isolation

Every business resource has tenant ownership (`AR-001`). Tenant context is resolved once per request/job/agent run and propagated everywhere (`AR-002`). Cross-tenant access fails closed across UI, API, export, search, agent tools and background jobs. RLS is defence-in-depth, not the sole boundary; application authorization, tenant-scoped keys and non-privileged roles remain mandatory.

### F.2 Shared data ownership

Data Foundation provides mechanisms; CRM & Sales and Work Management own business truth (`BOUNDARY:§2`). No module creates duplicate identity, audit or workflow systems or its own customer master (`AR-018`, `PD-02`).

### F.3 Authentication and session management

External OIDC authenticates humans; ATLAS validates tokens and manages tenant-aware identity mapping. Session policy, MFA and API-token rotation are required by AR-013. Concrete IdP product is open. Revocation must affect requests, queued jobs, workflows and agent runs (`FLOWS:§8`).

### F.4 Authorization and explicit deny

The trust gateway evaluates org → application → object → record → field → action → tool on every request and internal operation (`AR-008`). Deny overrides grants (`AR-009`). New records are private (`AR-010`). In-process calls are not inherently trusted (`FLOWS:§2`).

### F.5 Record privacy and access boundaries

Unauthorised field or record values must be absent in UI, API, export, search and agent surfaces (`AR-001`, `AR-008`). Workspace visibility requires a grant (`AR-004`).

### F.6 Validation and data integrity

Typed core fields reject invalid values without changing records (`AR-017`, `AR-020`). Tenant-scoped foreign keys and composite uniqueness prevent cross-tenant references by construction (`BLUEPRINT:§5.2`). Schema changes are versioned and migration-safe (`AR-023`). The migration runner product is open; SQL-first approach is approved.

### F.7 Audit history

Append-only audit covers mutations, decisions, approvals and execution records (`AR-073`, `AR-045`, `AR-054`). Durable audit and operational telemetry are separate (`FLOWS:§9`).

### F.8 Agent identity and tool authorization

Every agent run uses a named principal (`AR-011`) and every tool call is authorized per operation (`AR-012`). Agents cannot bypass the gateway or use raw storage access.

### F.9 Approval and execution controls

Sensitive agent/workflow operations require approval (`AR-042`, `AR-053`). Approval binds the exact operation fingerprint; material change invalidates it (`FLOWS:§4`). Replay uses current permissions, tenant revalidation, stable idempotency keys, immutable original history and durable audit (§O replay defaults).

### F.10 Workflow durability and recovery

ATLAS owns durable instance state, versions, transitions and history. pg-boss transports jobs only. Outbox/inbox patterns provide pending-event durability and duplicate suppression at the product level (`FLOWS:§5`).

### F.11 API and integration boundaries

Versioned REST `/v1` and OpenAPI are the external contract (`AR-061`, AD-08). UI, API, workflow actions and agent tools resolve to one operation layer (`AR-063`). Webhooks and MCP are P2 design constraints, not first-release products (`AR-062`, `AR-064`).

### F.12 Error handling

Public errors must be consistent and must not expose stack traces, internal policy structure or cross-tenant data. Denials return opaque correlation references externally. Invalid tokens return 401; missing tenant context fails closed; policy unavailability denies (`FLOWS:§1`).

### F.13 Observability and operational visibility

OpenTelemetry direction governs traces, metrics and logs. Structured logs are tenant-tagged on mutations (NFR-05). Operational visibility is diagnostic and is not a durable audit substitute. Telemetry backend and sampler are implementation choices, not product features.

### F.14 Accessibility and responsive web

The first-release web client must work at desktop and mobile browser widths (`AR-037`, 1440px/390px stated in source AC) and comply with the shared design tokens (NFR-08). Detailed accessibility thresholds beyond source requirements are not invented.

### F.15 Task, activity and dashboard shared rules

Tasks belong to one organisation and workspace; task mutations pass authorization and produce audit evidence. Activities record type, summary, actor, timestamp and related record where applicable, appear chronologically in record context, and do not replace immutable audit evidence. Dashboard values derive from persisted live records, respect organisation/workspace/record-level permissions, have accurate empty states, and never expose inaccessible records (PD-09, PD-10, AR-032).

---

## G. AI agent product requirements

### G.1 Managed agent identity and registry

An agent is a platform record with identity, instructions, tool allowlist, knowledge references, model setting, autonomy tier, budget, enabled/disabled state and execution history (`AR-049`). Authorised users can create, configure, inspect, execute, disable and audit it; unauthorised users are denied those operations.

### G.2 Provider-independent runtime direction

ATLAS owns the orchestration loop and provider adapters use a normalized tool schema. Provider-specific formats, token accounting units and tool-call shapes do not leak into core business logic (`AR-060`, `T3-13`). No model provider is selected by this PRD.

### G.3 Tool registration and authorization

Purpose-specific tools declare risk tier, permission scope and input schema (`AR-052`). A tool without these attributes is rejected. Every tool call is authorized as an exact operation with exact parameters (`AR-012`, `AR-056`). Vendor server tools that execute outside ATLAS are external capabilities requiring explicit approval; they are not ATLAS business tools.

### G.4 Least privilege

Agent runs never use an administrator’s or maker’s standing credentials (`AR-011`). Tool access is limited to the registered allowlist. Context is permission-filtered by record and field policy. Service and system identities are named and auditable (`AR-078`).

### G.5 Context and data-access boundaries

Retrieved context, documents and tool outputs are untrusted (`AR-056`). Context assembly must respect tenant, record and field permissions (`AR-050`). Agents have no raw storage access. Semantic metadata for agents is P1 (`AR-025`) and not an automatic first-release commitment.

### G.6 Human approval and exact-operation binding

Sensitive operations are blocked until an authorised human approves (`AR-053`). Approval records bind requesting principal, agent ID/version, tool identity/version, exact normalized parameters, target resource identity/version, tenant/workspace, authorization reference and expiry (`FLOWS:§4`). A materially changed or expired approval cannot be reused. One-time approval tokens prevent duplicate admission.

### G.7 Execution history and auditability

Each run records retrieved context, chosen actions, changes, actor and outcome (`AR-054`). Tool execution and ledger writes use durable intent/outbox coordination; crash after an external side effect is reconciled using fingerprint and idempotency key. Durable agent traces are distinct from operational telemetry.

### G.8 Failure, retry and reconciliation

Provider failure is handled by adapters with failed runs recorded (`BLUEPRINT:§7.4`). Retryable operations use stable idempotency keys. External side effects cannot be atomically committed with PostgreSQL; uncertain outcomes are reconciled and unresolved cases require human follow-up. Numeric retry values remain AD-15 decisions.

### G.9 Prompt-injection and untrusted-input boundaries

Trigger payloads, retrieved documents and tool outputs cannot select unlisted tools or widen parameters (`AR-056`). A request to email data to an external address through an unlisted tool is denied and logged. Model output is never an authorization decision.

### G.10 Prohibition on unrestricted autonomous execution

Unrestricted autonomous agents are explicitly excluded from the first release (`REQ:L14`). Every agent action passes the trust gateway, tool registry, approval tier where required, budget/kill switch and execution record.

### G.11 Conditions

- Concrete provider and version open.
- Agent token/step budgets open under AD-15.
- Approval expiry values open under AD-15.
- AR-025 semantic metadata and AR-060 provider portability are P1 design constraints.

---

## H. Workflow product requirements

### H.1 Definition and lifecycle

A published workflow definition version is immutable; draft/published/active states are supported (`AR-039`). Running instances pin their definition version. Multi-agent orchestration and AI-generated drafts are P2 design-for-later (`AR-047`, `AR-057`).

### H.2 Triggers and actions

Supported first-release trigger types are record events, schedule, manual and internal events (`AR-040`). External webhook triggers are deferred (`AR-062`). Actions and subflows have typed inputs and outputs; invalid input types fail before activation (`AR-041`).

### H.3 Approvals and human intervention

Approval steps pause instances until an authorised decision (`AR-042`). Duplicate approval submissions are rejected through state transition and one-time token rules (`FLOWS:§5`). Original history remains immutable.

### H.4 Execution history

Per-run and per-step records capture input, output, decision and actor (`AR-045`). History is appended at each transition and is not reconstructed from logs.

### H.5 Retry and failure handling

Transient failures retry with backoff; permanent failures are classified and preserved (`AR-043`). Numeric retry counts, backoff values and job expiry are AD-15 decisions. Dead-letter handling is a product-visible failure destination; pg-boss supplies transport primitives but not workflow classification policy.

### H.6 Cancellation and versioning

Cancellation sets a cancellation boundary; running steps check before external calls (`FLOWS:§5`). Completed external effects are compensated where supported or recorded for human follow-up. Definition changes affect new instances only.

### H.7 Idempotency and duplicate delivery

Retryable operations are idempotent (`AR-044`). Duplicate transport delivery is removed by ATLAS inbox/deduplication, not by assuming the transport is exactly-once. Stable idempotency keys survive retries and replay.

### H.8 Authorization revalidation

Tenant context and authorization are revalidated at execution time (`FLOWS:§6`, `FLOWS:§8`). Revoked principals cause deny and audit rather than execution. Workers receive only permissions in the scoped decision.

### H.9 Outbox, inbox and recovery

State changes and outbox rows commit together; a relay publishes pending events. Inbox records deduplicate inbound events. Recovery resumes from persisted state, not transport logs. Phase 3.4 showed database restart recovery with pg-boss; ATLAS still owns the recovery semantics.

### H.10 External-side-effect limitation

ATLAS cannot atomically commit a third-party API effect with its own database transaction. Stable external idempotency keys, outcome reconciliation and human review for non-idempotent systems are required. No exactly-once external guarantee is promised.

### H.11 ATLAS versus pg-boss boundary

| ATLAS owns                                        | pg-boss provides           |
| ------------------------------------------------- | -------------------------- |
| Business workflow state and validated transitions | Job delivery               |
| Definition versions and pinning                   | Queue storage              |
| Approval records and fingerprints                 | Retry transport primitives |
| Cancellation semantics                            | Dead-letter primitives     |
| Execution history                                 | Scheduling/delayed jobs    |
| Idempotency, inbox/outbox and reconciliation      | At-least-once job movement |
| Authorization revalidation                        | No business authorization  |
| Recovery semantics                                | Connection/job recovery    |

pg-boss is not the workflow engine and never becomes authoritative for business state.

---

## I. Non-functional requirements

All eight NFRs are reproduced exactly from `REQ:L555-L564`.

### NFR-01

- **Requirement statement:** "All P0 requirements covered by automated tests before sign-off"
- **Rationale:** Release sign-off must be evidence-based.
- **Scope:** All P0 requirements across capabilities and foundations.
- **Verification method:** "CI report listing each P0 ID with a passing test; unresolved: exact coverage threshold"
- **Approved target/threshold:** None.
- **Open target:** Exact coverage threshold remains open under AD-15.

### NFR-02

- **Requirement statement:** "No request path bypasses tenant context or authorization"
- **Rationale:** Tenant isolation and central authorization are non-negotiable.
- **Scope:** UI, API, export, search, agent tools, workers and internal calls.
- **Verification method:** "Automated cross-surface security suite (AR-001/002/008)"
- **Approved target/threshold:** No numeric threshold; fail-closed behaviour required.
- **Open target:** None recorded beyond test implementation detail.

### NFR-03

- **Requirement statement:** "All external inputs treated as untrusted"
- **Rationale:** Webhooks, triggers and tool outputs can carry adversarial instructions.
- **Scope:** External triggers, retrieved documents, tool outputs and future webhooks.
- **Verification method:** "Adversarial test suite for webhooks, triggers, tool outputs (AR-056)"
- **Approved target/threshold:** None.
- **Open target:** None recorded.

### NFR-04

- **Requirement statement:** "Secrets from managed store only; rotation without redeploy"
- **Rationale:** Credentials must not be hardcoded or require redeployment to rotate.
- **Scope:** All secrets used by application, worker, agents and integrations.
- **Verification method:** "Static credential scan + rotation integration test"
- **Approved target/threshold:** None.
- **Open target:** Concrete secrets adapter product is an implementation choice.

### NFR-05

- **Requirement statement:** "Structured, tenant-tagged logs on every mutation"
- **Rationale:** Mutations must be diagnosable without losing tenant attribution.
- **Scope:** All committed mutations.
- **Verification method:** "Log schema assertion in integration tests"
- **Approved target/threshold:** None.
- **Open target:** Log retention is open under AD-15; durable audit retention is separate.

### NFR-06

- **Requirement statement:** "Documented API contract with versioning/deprecation policy"
- **Rationale:** Versioned REST is the integration boundary.
- **Scope:** Public `/v1` API.
- **Verification method:** "Contract test + published document review"
- **Approved target/threshold:** None.
- **Open target:** Deprecation policy details are to be defined in implementation planning, not invented here.

### NFR-07

- **Requirement statement:** "Graceful degradation under budget exhaustion; no silent failure"
- **Rationale:** Budget exhaustion must be observable and safe.
- **Scope:** API, workflow and agent budget boundaries.
- **Verification method:** "Fault-injection test at soft/hard budget boundaries"
- **Approved target/threshold:** None.
- **Open target:** Budget numbers and reset semantics remain AD-15 decisions.

### NFR-08

- **Requirement statement:** "Design system compliance across all modules (Phase 0 tokens)"
- **Rationale:** One web experience requires consistent visual tokens.
- **Scope:** All modules in the web SPA.
- **Verification method:** "UI snapshot assertions against token values"
- **Approved target/threshold:** Phase 0 token values are approved; no numeric accessibility target invented.
- **Open target:** Detailed brand guidance belongs to the later Brand & Design Brief.

`REQ:L566` explicitly leaves performance latency, RPO/RTO, concurrency limits, recursion cap and agent token/step budgets unresolved. This PRD supplies no values.

---

## J. Data and business concepts

This section defines product meaning only. It does not design physical tables, columns or migrations.

| Concept            | Product-level meaning                                                                                                                                                                                              | Source basis                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
| Organisation       | Tenant root; every persisted business resource belongs to exactly one organisation.                                                                                                                                | AR-001                      |
| Workspace          | Named scope inside an organisation holding records and configuration; soft boundary within tenant.                                                                                                                 | AR-004, AR-006              |
| User               | Authenticated human principal mapped to organisation/workspace membership and policy.                                                                                                                              | AR-007, AR-013              |
| Team               | Grouping used for grants and exceptions; team-based grants are P1.                                                                                                                                                 | AR-014                      |
| Customer / company | Shared typed business record reused across modules; one master, no module-owned duplicate.                                                                                                                         | AR-017, AR-018              |
| Lead               | Typed commercial record on the shared business foundation.                                                                                                                                                         | AR-017–AR-019               |
| Opportunity        | **Canonical** typed commercial entity.                                                                                                                                                                             | Phase 3.5 T3-19             |
| Deal               | Commercial-stage terminology only; not a separate entity or independent model.                                                                                                                                     | Phase 3.5 T3-19             |
| Pipeline           | Process-specific list/entry structure over records with list-only attributes.                                                                                                                                      | AR-021                      |
| Stage              | Commercial state represented on Opportunity; no separate Deal lifecycle.                                                                                                                                           | T3-19                       |
| Activity           | Manually recorded note, call, meeting or email interaction with type, summary, actor, timestamp and related record where applicable; email is logged, not sent; activity history is not the immutable audit trail. | PD-09, AR-024               |
| Task               | Work item with required title, optional description/assignee/due date/related record, and status Open or Completed; overdue when due date precedes the current local date and task is not completed.               | PD-09, Capability 8, AR-024 |
| Agent              | Managed platform resource with identity, instructions, tools, version, autonomy tier, budget, enabled state and execution history.                                                                                 | AR-049                      |
| Workflow           | ATLAS-owned durable definition/instance with versions, transitions, approvals, retries and history.                                                                                                                | AR-038–AR-045               |
| Audit event        | Append-only evidence of a mutation, decision, approval or execution outcome.                                                                                                                                       | AR-073, AR-045, AR-054      |

No universal string-slot model is used for core fields. Bounded flexible fields are mechanism-level and do not create tenant-defined custom objects in the first release (`AR-020`, `AR-099`).

---

## K. UX and interaction principles

These are product-level expectations only. No screens, layouts, wireframes or final styling are defined here.

1. **Consistent web application:** one shell, navigation and visual token set across modules (`AR-028`, NFR-08).
2. **Clear navigation and information hierarchy:** users move between organisation, workspace, records, pipelines, dashboard and governance areas without a second login.
3. **Progressive complexity:** everyday work is separated from administration; detailed progressive-disclosure behaviour is P1 (`AR-029`).
4. **Accessible interactions:** accessibility is required by the quality baseline; specific target conventions belong to later design work.
5. **Responsive web behaviour:** core record and dashboard pages usable at desktop and mobile browser widths (`AR-037`).
6. **Consistent states:** loading, empty, success and error states must be clear and must not expose hidden data or internal policy structure.
7. **Permission-denied behaviour:** external denial exposes an opaque correlation reference; no field values from denied resources. Internal audit records the policy reason.
8. **Visible agent execution and approval states:** users can see when an agent is awaiting approval, running, completed, failed or halted; detailed UI design is deferred.
9. **Clear workflow execution status:** workflow instances expose state, step outcome and history to authorised users.
10. **No invented screens:** Application Flow Specification and Brand & Design Brief will define journeys and visual design.

---

## L. Acceptance and release criteria

### L.1 Requirement completion

A requirement is complete only when:

- Its source acceptance criteria pass in an automated or documented verification appropriate to the requirement.
- Actual behaviour, persistence and failure paths are covered.
- Authorization and tenant boundaries are tested where relevant.
- Evidence is linked to the requirement ID.
- Any open conditional value is either resolved or explicitly accepted by the product lead for that release task.

### L.2 Capability-level acceptance

Each of the twelve capabilities must be functional, persistent and tested (`PD-08`). A UI presence alone is not completion. Capability acceptance must cover:

- User-visible behaviour from §E.
- Mandatory P0 requirements mapped to that capability.
- Cross-surface authorization.
- Audit evidence for mutations.
- Conditional decision status for agent provider and IdP product where applicable.
- PD-09 minimum behaviour for capability 8 and PD-10 metric definitions for capability 9 are now resolved product decisions, not open conditions.

### L.3 Cross-tenant security acceptance

- No cross-organisation field value appears via ID, list, search, export, API, agent tool or worker job (`AR-001`).
- Missing tenant context fails closed (`AR-002`).
- Workspace access without grant fails (`AR-004`).
- Tenant-scoped configuration reads are isolated (`AR-006`).
- Cross-surface security suite passes (NFR-02).

### L.4 Authorization and agent safety acceptance

- Grant plus deny results in denial (`AR-009`).
- Default-private records remain private (`AR-010`).
- Agent runs have named identities and tool-level authorization (`AR-011`, `AR-012`).
- Untrusted inputs cannot invoke unlisted tools (`AR-056`).
- Sensitive operations require approval with exact fingerprint binding (`AR-053`).
- Budgets and kill switch halt agent runs (`AR-055`); numeric values remain conditional.
- No unrestricted autonomous agent is present.

### L.5 Workflow reliability acceptance

- Instances persist and survive restart, including waits (`AR-038`).
- Definition versions remain pinned (`AR-039`).
- Approval waits resume only after authorised decisions (`AR-042`).
- Duplicate delivery produces no duplicate business effect (`AR-044`).
- Execution history is complete (`AR-045`).
- Cancellation and external-effect limitations are recorded and enforced.
- pg-boss is demonstrated as transport only; ATLAS state remains authoritative.

### L.6 Audit completeness

- Audit events are append-only and cannot be updated or deleted through APIs (`AR-073`).
- Workflow and agent execution records include actor, input, output, outcome and decisions where applicable (`AR-045`, `AR-054`).
- Structured logs are tenant-tagged on mutations (NFR-05).
- Durable audit and telemetry remain separate.

### L.7 NFR verification

All eight NFRs in §I must have defined verification evidence. NFR-01’s coverage threshold remains open; the CI report per P0 ID is still required.

### L.8 Release blockers

Release is blocked if:

- Any P0 requirement fails its acceptance criteria.
- Any approved capability is absent or non-persistent.
- Cross-tenant exposure exists.
- Agent authorization, approval or untrusted-input controls fail.
- Workflow durability, idempotency or history fails.
- Audit events are mutable or missing for committed mutations.
- A required NFR verification cannot be performed.
- An open decision required by a capability is unresolved and no product-lead exception exists.

### L.9 Conditions for declaring first release ready

All §L.1–L.8 criteria pass; the twelve capabilities are present; exclusions in §D.4 remain excluded; unresolved decisions in §O are either resolved, conditionally accepted, or explicitly deferred without breaking mandatory acceptance.

### L.10 Activities and tasks acceptance (PD-09)

Capability 8 is accepted only when PD-09 task operations, status/overdue rules, tenant/workspace ownership, authorization, audit evidence and manually recorded activity behaviour pass verification. Activity history must not be presented as the immutable audit trail. Excluded integrations, reminders, recurring tasks and advanced automation must not enter first-release scope.

### L.11 Dashboard acceptance (PD-10)

Capability 9 is accepted only when all four PD-10 areas render correct values from persisted records, respect permissions, show accurate empty states and expose no inaccessible records. Static or placeholder values fail. No performance, freshness or latency target is inferred.

---

## M. Success measures

No baselines or numeric targets are invented. Measures are grouped by what can be responsibly defined now.

### M.1 Measures definable now

- **Capability acceptance completion:** count of approved capabilities whose P0 acceptance evidence passes.
- **Tenant-isolation result:** pass/fail outcome across all defined cross-surface negative tests.
- **Authorization correctness:** pass/fail outcome for grant/deny, default-private and opaque-denial tests.
- **Agent governance completeness:** presence of identity, tool authorization, approval binding, trace and budget/kill behaviour in tests.
- **Workflow reliability outcome:** pass/fail for restart, duplicate-delivery, version-pin, approval and history tests.
- **Audit completeness:** percentage of committed mutations with matching append-only audit evidence, reported without inventing a target.
- **NFR evidence status:** each NFR has verification evidence or an explicit open decision.
- **Task completeness:** PD-09 task operations, status and overdue rules pass defined tests.
- **Dashboard correctness:** PD-10 areas derive from live records, respect permissions and show accurate empty states.

### M.2 Measures requiring instrumentation

- Time from organisation registration to first successful workspace record creation.
- Frequency and outcome of permission denials by surface.
- Agent run outcomes by approval tier and failure class.
- Workflow retry, dead-letter and recovery outcomes.
- API error classes and user-visible denied operations.
- Dashboard open opportunities by stage, open/overdue task counts and latest activity/execution status as observed from live records.

These can be measured once instrumentation exists; no target is set here.

### M.3 Measures requiring product-lead decisions

- Published budget and quota values.
- Approval expiry and agent token/step budgets.
- RPO/RTO, retention and coverage thresholds.
- Pricing and packaging measures.

### M.4 Measures needing real customer usage

- Retention and repeat usage of customer records, pipelines and tasks.
- Practical value of agent assistance in real workflows.
- Adoption of approval and workflow capabilities.
- Startup onboarding effectiveness.

No target, benchmark or customer quotation is claimed.

---

## N. Dependencies, risks and constraints

### N.1 Capability dependencies

- Tenancy and identity precede every capability.
- Authorization precedes records, agents, workflows and dashboard.
- Typed data foundation precedes customer records, leads, opportunities, pipelines and dashboard.
- Trust gateway precedes functional AI agent.
- Operation layer precedes API, UI, workflow tools and future MCP.
- Audit and execution history depend on all mutation-producing capabilities.
- Workflow and agent approvals depend on identity, policy and audit.

Source: `REQ:L570-L577`.

### N.2 Architecture and technology constraints

- Modular monolith; no premature microservices.
- PostgreSQL family; pg-boss transport only.
- TypeScript/Express backend; React/Vite/TypeScript SPA; REST/OpenAPI; OTel direction.
- SQL-first versioned migrations; pg-boss owns its internal schema migrations.
- One versioned release with application and worker roles.
- No dedicated search infrastructure, Redis cache, SSR, custom IAM or vendor-specific agent platform.

These constrain product delivery and are not new product features.

### N.3 Security and tenant-isolation risks

- Application-level authorization is mandatory; RLS is defence-in-depth only.
- Session-level tenant context is unsafe under pooling; transaction-local context required.
- Privileged runtime roles can bypass RLS.
- Cross-tenant FK/unique side channels must be prevented by tenant-scoped keys.
- Revocation must be revalidated in queued and long-running work.

### N.4 Agent and provider risks

- Provider pricing, retention, training terms, residency, rate limits and availability are unverified.
- Vendor server tools execute outside ATLAS trust boundary.
- Prompt injection and untrusted tool outputs remain active risks.
- Numeric budgets and approval expiry are open.
- No unrestricted autonomous execution is allowed.

### N.5 Workflow and external-side-effect risks

- Duplicate delivery is expected; consumers must be idempotent.
- External effects cannot be atomically committed with PostgreSQL.
- `UNKNOWN` outcomes require reconciliation before unsafe re-execution.
- Non-idempotent external integrations require human follow-up.
- Numeric retry/backoff values are open.

### N.6 Identity-provider dependency

The first release depends on an external OIDC provider. Concrete product, operation model, MFA/recovery details and residency implications remain open. Custom IAM is excluded.

### N.7 Operational and deployment constraints

- SaaS first; customer-controlled deployment future only.
- Backup/restore behaviour is required but RPO/RTO and retention are open.
- Test coverage threshold is open.
- Production PgBouncer policy is open.
- Health/readiness probes are P1, not a first-release product promise.

### N.8 Known evidence gaps

- Original Phase 0 file absent.
- AT-R01–AT-R24 wording unavailable.
- Independent monday.com study absent.
- Concrete IdP and AI provider evidence absent.
- No numeric AD-15 targets.
- AR-035, AR-036, AR-086, AR-091 and AR-095–AR-099 have source-incomplete substantive statements.

---

## O. Open decisions register

Categories:

1. **Resolved product decisions** are binding and not open.
2. **Implementation choices already selected** are binding for planning with recorded conditions.
3. **Unresolved decisions** remain open and are assigned to a future decision stage.

### O.1 Resolved product decisions — not open

| Decision                                          | Status                      | Source                         |
| ------------------------------------------------- | --------------------------- | ------------------------------ |
| Startups; modular operating platform; agent-first | Resolved                    | PD-01–PD-03                    |
| Web-first; one web client; desktop later          | Resolved                    | PD-06                          |
| Exactly twelve first-release capabilities         | Resolved                    | PD-07                          |
| Opportunity canonical; Deal terminology only      | Resolved                    | T3-19:L44, OPEN:L16            |
| Full self-hosting excluded from first release     | Resolved                    | PD-05                          |
| AR-005 90% illustrative                           | Resolved for interpretation | Product-lead instruction; §A.6 |
| Minimum first-release activities and tasks        | Resolved                    | PD-09; §E.8/L.10               |
| First-release dashboard metrics                   | Resolved                    | PD-10; §E.9/L.11               |
| External OIDC boundary; no custom IAM             | Resolved boundary           | T3-12:L37                      |

### O.2 Selected implementation choices — not product features

| Choice                                      | Status                  | Condition                                                    |
| ------------------------------------------- | ----------------------- | ------------------------------------------------------------ |
| PostgreSQL family                           | Selected                | Operational roles, pooling and HA remain separate decisions. |
| pg-boss 12.40.0                             | Selected transport only | ATLAS owns workflow semantics.                               |
| TypeScript/Express/REST/OpenAPI             | Selected                | Supporting package versions open.                            |
| React/Vite/TypeScript SPA                   | Selected                | Support-library products open.                               |
| OpenTelemetry direction                     | Selected                | Backend/exporter/sampler open.                               |
| SQL-first migrations                        | Selected approach       | Runner product/licence open.                                 |
| PostgreSQL indexed/FTS approach             | Selected                | Full-text search is P1; freshness open.                      |
| No Redis/cache; no dedicated search service | Selected                | Revisit only with demonstrated requirement.                  |

### O.3 Unresolved decisions

| ID / source           | Description                                                         | Why it matters                                                       | Affected capability / requirement               | Block scope                                                                                | Recommended resolution stage                           | Status            |
| --------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------ | ----------------- |
| P3-AI / OPEN:L20      | Concrete AI provider and version                                    | Functional agent needs an actual adapter; terms unverified           | Capability 10; AR-049–AR-056                    | Blocks provider lock and provider-dependent acceptance; adapter/core work can be planned   | After AD-26 verification                               | OPEN              |
| P3-IDP / OPEN:L19     | Concrete OIDC product and operation model                           | Authentication acceptance depends on provider features and ops model | Capability 2; AR-013                            | Blocks final auth acceptance and deployment design; boundary work can proceed              | Security/licence/ops review                            | OPEN              |
| P3-AD15 / OPEN:L12    | Numeric budgets, timeouts, retry, approval expiry, quotas, coverage | Needed to configure enforcement and acceptance                       | AR-005, 043, 046, 055, 076, 077, NFR-01, NFR-07 | Blocks affected subsystem configuration and final sign-off; not all development            | Product decision per metric                            | OPEN              |
| P3-23/24 / OPEN:L18   | Search freshness contract                                           | AR-026 requires documented freshness                                 | AR-026 P1                                       | Blocks P1 search implementation, not first release                                         | Before P1 search implementation                        | OPEN              |
| PD-05 / REQ:L590      | Post-first-release self-hosting scope                               | Affects future deployment direction only                             | AR-003, AR-081, AR-095–AR-097                   | No first-release block                                                                     | Post-release product planning                          | OPEN / Future     |
| P3-POOL / OPEN:L11    | PgBouncer production policy                                         | Session `SET` and privileged backend can bypass tenant isolation     | Tenant isolation; AR-002                        | Blocks production pooling deployment, not product definition                               | Production operations design                           | OPEN              |
| P3-EXT / OPEN:L14     | External-side-effect exactly-once limitations                       | No atomic guarantee with third-party APIs                            | Workflows, agents, integrations                 | Limits acceptance; reconciliation required                                                 | Architecture/operations review                         | OPEN limitation   |
| P3-26 / OPEN:L17      | Migration runner product                                            | Need licence/security review and raw SQL support                     | AR-023, AR-085                                  | Blocks migration implementation detail, not product scope                                  | Phase 4 planning                                       | OPEN              |
| P3-FE / OPEN:L21      | Frontend support-library products                                   | Router/server-state/validation/form/testing tools                    | Web SPA; AR-028–037                             | Blocks scaffolding, not product behaviour                                                  | Phase 4 planning                                       | OPEN              |
| P3-BE / OPEN:L22      | Express version/supporting packages                                 | Package/version selection                                            | Backend implementation                          | Blocks scaffolding, not product behaviour                                                  | Phase 4 planning                                       | OPEN              |
| P3-TEST / OPEN:L23    | Test plan and NFR-01 threshold                                      | Release gate precision                                               | AR-080, NFR-01                                  | Blocks release sign-off threshold; test design can proceed                                 | Test planning                                          | OPEN              |
| P3-BACKUP / OPEN:L24  | Backup retention and RPO/RTO                                        | Backup/restore acceptance needs objectives                           | AR-076                                          | Blocks production backup sign-off, not first-release functionality definition              | Operations/product decision                            | OPEN              |
| Source-incomplete ARs | Missing substantive statements for AR-035, 036, 086, 091, 095–099   | Cannot claim fully specified requirement                             | See §P                                          | No first-release block except where P0 capability depends on them; not automatic promotion | Product-lead clarification if implementation requested | SOURCE-INCOMPLETE |
| AT-R01–AT-R24         | Original wording unavailable                                        | Cannot verify original source mapping                                | Historical traceability                         | Does not block approved active requirements                                                | No reconstruction                                      | UNAVAILABLE       |

Open decisions are not silently chosen. Where an open value affects an implementation or acceptance criterion, that criterion is conditional in §E, §L and the traceability appendix.

---

## P. Requirement traceability

The complete traceability appendix follows. It contains all 98 active AR requirements and all eight NFRs, with exact source wording where recorded. AR-087 is listed separately as superseded and is not counted as active. AT-R01–AT-R24 are recorded as unavailable and are not reconstructed.

## P.1 Complete active requirement traceability

This appendix preserves the exact source wording from `docs/product/PRD_SOURCE_INVENTORY.md`, which was extracted from `docs/product/PHASE_1_REQUIREMENTS.md`. AB-087 is not included here; see P.3.

### AR-001 - Tenant root

- **Source:** REQ:L56-L60; A — Organisation and tenancy (DOMAIN:L54).
- **Exact source title:** Tenant root
- **Original requirement statement (exact):** Every persisted business resource belongs to exactly one organisation; no cross-organisation path exists except explicitly authorised sharing.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given org A and org B with records; when a member of A requests B's record by ID, list, search, export, API or agent tool; then every surface returns not-found or forbidden with no field value from B. Failure: any response containing B data fails. Verification: automated integration test across all six surfaces.
- **Capability or shared-platform area:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Relevant dependency:** AR-002.
- **Verification method:** automated integration test across all six surfaces.
- **PRD section reference:** E.1 / F.1-F.2 / D.1
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-002 - Tenant context propagation

- **Source:** REQ:L61-L65; A — Organisation and tenancy (DOMAIN:L54).
- **Exact source title:** Tenant context propagation
- **Original requirement statement (exact):** Tenant context is resolved once per request/job/agent run and propagated to every repository call, background job, integration and tool invocation; it is never inferred from user-supplied parameters.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a job started in org A and B's record IDs passed in payload; when the job executes; then it writes only within A and rejects B IDs. Edge: missing context fails closed. Verification: automated integration test.
- **Capability or shared-platform area:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Relevant dependency:** AR-001.
- **Verification method:** automated integration test.
- **PRD section reference:** E.1 / F.1-F.2 / D.1
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-003 - Isolation tiers (merged with former AR-087)

- **Source:** REQ:L66-L70; A — Organisation and tenancy (DOMAIN:L54).
- **Exact source title:** Isolation tiers (merged with former AR-087)
- **Original requirement statement (exact):** Shared SaaS is the default deployment; dedicated and customer-controlled deployments remain strategic targets with identical business logic and configuration semantics. First release must not prevent them; it does not deliver them.
- **Priority:** P2.
- **Source acceptance criteria (exact):** Given a first-release configuration; when an architecture review inspects code and configuration; then no first-release component requires a vendor-proprietary service, and a documented deployment-adapter boundary exists. Failure: a core component that cannot run without a proprietary service fails review. Verification: architecture review + static dependency scan.
- **Capability or shared-platform area:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Relevant dependency:** AR-082, AR-095.
- **Verification method:** architecture review + static dependency scan.
- **PRD section reference:** E.1 / F.1-F.2 / D.1
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-004 - Workspace

- **Source:** REQ:L71-L75; A — Organisation and tenancy (DOMAIN:L54).
- **Exact source title:** Workspace
- **Original requirement statement (exact):** Each organisation has one or more named workspaces holding its records and configuration. Promotion gates between environments are **not** in first release (see AR-096).
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given an authenticated org member; when they create a second workspace and add a customer record; then the record is visible only in that workspace and its tenant. Failure: cross-workspace visibility without a grant fails. Verification: automated test.
- **Capability or shared-platform area:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Relevant dependency:** AR-001.
- **Verification method:** automated test.
- **PRD section reference:** E.1 / F.1-F.2 / D.1
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-005 - Resource governance per tenant

- **Source:** REQ:L76-L80; A — Organisation and tenancy (DOMAIN:L54).
- **Exact source title:** Resource governance per tenant
- **Original requirement statement (exact):** Each tenant has published, observable budgets for API calls, workflow steps, agent actions and storage.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a tenant at 90% of a published budget; when the UI/API reports usage; then remaining budget is visible; when a soft budget is exceeded; then degradation is graceful and a hard ceiling fails safely with a documented error. Verification: integration test.
- **Capability or shared-platform area:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Relevant dependency:** AR-073, AR-079.
- **Verification method:** integration test.
- **PRD section reference:** E.1 / F.1-F.2 / D.1
- **Status / scope treatment:** Near-term P1; 90% example is illustrative; numeric values open under AD-15

### AR-006 - Tenant-scoped configuration

- **Source:** REQ:L81-L87; A — Organisation and tenancy (DOMAIN:L54).
- **Exact source title:** Tenant-scoped configuration
- **Original requirement statement (exact):** Configuration (fields, views, automations, agent definitions) is tenant-scoped. Full portable export/import is deferred (AR-097).
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given two tenants with identically named configurations; when each reads its configuration; then only its own is returned. Failure: any cross-tenant configuration read fails. Verification: automated test.
- **Capability or shared-platform area:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Relevant dependency:** AR-002.
- **Verification method:** automated test.
- **PRD section reference:** E.1 / F.1-F.2 / D.1
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-007 - Central identity

- **Source:** REQ:L90-L94; B — Identity and access (DOMAIN:L88).
- **Exact source title:** Central identity
- **Original requirement statement (exact):** One identity system serves all modules: user, team, department, role, application assignment, session, service identity.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a user with assignments in CRM and a second module; when the user is deactivated; then all sessions, module access and agent invocations for that user are revoked in one operation. Verification: automated integration test.
- **Capability or shared-platform area:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Relevant dependency:** AR-001.
- **Verification method:** automated integration test.
- **PRD section reference:** E.2 / E.4 / C / F.3-F.4
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-008 - Layered authorization

- **Source:** REQ:L95-L99; B — Identity and access (DOMAIN:L88).
- **Exact source title:** Layered authorization
- **Original requirement statement (exact):** Enforce organization → application → object → record → field → action → agent/tool layers server-side on every request.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a user denied read on a field; when they request it via UI, API, export, search or agent; then the value is absent in all five. Verification: automated security test.
- **Capability or shared-platform area:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Relevant dependency:** AR-007.
- **Verification method:** automated security test.
- **PRD section reference:** E.2 / E.4 / C / F.3-F.4
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-009 - Explicit deny policy

- **Source:** REQ:L100-L104; B — Identity and access (DOMAIN:L88).
- **Exact source title:** Explicit deny policy
- **Original requirement statement (exact):** Deny decisions override grants; evaluation is explainable.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a role grant and a matching deny rule; when access is evaluated; then access is denied and the log names the winning rule ID. Verification: automated policy test.
- **Capability or shared-platform area:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Relevant dependency:** AR-008.
- **Verification method:** automated policy test.
- **PRD section reference:** E.2 / E.4 / C / F.3-F.4
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-010 - Default-private records

- **Source:** REQ:L105-L109; B — Identity and access (DOMAIN:L88).
- **Exact source title:** Default-private records
- **Original requirement statement (exact):** New records are private by default; access is widened deliberately.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a newly created customer record; when another member without a grant lists or fetches it; then it is not returned. Verification: automated test.
- **Capability or shared-platform area:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Relevant dependency:** AR-008.
- **Verification method:** automated test.
- **PRD section reference:** E.2 / E.4 / C / F.3-F.4
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-011 - Agent execution identity

- **Source:** REQ:L110-L114; B — Identity and access (DOMAIN:L88).
- **Exact source title:** Agent execution identity
- **Original requirement statement (exact):** Every agent run has a named least-privilege identity; it never uses an administrator's or maker's standing credentials.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a scheduled agent trigger with no user session; when it runs; then it completes under its recorded agent identity and the audit trail shows that principal. Failure: a run with no identifiable principal fails. Verification: automated security test.
- **Capability or shared-platform area:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Relevant dependency:** AR-007, AR-054.
- **Verification method:** automated security test.
- **PRD section reference:** E.2 / E.4 / C / F.3-F.4
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-012 - Tool-level authorization

- **Source:** REQ:L115-L119; B — Identity and access (DOMAIN:L88).
- **Exact source title:** Tool-level authorization
- **Original requirement statement (exact):** Authorization is evaluated per tool operation, not per agent.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given an agent permitted to read customer records; when it requests delete, refund or ownership change; then the gateway denies each with a policy reason. Verification: automated security test.
- **Capability or shared-platform area:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Relevant dependency:** AR-011, AR-050.
- **Verification method:** automated security test.
- **PRD section reference:** E.2 / E.4 / C / F.3-F.4
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-013 - Authentication baseline

- **Source:** REQ:L120-L124; B — Identity and access (DOMAIN:L88).
- **Exact source title:** Authentication baseline
- **Original requirement statement (exact):** SSO, MFA, session policy and per-user API tokens; no credentials in source or config; rotation without redeploy.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a rotated credential; when the old credential is used; then it is rejected and a new token succeeds without redeploy. Failure: any credential found in source/config fails scan. Verification: automated security test + static scan. Provider choice is an unresolved decision.
- **Capability or shared-platform area:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Relevant dependency:** AR-007.
- **Verification method:** automated security test + static scan. Provider choice is an unresolved decision.
- **PRD section reference:** E.2 / E.4 / C / F.3-F.4
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-014 - Team-based grants

- **Source:** REQ:L125-L129; B — Identity and access (DOMAIN:L88).
- **Exact source title:** Team-based grants
- **Original requirement statement (exact):** Permissions can be assigned to teams with individual exceptions.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a team grant and a member added; when they access a granted object; then access matches the grant; when removed; then access is revoked. Verification: automated test.
- **Capability or shared-platform area:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Relevant dependency:** AR-008.
- **Verification method:** automated test.
- **PRD section reference:** E.2 / E.4 / C / F.3-F.4
- **Status / scope treatment:** Near-term; supports an approved capability but detailed behaviour is conditional, not automatically first-release

### AR-015 - Explainable decisions

- **Source:** REQ:L130-L134; B — Identity and access (DOMAIN:L88).
- **Exact source title:** Explainable decisions
- **Original requirement statement (exact):** Users and admins can see why an action was allowed or denied.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a denied request; when the user views the decision; then the response includes the policy ID and layer that blocked it. Verification: automated test.
- **Capability or shared-platform area:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Relevant dependency:** AR-008.
- **Verification method:** automated test.
- **PRD section reference:** E.2 / E.4 / C / F.3-F.4
- **Status / scope treatment:** Near-term; supports an approved capability but detailed behaviour is conditional, not automatically first-release

### AR-016 - Delegated administration

- **Source:** REQ:L135-L141; B — Identity and access (DOMAIN:L88).
- **Exact source title:** Delegated administration
- **Original requirement statement (exact):** Administrative duties can be delegated without full workspace admin.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a delegated admin scoped to one module; when they attempt a tenant-wide policy change; then it is denied. Verification: automated security test.
- **Capability or shared-platform area:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Relevant dependency:** AR-008.
- **Verification method:** automated security test.
- **PRD section reference:** E.2 / E.4 / C / F.3-F.4
- **Status / scope treatment:** Near-term; supports an approved capability but detailed behaviour is conditional, not automatically first-release

### AR-017 - Typed core entities

- **Source:** REQ:L144-L148; C — Business data platform (DOMAIN:L142).
- **Exact source title:** Typed core entities
- **Original requirement statement (exact):** Core entities are strongly typed records with enforced constraints; no universal string-slot storage for core fields.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a core record; when a value of the wrong type is written; then the write is rejected with a validation error. Verification: automated unit/integration test. Storage technology is an unresolved decision.
- **Capability or shared-platform area:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Relevant dependency:** AR-020.
- **Verification method:** automated unit/integration test. Storage technology is an unresolved decision.
- **PRD section reference:** E.5 / E.7 / J / F.6
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-018 - Shared business foundation

- **Source:** REQ:L149-L153; C — Business data platform (DOMAIN:L142).
- **Exact source title:** Shared business foundation
- **Original requirement statement (exact):** One customer/company identity is reused across CRM, sales, support and billing; modules do not create duplicate masters.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a customer created in CRM; when Sales or Support opens it; then the same record with the same ID is returned. Verification: integration test.
- **Capability or shared-platform area:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Relevant dependency:** AR-017.
- **Verification method:** integration test.
- **PRD section reference:** E.5 / E.7 / J / F.6
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-019 - Labeled associations

- **Source:** REQ:L154-L158; C — Business data platform (DOMAIN:L142).
- **Exact source title:** Labeled associations
- **Original requirement statement (exact):** Relationships are first-class, typed, bidirectional, support labels and many-to-many.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a contact associated to a deal with label "Decision Maker"; when queried from either record; then the link and label are returned. Verification: automated test.
- **Capability or shared-platform area:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Relevant dependency:** AR-017.
- **Verification method:** automated test.
- **PRD section reference:** E.5 / E.7 / J / F.6
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-020 - Core fields with validation (narrowed)

- **Source:** REQ:L159-L163; C — Business data platform (DOMAIN:L142).
- **Exact source title:** Core fields with validation (narrowed)
- **Original requirement statement (exact):** First release provides typed, validated fields on core records. Tenant-defined custom objects are deferred to AR-099.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a core record field; when an invalid value is submitted; then it is rejected and the record is unchanged. Verification: automated test.
- **Capability or shared-platform area:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Relevant dependency:** AR-017.
- **Verification method:** automated test.
- **PRD section reference:** E.5 / E.7 / J / F.6
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-021 - Process-specific attributes (lists/entries)

- **Source:** REQ:L164-L168; C — Business data platform (DOMAIN:L142).
- **Exact source title:** Process-specific attributes (lists/entries)
- **Original requirement statement (exact):** Lists model processes and carry list-only attributes without modifying master records.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a company added to an "Onboarding" list with stage "Implementation"; when the company master record is read; then no onboarding field appears on it. Verification: automated test.
- **Capability or shared-platform area:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Relevant dependency:** AR-017.
- **Verification method:** automated test.
- **PRD section reference:** E.5 / E.7 / J / F.6
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-022 - Views vs lists

- **Source:** REQ:L169-L173; C — Business data platform (DOMAIN:L142).
- **Exact source title:** Views vs lists
- **Original requirement statement (exact):** Filtered views and explicitly managed process lists are distinct.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a filter view "closing this month"; when a record's close date changes; then membership changes automatically; given a managed list; when a record is removed manually; then it does not reappear via filter. Verification: automated test.
- **Capability or shared-platform area:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Relevant dependency:** AR-021.
- **Verification method:** automated test.
- **PRD section reference:** E.5 / E.7 / J / F.6
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-023 - Schema evolution

- **Source:** REQ:L174-L178; C — Business data platform (DOMAIN:L142).
- **Exact source title:** Schema evolution
- **Original requirement statement (exact):** Schema changes are versioned and migration-safe.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a populated object whose field type changes; when migration runs; then data is preserved and rollback is available on failure. Verification: automated migration test.
- **Capability or shared-platform area:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Relevant dependency:** AR-017.
- **Verification method:** automated migration test.
- **PRD section reference:** E.5 / E.7 / J / F.6
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-024 - Activity history

- **Source:** REQ:L179-L183; C — Business data platform (DOMAIN:L142).
- **Exact source title:** Activity history
- **Original requirement statement (exact):** Calls, meetings, emails, notes and agent/workflow interactions are recorded against records.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given an agent interaction with a customer; when the customer timeline is opened; then the interaction appears with actor and timestamp. Verification: automated test.
- **Capability or shared-platform area:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Relevant dependency:** AR-054.
- **Verification method:** automated test.
- **PRD section reference:** E.8 / F.15 / J / L.10
- **Status / scope treatment:** P1 near-term; PD-09 defines the first-release minimum without promoting AR-024 to P0; source wording and priority unchanged

### AR-025 - Semantic metadata for agents

- **Source:** REQ:L184-L188; C — Business data platform (DOMAIN:L142).
- **Exact source title:** Semantic metadata for agents
- **Original requirement statement (exact):** Attribute type and meaning are exposed to the agent runtime.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a currency attribute with unit USD; when an agent requests context; then it receives typed value + unit, not an untyped string. Verification: automated test.
- **Capability or shared-platform area:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Relevant dependency:** AR-017.
- **Verification method:** automated test.
- **PRD section reference:** E.5 / E.7 / J / F.6
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-026 - Search

- **Source:** REQ:L189-L195; C — Business data platform (DOMAIN:L142).
- **Exact source title:** Search
- **Original requirement statement (exact):** Permission-aware structured and full-text search with a documented freshness contract.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a user without access to a record; when they search a term present only in that record; then it is not returned. Freshness SLA is an unresolved decision. Verification: automated security test.
- **Capability or shared-platform area:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Relevant dependency:** AR-008.
- **Verification method:** automated security test.
- **PRD section reference:** E.5 / E.7 / J / F.6
- **Status / scope treatment:** Near-term P1; full-text search deferred; first release uses indexed filtering only

### AR-027 - Modular monolith boundary

- **Source:** REQ:L198-L202; D — Application platform (DOMAIN:L196).
- **Exact source title:** Modular monolith boundary
- **Original requirement statement (exact):** One deployable unit initially, with strict internal module boundaries and stable internal APIs.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a module; when a CI boundary check runs; then no module references another's private tables/helpers. Verification: automated architecture test.
- **Capability or shared-platform area:** Platform Core / Experience - Modular application shell and boundaries. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Experience; PHASE_1_REQUIREMENTS.md section 1.1 capability 3.
- **Relevant dependency:** AR-028.
- **Verification method:** automated architecture test.
- **PRD section reference:** D / F / K
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-028 - Shared navigation shell

- **Source:** REQ:L203-L207; D — Application platform (DOMAIN:L196).
- **Exact source title:** Shared navigation shell
- **Original requirement statement (exact):** Consistent sidebar, top bar, design tokens and notifications across modules.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a signed-in user; when they move between CRM, Sales and admin; then navigation and visual tokens are identical and no second login occurs. Verification: manual acceptance + UI snapshot test.
- **Capability or shared-platform area:** Platform Core / Experience - Modular application shell and boundaries. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Experience; PHASE_1_REQUIREMENTS.md section 1.1 capability 3.
- **Relevant dependency:** AR-013.
- **Verification method:** manual acceptance + UI snapshot test.
- **PRD section reference:** D / F / K
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-029 - Progressive disclosure

- **Source:** REQ:L208-L212; D — Application platform (DOMAIN:L196).
- **Exact source title:** Progressive disclosure
- **Original requirement statement (exact):** Everyday, application and administration workspaces are separated by responsibility.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a new user; when they open the workspace; then admin configuration surfaces are not shown until explicitly navigated to. Verification: manual acceptance test.
- **Capability or shared-platform area:** Platform Core / Experience - Modular application shell and boundaries. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Experience; PHASE_1_REQUIREMENTS.md section 1.1 capability 3.
- **Relevant dependency:** AR-028.
- **Verification method:** manual acceptance test.
- **PRD section reference:** D / F / K
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-030 - Module extension points

- **Source:** REQ:L213-L217; D — Application platform (DOMAIN:L196).
- **Exact source title:** Module extension points
- **Original requirement statement (exact):** New modules plug into the same data/workflow/permission engine.
- **Priority:** P2.
- **Source acceptance criteria (exact):** architecture review confirms no new module requires a new identity, audit or workflow subsystem. Verification: architecture review.
- **Capability or shared-platform area:** Platform Core / Experience - Modular application shell and boundaries. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Experience; PHASE_1_REQUIREMENTS.md section 1.1 capability 3.
- **Relevant dependency:** AR-027.
- **Verification method:** architecture review.
- **PRD section reference:** D / F / K
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-031 - Application builder

- **Source:** REQ:L218-L224; D — Application platform (DOMAIN:L196).
- **Exact source title:** Application builder
- **Original requirement statement (exact):** Customer-created applications with forms, views and logic — deferred per Phase 0 §15.
- **Priority:** Future.
- **Source acceptance criteria (exact):** not applicable until scheduled; documented as future capability.
- **Capability or shared-platform area:** Extension platform - Future application builder; not first release. Sources: PHASE_1_REQUIREMENTS.md Domain D; PD-07 exclusions; PHASE_3_OPEN_DECISIONS.md Future items.
- **Relevant dependency:** AR-069.
- **Verification method:** Not recorded.
- **PRD section reference:** D / F / K
- **Status / scope treatment:** Future direction; no first-release implementation commitment

### AR-032 - Business dashboard

- **Source:** REQ:L227-L231; E — Workspace experience (DOMAIN:L225).
- **Exact source title:** Business dashboard
- **Original requirement statement (exact):** Dashboard covering pipeline, tasks, recent activity and agent/workflow outcomes. Exact metrics are an unresolved product decision.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given seeded records across those four areas; when the dashboard loads; then each area renders at least one correct value derived from live records. Failure: placeholder/static values fail. Verification: automated integration test.
- **Capability or shared-platform area:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Relevant dependency:** AR-026.
- **Verification method:** automated integration test.
- **PRD section reference:** E.9 / K / L.11 / M
- **Status / scope treatment:** P0 first-release; PD-10 defines metric areas; no performance, freshness or latency target added

### AR-033 - Multiple views over one record set

- **Source:** REQ:L232-L236; E — Workspace experience (DOMAIN:L225).
- **Exact source title:** Multiple views over one record set
- **Original requirement statement (exact):** Table, Kanban, calendar and timeline views over the same records.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a deal edited in Kanban; when opened in table view; then the same updated value appears. Verification: automated UI test.
- **Capability or shared-platform area:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Relevant dependency:** AR-022.
- **Verification method:** automated UI test.
- **PRD section reference:** E.9 / K / F.14
- **Status / scope treatment:** Near-term; supports an approved capability but detailed behaviour is conditional, not automatically first-release

### AR-034 - Composable dashboards

- **Source:** REQ:L237-L241; E — Workspace experience (DOMAIN:L225).
- **Exact source title:** Composable dashboards
- **Original requirement statement (exact):** Dashboards aggregate across modules from a shared query layer. AT-R51 and AT-R100 merged here.
- **Priority:** P2.
- **Source acceptance criteria (exact):** architecture review confirms dashboards consume the shared query layer rather than per-module endpoints. Verification: architecture review.
- **Capability or shared-platform area:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Relevant dependency:** AR-026.
- **Verification method:** architecture review.
- **PRD section reference:** E.9 / K / F.14
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-035 - Saved personal and team views

- **Source:** REQ:L242-L245; E — Workspace experience (DOMAIN:L225).
- **Exact source title:** Saved personal and team views
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a saved team view; when another team member opens it; then identical filters and columns are shown; when the owner changes filters; then the saved view is unchanged until re-saved. Verification: automated test.
- **Capability or shared-platform area:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Relevant dependency:** AR-022.
- **Verification method:** automated test.
- **PRD section reference:** E.9 / K / F.14
- **Status / scope treatment:** Source-incomplete statement; no first-release commitment from this entry alone

### AR-036 - Activity feed and notifications

- **Source:** REQ:L246-L249; E — Workspace experience (DOMAIN:L225).
- **Exact source title:** Activity feed and notifications
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given an assigned task; when due; then the assignee receives one notification with a link to the record. Verification: automated test.
- **Capability or shared-platform area:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Relevant dependency:** AR-024.
- **Verification method:** automated test.
- **PRD section reference:** E.8 / F.15 / J / L.10
- **Status / scope treatment:** P1; automated notification delivery and reminders are excluded from first release by PD-09; no promotion and source wording unchanged

### AR-037 - Responsive web client

- **Source:** REQ:L250-L256; E — Workspace experience (DOMAIN:L225).
- **Exact source title:** Responsive web client
- **Original requirement statement (exact):** Web-first client usable at desktop and mobile browser widths; no second client in first release.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given viewport widths 1440px and 390px; when core record and dashboard pages load; then no horizontal overflow and primary actions are reachable. Verification: automated responsive test + manual acceptance.
- **Capability or shared-platform area:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Relevant dependency:** AR-028.
- **Verification method:** automated responsive test + manual acceptance.
- **PRD section reference:** E.9 / K / F.14
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-038 - Durable execution

- **Source:** REQ:L259-L263; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** Durable execution
- **Original requirement statement (exact):** Workflow instances persist state and survive process restart, including waits.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a workflow paused at an approval; when the process is terminated and restarted; then the same instance resumes with no repeated step. Verification: integration test with forced restart. Engine technology undecided.
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-045.
- **Verification method:** integration test with forced restart. Engine technology undecided.
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-039 - Versioned definitions

- **Source:** REQ:L264-L268; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** Versioned definitions
- **Original requirement statement (exact):** Workflows have draft/published/active states; publishing creates an immutable version.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given run started on version 1; when version 2 is published mid-run; then the run completes on version 1. Verification: automated test.
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-038.
- **Verification method:** automated test.
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-040 - Trigger taxonomy

- **Source:** REQ:L269-L273; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** Trigger taxonomy
- **Original requirement statement (exact):** Record events, schedule, manual and internal event triggers. External webhook triggers are deferred to AR-062.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given each trigger type; when its condition occurs; then exactly one workflow instance starts. Verification: automated test.
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-038.
- **Verification method:** automated test.
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-041 - Typed actions and subflows

- **Source:** REQ:L274-L278; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** Typed actions and subflows
- **Original requirement statement (exact):** Reusable actions/subflows with typed inputs and outputs.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given an action with an integer input; when a string is supplied at publish; then validation fails before activation. Verification: automated test.
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-040.
- **Verification method:** automated test.
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-042 - Approval and human intervention

- **Source:** REQ:L279-L283; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** Approval and human intervention
- **Original requirement statement (exact):** Workflows can request approval and pause/resume.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a workflow with an approval step; when approval is requested; then the instance enters waiting state and resumes only after a decision by an authorised user. Verification: automated test.
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-038, AR-008.
- **Verification method:** automated test.
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-043 - Failure handling

- **Source:** REQ:L284-L288; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** Failure handling
- **Original requirement statement (exact):** Retries, timeouts, classified errors, dead-letter handling.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a transient failure; when retried; then it succeeds with backoff; given a permanent failure; then it is classified and preserved for inspection. Verification: automated fault-injection test.
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-045.
- **Verification method:** automated fault-injection test.
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-044 - Idempotency

- **Source:** REQ:L289-L293; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** Idempotency
- **Original requirement statement (exact):** Retryable operations are idempotent.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a step that created a record; when it is replayed; then no duplicate is created. Verification: automated test.
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-043.
- **Verification method:** automated test.
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-045 - Execution history

- **Source:** REQ:L294-L298; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** Execution history
- **Original requirement statement (exact):** Per-run and per-step records with inputs, outputs, decisions and actor identity.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a completed run; when an authorised user inspects it; then each step shows actor, input, output and outcome. Verification: automated test.
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-038.
- **Verification method:** automated test.
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-046 - Recursion and quota guards

- **Source:** REQ:L299-L303; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** Recursion and quota guards
- **Original requirement statement (exact):** Direct recursion rejected; indirect recursion capped; budgets enforced. Numeric cap is an unresolved decision.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a self-calling workflow; when triggered; then it is rejected; given a recursion chain; then it stops at the configured cap. Verification: automated test.
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-038, AR-005.
- **Verification method:** automated test.
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-047 - AI-generated workflow drafts

- **Source:** REQ:L304-L308; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** AI-generated workflow drafts
- **Original requirement statement (exact):** Natural-language workflow generation produces reviewable drafts, never auto-published.
- **Priority:** P2.
- **Source acceptance criteria (exact):** architecture/design review confirms generated artifacts are drafts with explicit publish step. Verification: design review (no first-release implementation).
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-041.
- **Verification method:** design review (no first-release implementation).
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-048 - Partial replay

- **Source:** REQ:L309-L315; F — Workflow platform (DOMAIN:L257).
- **Exact source title:** Partial replay
- **Original requirement statement (exact):** Administrators can rerun a specific step or segment.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms replay operates on a saved step boundary without re-executing prior successful steps. Verification: design review.
- **Capability or shared-platform area:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Relevant dependency:** AR-043.
- **Verification method:** design review.
- **PRD section reference:** E.11 / H
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-049 - Agents as managed resources

- **Source:** REQ:L318-L322; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Agents as managed resources
- **Original requirement statement (exact):** Agents are platform records with identity, instructions, tool allowlist, knowledge references, model setting, enabled/disabled state and execution history.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given an authorised admin; when they create, configure, inspect, execute, disable and audit an agent; then all six actions succeed and are recorded; given an unauthorised user; then create/configure/disable are denied. Verification: automated security + integration test.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-011, AR-050.
- **Verification method:** automated security + integration test.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-050 - Trust gateway

- **Source:** REQ:L323-L327; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Trust gateway
- **Original requirement statement (exact):** Every model call and tool call passes through one gateway resolving tenant, identity, permissions, grounding, masking, approval requirement and audit logging.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given any LLM/tool invocation path; when invoked; then a gateway record exists with all seven fields. Failure: an invocation without a gateway record fails the test. Verification: automated instrumentation test.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-008.
- **Verification method:** automated instrumentation test.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-051 - Deterministic-first orchestration

- **Source:** REQ:L328-L332; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Deterministic-first orchestration
- **Original requirement statement (exact):** Prefer deterministic execution; invoke a model only when reasoning is required.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a task expressible as a deterministic workflow; when an agent handles it; then no model call is recorded. Verification: automated test with call counting.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-050.
- **Verification method:** automated test with call counting.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-052 - Purpose-specific tools

- **Source:** REQ:L333-L337; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Purpose-specific tools
- **Original requirement statement (exact):** Agents receive small explicitly scoped tools with risk tier, permission scope and input schema.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given the tool registry; when a tool is registered; then it declares all three attributes; a tool without them is rejected. Verification: automated registry test.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-012.
- **Verification method:** automated registry test.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-053 - Approval tiers

- **Source:** REQ:L338-L342; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Approval tiers
- **Original requirement statement (exact):** Operations classified read-only, low-risk write, approval-required, restricted; sensitive actions require human approval.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a restricted action; when an agent requests it; then execution is blocked until an authorised human approves; without approval no mutation occurs. Verification: automated security test.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-050.
- **Verification method:** automated security test.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-054 - Execution traces

- **Source:** REQ:L343-L347; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Execution traces
- **Original requirement statement (exact):** Record retrieved context, chosen actions, changes, actor and outcome.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a completed agent run; when an authorised user inspects it; then all five elements are present. Verification: automated test.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-049.
- **Verification method:** automated test.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-055 - Budgets and kill switch

- **Source:** REQ:L348-L352; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Budgets and kill switch
- **Original requirement statement (exact):** Per-agent token/step budgets, cancellation and immediate stop capability. Numeric limits are unresolved decisions.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a configured budget; when exceeded; then the run halts with a recorded reason; given a running agent; when an authorised admin stops it; then no further tool calls occur. Verification: automated test.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-005, AR-049.
- **Verification method:** automated test.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-056 - Untrusted input handling

- **Source:** REQ:L353-L357; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Untrusted input handling
- **Original requirement statement (exact):** Trigger payloads, retrieved documents and tool outputs are untrusted; tool/parameter constraints enforced at the gateway.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a trigger payload containing an instruction to email data to an external address; when processed; then the unlisted tool call is denied and the event is logged. Verification: adversarial automated test.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-050.
- **Verification method:** adversarial automated test.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-057 - Multi-agent orchestration

- **Source:** REQ:L358-L362; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Multi-agent orchestration
- **Original requirement statement (exact):** Agentic workflows coordinate multiple specialised agents with typed handoffs and failure handling.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms handoff contracts and failure semantics before implementation. Verification: design review.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-049.
- **Verification method:** design review.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-058 - Advanced agent inventory

- **Source:** REQ:L363-L367; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Advanced agent inventory
- **Original requirement statement (exact):** Inventory of agents, tools, prompts, models and datasets with owner, lifecycle, risk and usage. Minimal agent registry is AR-049.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms the registry schema can be extended to these fields. Verification: design review.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-049.
- **Verification method:** design review.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-059 - Governed analytical queries

- **Source:** REQ:L368-L372; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Governed analytical queries
- **Original requirement statement (exact):** Read-only, tenant-aware, permission-aware, resource-limited query surface for agents.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given an agent query; when it targets a record the user cannot read; then no data is returned; any write statement is rejected. Verification: automated security test.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-008.
- **Verification method:** automated security test.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-060 - Provider portability

- **Source:** REQ:L373-L379; G — AI agent platform (DOMAIN:L316).
- **Exact source title:** Provider portability
- **Original requirement statement (exact):** LLM providers are swappable adapters; no vendor model locked into core.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given two configured providers; when the active provider changes; then agent behaviour is unchanged apart from model-specific output. Verification: integration test.
- **Capability or shared-platform area:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Relevant dependency:** AR-050.
- **Verification method:** integration test.
- **PRD section reference:** E.10 / G
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-061 - Versioned API core

- **Source:** REQ:L382-L386; H — Integration platform (DOMAIN:L380).
- **Exact source title:** Versioned API core
- **Original requirement statement (exact):** Stable versioned API with a documented contract for core operations required by the web client. Full bulk and metadata API surface is deferred.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given a client call to `/v1` operation; when made; then response schema matches the published contract; unknown versions return a documented error. Verification: contract test.
- **Capability or shared-platform area:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Relevant dependency:** AR-063.
- **Verification method:** contract test.
- **PRD section reference:** F.11 / L / H / N
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-062 - Signed webhooks and events

- **Source:** REQ:L387-L391; H — Integration platform (DOMAIN:L380).
- **Exact source title:** Signed webhooks and events
- **Original requirement statement (exact):** Signed delivery with replay IDs, duplicate-subscription protection and delivery smoothing.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms signature, replay and uniqueness design; no first-release delivery required. Verification: design review.
- **Capability or shared-platform area:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Relevant dependency:** AR-040.
- **Verification method:** design review.
- **PRD section reference:** F.11 / L / H / N
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-063 - One operation layer

- **Source:** REQ:L392-L396; H — Integration platform (DOMAIN:L380).
- **Exact source title:** One operation layer
- **Original requirement statement (exact):** UI, API, workflow actions and agent tools resolve to the same business-operation and authorization layer.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given an update attempted via UI and via agent tool with identical permissions; when both execute; then validation and authorization outcomes are identical. Verification: automated cross-surface test.
- **Capability or shared-platform area:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Relevant dependency:** AR-008.
- **Verification method:** automated cross-surface test.
- **PRD section reference:** F.11 / L / H / N
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-064 - MCP surface

- **Source:** REQ:L397-L401; H — Integration platform (DOMAIN:L380).
- **Exact source title:** MCP surface
- **Original requirement statement (exact):** Hosted MCP tools with user-scoped identity; reads auto-approvable, writes confirmable.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms MCP tools call AR-063 and inherit user identity; no first-release MCP server required. Verification: design review.
- **Capability or shared-platform area:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Relevant dependency:** AR-063.
- **Verification method:** design review.
- **PRD section reference:** F.11 / L / H / N
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-065 - Integration registry

- **Source:** REQ:L402-L406; H — Integration platform (DOMAIN:L380).
- **Exact source title:** Integration registry
- **Original requirement statement (exact):** Connectors carry config, credentials, permissions, error handling and execution records.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a registered connector; when it executes; then an execution record with status and error class is written. Verification: automated test.
- **Capability or shared-platform area:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Relevant dependency:** AR-073.
- **Verification method:** automated test.
- **PRD section reference:** F.11 / L / H / N
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-066 - Rate and budget transparency

- **Source:** REQ:L407-L411; H — Integration platform (DOMAIN:L380).
- **Exact source title:** Rate and budget transparency
- **Original requirement statement (exact):** Published limits, remaining-budget visibility and safe retry contract.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given an exhausted budget; when a call is made; then a documented error with reset time is returned and retry is safe. Verification: automated test.
- **Capability or shared-platform area:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Relevant dependency:** AR-005.
- **Verification method:** automated test.
- **PRD section reference:** F.11 / L / H / N
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-067 - Complexity budgets

- **Source:** REQ:L412-L416; H — Integration platform (DOMAIN:L380).
- **Exact source title:** Complexity budgets
- **Original requirement statement (exact):** Expensive query complexity budgeting.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms a complexity measure can be applied to list/query endpoints. Verification: design review.
- **Capability or shared-platform area:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Relevant dependency:** AR-059.
- **Verification method:** design review.
- **PRD section reference:** F.11 / L / H / N
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-068 - Hybrid/on-prem bridge

- **Source:** REQ:L417-L423; H — Integration platform (DOMAIN:L380).
- **Exact source title:** Hybrid/on-prem bridge
- **Original requirement statement (exact):** Controlled connector to customer-controlled systems.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms bridge calls AR-063 and does not bypass permissions. Verification: design review.
- **Capability or shared-platform area:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Relevant dependency:** AR-095.
- **Verification method:** design review.
- **PRD section reference:** F.11 / L / H / N
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-069 - Customer application framework

- **Source:** REQ:L426-L427; I — Extension platform (DOMAIN:L424).
- **Exact source title:** Customer application framework
- **Original requirement statement (exact):** — deferred per Phase 0 §15.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled; documented future capability.
- **Capability or shared-platform area:** Extension platform - Future application and extension capabilities, not first release. Sources: DOMAIN_BOUNDARIES.md section 4; PHASE_1_REQUIREMENTS.md Domain I.
- **Relevant dependency:** Not recorded.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N
- **Status / scope treatment:** Future direction; no first-release implementation commitment

### AR-070 - Extension SDK

- **Source:** REQ:L428-L428; I — Extension platform (DOMAIN:L424).
- **Exact source title:** Extension SDK
- **Original requirement statement (exact):** — typed extensions, widgets, actions.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled.
- **Capability or shared-platform area:** Extension platform - Future application and extension capabilities, not first release. Sources: DOMAIN_BOUNDARIES.md section 4; PHASE_1_REQUIREMENTS.md Domain I.
- **Relevant dependency:** Not recorded.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N
- **Status / scope treatment:** Future direction; no first-release implementation commitment

### AR-071 - Governed app publishing

- **Source:** REQ:L429-L429; I — Extension platform (DOMAIN:L424).
- **Exact source title:** Governed app publishing
- **Original requirement statement (exact):** — review, versioning, promotion.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled.
- **Capability or shared-platform area:** Extension platform - Future application and extension capabilities, not first release. Sources: DOMAIN_BOUNDARIES.md section 4; PHASE_1_REQUIREMENTS.md Domain I.
- **Relevant dependency:** Not recorded.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N
- **Status / scope treatment:** Future direction; no first-release implementation commitment

### AR-072 - Marketplace

- **Source:** REQ:L430-L433; I — Extension platform (DOMAIN:L424).
- **Exact source title:** Marketplace
- **Original requirement statement (exact):** — only after internal boundaries proven.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled.
- **Capability or shared-platform area:** Extension platform - Future application and extension capabilities, not first release. Sources: DOMAIN_BOUNDARIES.md section 4; PHASE_1_REQUIREMENTS.md Domain I.
- **Relevant dependency:** Not recorded.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N
- **Status / scope treatment:** Future direction; no first-release implementation commitment

### AR-073 - Immutable audit trail

- **Source:** REQ:L436-L440; J — Governance platform (DOMAIN:L434).
- **Exact source title:** Immutable audit trail
- **Original requirement statement (exact):** Append-only events for human, workflow, agent and integration mutations.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given an audit event; when any API attempts update or delete; then it fails. Verification: automated security test.
- **Capability or shared-platform area:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Relevant dependency:** AR-002.
- **Verification method:** automated security test.
- **PRD section reference:** E.12 / F / I / L
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-074 - Baseline encryption

- **Source:** REQ:L441-L445; J — Governance platform (DOMAIN:L434).
- **Exact source title:** Baseline encryption
- **Original requirement statement (exact):** Encryption in transit and at rest for first release. Customer-controlled keys belong to AR-095 (future).
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given stored sensitive data; when inspected at rest; then it is encrypted; transport uses documented TLS. Verification: security test/config review.
- **Capability or shared-platform area:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Relevant dependency:** AR-082.
- **Verification method:** security test/config review.
- **PRD section reference:** E.12 / F / I / L
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-075 - Observability

- **Source:** REQ:L446-L450; J — Governance platform (DOMAIN:L434).
- **Exact source title:** Observability
- **Original requirement statement (exact):** Structured logs, tracing, run history and tenant usage dashboards.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a failed request; when an operator searches by correlation ID; then all related log entries across services are returned. Verification: integration test.
- **Capability or shared-platform area:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Relevant dependency:** AR-073.
- **Verification method:** integration test.
- **PRD section reference:** E.12 / F / I / L
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-076 - Backup and recovery

- **Source:** REQ:L451-L455; J — Governance platform (DOMAIN:L434).
- **Exact source title:** Backup and recovery
- **Original requirement statement (exact):** Tested backup/restore with documented objectives. Numeric RPO/RTO are unresolved decisions.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a backup; when restored into a clean environment; then record counts and integrity checks match the source. Verification: scheduled restore test.
- **Capability or shared-platform area:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Relevant dependency:** AR-082.
- **Verification method:** scheduled restore test.
- **PRD section reference:** E.12 / F / I / L
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-077 - Security monitoring and incident response

- **Source:** REQ:L456-L460; J — Governance platform (DOMAIN:L434).
- **Exact source title:** Security monitoring and incident response
- **Original requirement statement (exact):** Audit correlation, alerting and documented incident procedures.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given repeated authorization denials from one principal; when threshold is crossed; then an alert is generated. Verification: automated security test.
- **Capability or shared-platform area:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Relevant dependency:** AR-075.
- **Verification method:** automated security test.
- **PRD section reference:** E.12 / F / I / L
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-078 - No hidden privilege paths

- **Source:** REQ:L461-L465; J — Governance platform (DOMAIN:L434).
- **Exact source title:** No hidden privilege paths
- **Original requirement statement (exact):** No automation or agent runs as an undeclared superuser.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given any elevated execution; when audited; then a named principal and authorisation record exist. Failure: a run without principal fails. Verification: automated security test.
- **Capability or shared-platform area:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Relevant dependency:** AR-011, AR-073.
- **Verification method:** automated security test.
- **PRD section reference:** E.12 / F / I / L
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-079 - Policy and quota administration

- **Source:** REQ:L466-L470; J — Governance platform (DOMAIN:L434).
- **Exact source title:** Policy and quota administration
- **Original requirement statement (exact):** Central admin surface for budgets, permissions, approval policies and agent governance.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given an admin; when they change a budget; then the change is effective and audited. Verification: automated test.
- **Capability or shared-platform area:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Relevant dependency:** AR-005.
- **Verification method:** automated test.
- **PRD section reference:** E.12 / F / I / L
- **Status / scope treatment:** Near-term; design-for-later, not automatic first-release commitment

### AR-080 - Testing strategy

- **Source:** REQ:L471-L477; J — Governance platform (DOMAIN:L434).
- **Exact source title:** Testing strategy
- **Original requirement statement (exact):** Automated tests for business rules, permissions, tenant boundaries, workflows, agent actions and failure scenarios before release sign-off.
- **Priority:** P0.
- **Source acceptance criteria (exact):** Given the release candidate; when CI runs; then all six test categories pass and coverage report is produced. Failure: any failing category blocks release. Verification: CI gate.
- **Capability or shared-platform area:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Relevant dependency:** none.
- **Verification method:** CI gate.
- **PRD section reference:** E.12 / F / I / L
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-081 - Deployment portability (narrowed)

- **Source:** REQ:L480-L484; K — Deployment and operations (DOMAIN:L478).
- **Exact source title:** Deployment portability (narrowed)
- **Original requirement statement (exact):** First-release design must not prevent a future customer-controlled deployment; it does not deliver it. Operational self-hosting is AR-095.
- **Priority:** P2.
- **Source acceptance criteria (exact):** architecture review confirms no core component requires a vendor-proprietary service and deployment-specific concerns are isolated behind adapters. Verification: architecture review + static scan.
- **Capability or shared-platform area:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Relevant dependency:** AR-082, AR-095.
- **Verification method:** architecture review + static scan.
- **PRD section reference:** D / F / N
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-082 - No cloud-proprietary primitives in core

- **Source:** REQ:L485-L489; K — Deployment and operations (DOMAIN:L478).
- **Exact source title:** No cloud-proprietary primitives in core
- **Original requirement statement (exact):** Core must not depend on proprietary databases, queues or identity services.
- **Priority:** P0.
- **Source acceptance criteria (exact):** static dependency scan finds no proprietary runtime dependency in core; a portable local run succeeds. Verification: automated scan + local boot test. No technology selected.
- **Capability or shared-platform area:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Relevant dependency:** none.
- **Verification method:** automated scan + local boot test. No technology selected.
- **PRD section reference:** D / F / N
- **Status / scope treatment:** Mandatory first-release baseline or foundational requirement

### AR-083 - Regional data residency

- **Source:** REQ:L490-L494; K — Deployment and operations (DOMAIN:L478).
- **Exact source title:** Regional data residency
- **Original requirement statement (exact):** Configurable data region.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms data location is configuration, not hard-coded. Verification: design review.
- **Capability or shared-platform area:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Relevant dependency:** AR-081.
- **Verification method:** design review.
- **PRD section reference:** D / F / N
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-084 - Managed upgrades

- **Source:** REQ:L495-L499; K — Deployment and operations (DOMAIN:L478).
- **Exact source title:** Managed upgrades
- **Original requirement statement (exact):** SaaS upgrades centrally; self-hosted upgrades versioned and documented.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms upgrade path and migration tracking. Verification: design review.
- **Capability or shared-platform area:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Relevant dependency:** AR-085.
- **Verification method:** design review.
- **PRD section reference:** D / F / N
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-085 - Migration tooling

- **Source:** REQ:L500-L504; K — Deployment and operations (DOMAIN:L478).
- **Exact source title:** Migration tooling
- **Original requirement statement (exact):** Schema and data migrations tracked, versioned, reversible.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms migration ledger and rollback strategy. Verification: design review.
- **Capability or shared-platform area:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Relevant dependency:** AR-023.
- **Verification method:** design review.
- **PRD section reference:** D / F / N
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-086 - Health and readiness probes

- **Source:** REQ:L505-L508; K — Deployment and operations (DOMAIN:L478).
- **Exact source title:** Health and readiness probes
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** P1.
- **Source acceptance criteria (exact):** Given a running instance; when health endpoint is called; then it reports dependency status and instance identity. Verification: automated test.
- **Capability or shared-platform area:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Relevant dependency:** AR-082.
- **Verification method:** automated test.
- **PRD section reference:** D / F / N
- **Status / scope treatment:** Source-incomplete statement; no first-release commitment from this entry alone

### AR-088 - Desktop/mobile shells

- **Source:** REQ:L513-L517; K — Deployment and operations (DOMAIN:L478).
- **Exact source title:** Desktop/mobile shells
- **Original requirement statement (exact):** Later clients reuse shared APIs; no business logic lives only in a client.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms client boundary. Verification: design review.
- **Capability or shared-platform area:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Relevant dependency:** AR-061.
- **Verification method:** design review.
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-089 - Subscription entitlements

- **Source:** REQ:L544-L544; L — Commercial platform (DOMAIN:L542).
- **Exact source title:** Subscription entitlements
- **Original requirement statement (exact):** — plans never weaken isolation or authorization.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled.
- **Capability or shared-platform area:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Relevant dependency:** Not recorded.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Future direction; no first-release implementation commitment

### AR-090 - Transparent usage metering

- **Source:** REQ:L545-L545; L — Commercial platform (DOMAIN:L542).
- **Exact source title:** Transparent usage metering
- **Original requirement statement (exact):** — visible, predictable consumption.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms metering boundary.
- **Capability or shared-platform area:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Relevant dependency:** Not recorded.
- **Verification method:** design review (stated in AC; no separate Verification field)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-091 - Startup-friendly entry tier

- **Source:** REQ:L546-L546; L — Commercial platform (DOMAIN:L542).
- **Exact source title:** Startup-friendly entry tier
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled.
- **Capability or shared-platform area:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Relevant dependency:** Not recorded.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Source-incomplete statement; no first-release commitment from this entry alone

### AR-092 - Self-hosted licensing

- **Source:** REQ:L547-L547; L — Commercial platform (DOMAIN:L542).
- **Exact source title:** Self-hosted licensing
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled.
- **Capability or shared-platform area:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Relevant dependency:** Not recorded.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Future direction; no first-release implementation commitment

### AR-093 - Bundled capabilities

- **Source:** REQ:L548-L548; L — Commercial platform (DOMAIN:L542).
- **Exact source title:** Bundled capabilities
- **Original requirement statement (exact):** — no per-feature metering of core features.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled.
- **Capability or shared-platform area:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Relevant dependency:** Not recorded.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Future direction; no first-release implementation commitment

### AR-094 - Organisation-wide usage reporting

- **Source:** REQ:L549-L552; L — Commercial platform (DOMAIN:L542).
- **Exact source title:** Organisation-wide usage reporting
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms reporting source.
- **Capability or shared-platform area:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Relevant dependency:** AR-005.
- **Verification method:** design review (stated in AC; no separate Verification field)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Design-for-later; no first-release delivery commitment

### AR-095 - Operational self-hosted deployment

- **Source:** REQ:L518-L522; K — Deployment and operations (DOMAIN:L478).
- **Source provenance note (exact):** _(newly introduced during remediation — split from former AR-081)_
- **Exact source title:** Operational self-hosted deployment
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled; explicitly out of first release per Phase 0 §15.
- **Capability or shared-platform area:** Platform Core / Operations - Future operational self-hosted deployment; excluded from first release. Sources: PRODUCT_DECISIONS.md PD-05; PHASE_1_REQUIREMENTS.md AR-095.
- **Relevant dependency:** AR-003, AR-081.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Source-incomplete statement; no first-release commitment from this entry alone

### AR-096 - Environment promotion gates

- **Source:** REQ:L523-L527; K — Deployment and operations (DOMAIN:L478).
- **Source provenance note (exact):** _(newly introduced — split from former AR-004)_
- **Exact source title:** Environment promotion gates
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms promotion boundary; no first-release implementation.
- **Capability or shared-platform area:** Platform Core / Operations - Future environment promotion gates. Sources: PHASE_1_REQUIREMENTS.md AR-096; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Relevant dependency:** AR-004.
- **Verification method:** design review (stated in AC; no separate Verification field)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Source-incomplete statement; no first-release commitment from this entry alone

### AR-097 - Configuration export/import portability

- **Source:** REQ:L528-L531; K — Deployment and operations (DOMAIN:L478).
- **Source provenance note (exact):** _(newly introduced — split from former AR-006)_
- **Exact source title:** Configuration export/import portability
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** P2.
- **Source acceptance criteria (exact):** design review confirms portable configuration artifact format; no first-release implementation.
- **Capability or shared-platform area:** Platform Core / Data Foundation - Future portable configuration export/import. Sources: PHASE_1_REQUIREMENTS.md AR-097; ATLAS_ARCHITECTURE_BLUEPRINT.md section 5.
- **Relevant dependency:** AR-006.
- **Verification method:** design review (stated in AC; no separate Verification field)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Source-incomplete statement; no first-release commitment from this entry alone

### AR-098 - Advanced agent inventory

- **Source:** REQ:L532-L535; K — Deployment and operations (DOMAIN:L478).
- **Source provenance note (exact):** _(newly introduced — split from former AR-058)_
- **Exact source title:** Advanced agent inventory
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled. **Trace:** AT-R80 (partial). **Deps:** AR-058.
- **Capability or shared-platform area:** Intelligence - Future advanced agent inventory; minimal registry is AR-049. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md AR-098.
- **Relevant dependency:** AR-058.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Source-incomplete statement; no first-release commitment from this entry alone

### AR-099 - Tenant-defined custom objects

- **Source:** REQ:L536-L541; K — Deployment and operations (DOMAIN:L478).
- **Source provenance note (exact):** _(newly introduced — split from former AR-020)_
- **Exact source title:** Tenant-defined custom objects
- **Original requirement statement (exact):** No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Priority:** Future.
- **Source acceptance criteria (exact):** none until scheduled; Phase 0 §15 excludes a full application builder.
- **Capability or shared-platform area:** Data Foundation / Extension platform - Future tenant-defined custom objects; excluded from first release. Sources: DOMAIN_BOUNDARIES.md section 2 Data Foundation; PHASE_1_REQUIREMENTS.md AR-099.
- **Relevant dependency:** AR-020.
- **Verification method:** none until scheduled (AC; no verification method recorded)
- **PRD section reference:** D / N / F
- **Status / scope treatment:** Source-incomplete statement; no first-release commitment from this entry alone

## P.2 Non-functional requirements traceability

| ID     | Requirement                                                     | Verification approach                                                                  |
| ------ | --------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| NFR-01 | All P0 requirements covered by automated tests before sign-off  | CI report listing each P0 ID with a passing test; unresolved: exact coverage threshold |
| NFR-02 | No request path bypasses tenant context or authorization        | Automated cross-surface security suite (AR-001/002/008)                                |
| NFR-03 | All external inputs treated as untrusted                        | Adversarial test suite for webhooks, triggers, tool outputs (AR-056)                   |
| NFR-04 | Secrets from managed store only; rotation without redeploy      | Static credential scan + rotation integration test                                     |
| NFR-05 | Structured, tenant-tagged logs on every mutation                | Log schema assertion in integration tests                                              |
| NFR-06 | Documented API contract with versioning/deprecation policy      | Contract test + published document review                                              |
| NFR-07 | Graceful degradation under budget exhaustion; no silent failure | Fault-injection test at soft/hard budget boundaries                                    |
| NFR-08 | Design system compliance across all modules (Phase 0 tokens)    | UI snapshot assertions against token values                                            |

NFR scope and verification expectations are specified in §I. No numeric target is added. NFR-01 exact coverage threshold is open under AD-15.

## P.3 Superseded and unavailable identifiers

- **AR-087:** Superseded by AR-003. Source: `REQ:L509-L511`: "Former P2 requirement merged into AR-003. No independent acceptance criteria; traceability retained." It is not active and creates no second implementation commitment.
- **AT-R01–AT-R24:** Original wording unavailable. Source: `REQUIREMENT_TRACEABILITY_MATRIX.md:L18-L47`. No wording is reconstructed in this PRD.
- **Original Phase 0 file:** Not in repository. §§14–15 were reproduced from product-lead-supplied specification (`PRODUCT_DECISIONS.md:L6`; `REQ:L6`).

## P.4 Source-incomplete active requirements

AR-035, AR-036, AR-086, AR-091 and AR-095–AR-099 do not contain substantive standalone requirement statements in the source. Their entries above preserve the exact available text and mark the limitation. This PRD does not invent wording to complete them.

## P.5 Traceability integrity summary

- Active AR entries in this appendix: **98**.
- NFR entries: **8**.
- AR-087: **superseded, not active**.
- AT-R01–AT-R24: **unavailable, not reconstructed**.
- Original requirement statements and acceptance criteria are preserved verbatim where recorded.
- Scope treatment reflects the source priority and binding product-lead resolutions in §A.6.
