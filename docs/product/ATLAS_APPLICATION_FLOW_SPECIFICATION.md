# ATLAS — Application Flow Specification

**Version:** 1.0  
**Status:** Authoritative first-release application behaviour and user-flow specification.  
**Date:** 02 Dec 2026  
**Product authority:** `docs/product/ATLAS_PRODUCT_REQUIREMENTS_DOCUMENT.md` v1.1 and `docs/product/PRODUCT_DECISIONS.md` PD-01–PD-10.  
**Document type:** Product-flow authority for the later Brand & Design Brief and Implementation Plan.

---

## A. Document control and authority

### A.1 Purpose

This specification translates the accepted ATLAS PRD into coherent application behaviour, navigation, journeys, screens, state transitions and cross-cutting interaction rules. It defines what the first-release web application must do and what users, agents and system actors can observe and initiate.

It does not prescribe visual styling, component libraries, API contracts, database schemas, migrations, packages, infrastructure or implementation sequencing.

### A.2 Intended audience

- Product lead and product reviewers.
- Application-flow, UX and content reviewers.
- Brand and design authors.
- Implementation planners.
- Security, workflow, agent and test reviewers.

### A.3 Authoritative source documents

| Source                                                     | Role                                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `docs/product/ATLAS_PRODUCT_REQUIREMENTS_DOCUMENT.md` v1.1 | Primary product authority; capability behaviour, scope, acceptance and traceability.              |
| `docs/product/PRODUCT_DECISIONS.md`                        | Approved PD-01–PD-10, including PD-09 activities/tasks and PD-10 dashboard metrics.               |
| `docs/product/REQUIREMENT_TRACEABILITY_MATRIX.md`          | AT-R01–AT-R100 dispositions and unavailable-source record.                                        |
| `docs/architecture/ATLAS_ARCHITECTURE_BLUEPRINT.md`        | Approved architecture constraints, trust gateway, data ownership, agent/workflow boundaries.      |
| `docs/architecture/DOMAIN_BOUNDARIES.md`                   | Module ownership and public-contract boundaries.                                                  |
| `docs/architecture/ARCHITECTURE_FLOWS.md`                  | Authorized request, agent, approval, workflow, tenant-isolation and audit flows.                  |
| `docs/architecture/ARCHITECTURE_TRACEABILITY_MATRIX.md`    | Architecture-to-requirement coverage and Phase 3.5 selection record.                              |
| `docs/architecture/INITIAL_TECHNOLOGY_STACK.md`            | Approved technology constraints relevant to product behaviour; no new selection in this document. |
| `docs/architecture/IMPLEMENTATION_READINESS_ASSESSMENT.md` | Open gating items and readiness conditions.                                                       |

All listed paths existed and were inspected directly. No substitute path was required.

### A.4 Scope

First release includes exactly these user-facing capabilities:

1. Organisation registration
2. Authentication
3. Workspace
4. Teams and permissions
5. Customer and company records
6. Leads and opportunities
7. Pipelines
8. Activities and tasks
9. Dashboard
10. Functional AI agent
11. Basic workflow
12. Audit history

Navigation areas and screens in this document are functional surfaces for those capabilities. They are not additional modules or product capabilities.

### A.5 Explicit exclusions

The first release excludes:

- Full operational self-hosting.
- Desktop or any second client.
- Marketplace and application builder.
- Third-party marketplace, advanced service operations, complete marketing automation, extensive mobile and advanced predictive analytics.
- Unrestricted autonomous agents.
- A separate Deal entity; Deal is commercial-stage terminology only.
- Dedicated search infrastructure and Redis/cache infrastructure.
- Integrated email sending/synchronization, calendar-provider integrations, automated notifications/reminders, recurring tasks and advanced task automation.
- Webhooks/MCP, multi-agent orchestration, composable dashboards, advanced agent inventory, environment promotion gates and configuration export/import.
- Visual design specifications, final copy, screen layouts and component styling; these belong to the Brand & Design Brief.
- API contracts, schemas, routes, packages and implementation sequencing; these belong to the Implementation Plan.

### A.6 Conflict resolution rules

1. PRD v1.1 and PD-01–PD-10 govern product meaning and scope.
2. Architecture documents govern trust, ownership and boundary constraints but do not add product features.
3. Historical “technology undecided” or “metrics open” statements are superseded by Phase 3.5 decisions and PD-10.
4. Where the PRD leaves exact roles, permissions, numeric thresholds or provider products open, this specification records the functional boundary without inventing detail.
5. No example, diagram or journey may promote a P1, P2 or Future requirement into the first release.
6. If a source conflict cannot be reconciled, it is recorded in §L rather than resolved by assumption.

---

## B. Application structure and navigation

### B.1 First-release information architecture

The web application has one authenticated shell organised around approved functional areas. The shell includes:

- Organisation and workspace context control.
- Primary navigation.
- User/account controls.
- Contextual action area for the current record, execution or history view.
- Global feedback area for success, validation, error and permission-denied outcomes.

Primary navigation areas:

| Navigation area       | Covers                                                     | Product capability |
| --------------------- | ---------------------------------------------------------- | ------------------ |
| Dashboard             | Live four-area dashboard                                   | 9                  |
| CRM                   | Customer/company records; leads and opportunities          | 5, 6               |
| Pipelines             | Pipeline stages and managed lists/views                    | 7                  |
| Tasks & Activities    | Tasks and chronological activity context                   | 8                  |
| Agents                | Managed agents and agent executions                        | 10                 |
| Workflows             | Workflow definitions/configuration and executions          | 11                 |
| Audit                 | Immutable audit-history inspection                         | 12                 |
| Organisation & access | Organisation, workspace, membership and permission context | 1, 3, 4            |
| Account controls      | Identity, session and user-level controls                  | 2                  |

“Organisation & access” and “Account controls” are functional controls required by approved capabilities, not extra modules.

### B.2 Organisation and workspace context

- The active organisation is resolved from the authenticated principal, never from a user-supplied parameter.
- The active workspace is a soft boundary inside the organisation.
- If the user has access to one workspace, it is the implicit context; if access to more than one is supported for that user, a workspace selector allows context switching.
- Every list, record, dashboard metric, task, activity, agent run, workflow run and audit query is scoped to the active organisation and workspace where those entities are workspace-scoped.
- Changing context during an active session re-evaluates visibility and actions. Unsaved work must not carry over into a different tenant or workspace context.
- Cross-organisation or cross-workspace access without a grant returns not-found or forbidden with no field values from the other scope.

### B.3 User/account controls

Account controls expose only source-supported behaviour:

- Identity/session information.
- Sign-out.
- Session-expiry handling.
- User-level preferences only if derived from approved design-system or shell requirements; no pricing, billing or profile features are added.
- Per-user API-token behaviour is governed by AR-013 but token-management screen detail is not specified by the PRD; if exposed, it must satisfy rotation-without-redeploy and credential-safety rules.

### B.4 Record detail navigation and contextual actions

Record detail views share a functional pattern:

- Summary of permitted typed fields.
- Associations and related records, where supported.
- Activity context for the record.
- Relevant tasks linked to the record.
- Contextual actions: view, create, edit, complete, record activity or initiate an approved agent/workflow operation, subject to permissions.
- Navigation into audit history is separate from activity context; audit access is not implied by record-view access unless policy grants it.
- Unavailable records return not-found or forbidden and never expose field values.

### B.5 Movement between areas

Users move between areas through:

- Primary navigation.
- Dashboard metric/list navigation into underlying permitted records.
- Record detail links to related customers, companies, leads, opportunities, tasks and activities.
- Agent execution details into approved tool results or related records.
- Workflow execution details into history and audit evidence where permitted.
- Breadcrumb/context indicators showing active organisation, workspace and area.

No desktop client, second application or separate admin product is introduced.

### B.6 Navigation map

```mermaid
flowchart LR
    V[Unauthenticated visitor] --> S[Sign-in / OIDC]
    S --> ORG[Organisation registration if required]
    ORG --> SH[Authenticated web shell]
    S --> SH
    SH --> CTX[Organisation + workspace context]
    CTX --> D[Dashboard]
    CTX --> CRM[CRM: customers/companies, leads, opportunities]
    CTX --> P[Pipelines]
    CTX --> TA[Tasks & Activities]
    CTX --> A[Agents]
    CTX --> W[Workflows]
    CTX --> AU[Audit]
    SH --> ACC[Account controls]
    D --> CRM
    D --> TA
    D --> A
    D --> W
    CRM --> P
    CRM --> TA
    P --> CRM
    TA --> CRM
    A --> CRM
    W --> CRM
    A --> AU
    W --> AU
```

---

## C. Actors and access

### C.1 Actor definitions

| Actor                        | Definition                                                                                                                                                   | Relevant capabilities |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| Unauthenticated visitor      | No valid ATLAS session; only sign-in/registration entry paths are available.                                                                                 | 1, 2                  |
| Organisation owner/creator   | Principal establishing the tenant root and initial organisation context. Exact onboarding field set is not specified by source.                              | 1, 3                  |
| Organisation member          | Authenticated human acting within granted organisation/workspace permissions.                                                                                | 2–9, 12               |
| Restricted member            | A member whose permissions limit records, fields, actions or areas. Exists through layered authorization, not a fully specified role catalogue.              | 4, 5–9                |
| Administrator                | Performs permitted governance/agent/workflow/access operations. Exact first-release administrator capability catalogue is not fully specified; AR-079 is P1. | 4, 10, 11, 12         |
| Approver                     | Authorised human who may decide an approval request for an agent or workflow action.                                                                         | 10, 11                |
| Agent identity               | Named least-privilege ATLAS principal used for an agent run; never standing user/admin credentials.                                                          | 10                    |
| Workflow worker/system actor | Explicit named system principal executing workflow steps with scoped decisions and revalidated permissions.                                                  | 11                    |
| Integration principal        | Scoped identity for future/near-term integration operations; not a first-release connector module.                                                           | Deferred/near-term    |

### C.2 Authorization model applied to flows

All actions pass through the central trust gateway and evaluate:

organisation → application → object → record → field → action → tool, with explicit deny overriding grants.

Rules:

- Visibility and available actions are derived from current permissions.
- In-process location, URL knowledge, API access or an agent runtime never grants trust.
- Missing tenant/workspace context fails closed.
- Revocation affects new requests and queued/long-running work at next execution-time revalidation.
- External denials expose an opaque correlation reference; internal audit records the winning policy reason.
- No complete first-release role matrix is invented because the PRD leaves exact roles and permission granularity open.

### C.3 Actor-to-flow constraints

- Unauthenticated visitors cannot access tenant data or workflow/agent execution details.
- Organisation creation requires valid identity through the external OIDC boundary.
- Members see only permitted records and metrics.
- Agents see only permission-filtered context and may invoke only registered, authorized tools.
- Workflow/system actions revalidate authorization at each execution step.
- Audit evidence is available only to authorised viewers, separate from activity history.

---

## D. End-to-end user journeys

Each journey states entry conditions, actor, steps, decisions, resulting state, permissions and failure paths.

### D.1 First visit and organisation registration

- **Entry:** Unauthenticated visitor opens ATLAS web application.
- **Actor:** Unauthenticated visitor; external OIDC identity; becoming organisation creator.
- **Steps:**
  1. Application presents sign-in entry.
  2. External OIDC authenticates the human identity.
  3. ATLAS checks whether the identity has an organisation context.
  4. If no organisation exists for the identity, organisation registration is offered.
  5. User supplies the minimum organisation information available from the approved source; exact field set is not invented here.
  6. ATLAS establishes the organisation as tenant root, maps the creator to its initial identity/membership, and selects the initial workspace context.
- **Decisions:** Existing organisation context vs no context; authentication success vs failure.
- **Resulting state:** Authenticated session with organisation and workspace context; persisted tenant root.
- **Permissions:** Registration establishes ownership context; subsequent operations use gateway decisions. No extra admin powers are assumed.
- **Failure paths:** OIDC failure returns to sign-in; registration validation errors preserve entered non-sensitive values where safe; duplicate/conflicting organisation data is denied or resolved through source-supported onboarding rules; missing context fails closed.
- **Trace:** Capability 1; AR-001, AR-002, AR-007, AR-013.

```mermaid
flowchart TD
    V[Unauthenticated visit] --> OIDC[External OIDC sign-in]
    OIDC --> CHECK{Organisation context exists?}
    CHECK -->|No| REG[Register organisation]
    REG --> TENANT[Persist tenant root + creator mapping]
    CHECK -->|Yes| CTX[Resolve organisation/workspace context]
    TENANT --> CTX
    CTX --> SHELL[Authenticated web shell]
    OIDC -->|Failure| ERR[Sign-in error; no tenant data]
```

### D.2 Authentication, sign-in, sign-out and session expiry

- **Entry:** Valid or invalid OIDC session; sign-out request; expired session.
- **Actor:** Human user; external OIDC IdP; ATLAS trust gateway.
- **Steps:**
  1. Sign-in through external OIDC boundary.
  2. ATLAS validates token, issuer, audience and signature according to the approved boundary criteria.
  3. ATLAS resolves identity to user, organisation membership and workspace context.
  4. Session is established with correlation context.
  5. Sign-out ends the ATLAS session; IdP session behaviour follows the selected provider.
  6. Session expiry returns protected journeys to sign-in without exposing tenant data.
- **Decisions:** Valid/invalid token; active/expired session; organisation context present/absent.
- **Resulting state:** Authenticated, session-expired or signed-out.
- **Permissions:** Every subsequent action requires a fresh or valid scoped decision; revoked principals fail at next decision/execution.
- **Failure paths:** Invalid token → 401/sign-in; missing tenant context → fail closed; policy unavailability → deny; credentials in source/config → scan failure.
- **Trace:** Capability 2; AR-007, AR-013, NFR-04.

### D.3 Initial workspace access and workspace switching

- **Entry:** Authenticated user with one or more workspace memberships.
- **Actor:** Organisation member.
- **Steps:**
  1. Application resolves permitted workspaces.
  2. If one workspace is available, it becomes active.
  3. If multiple are available, the context control lists permitted workspaces.
  4. User selects a workspace; application re-evaluates navigation, records, metrics and actions.
  5. Unsaved work in the previous context is preserved only within that context and never submitted under the new one.
- **Decisions:** Workspace available/unavailable; permitted/not permitted.
- **Resulting state:** Active workspace context.
- **Permissions:** Workspace selection does not widen record or action permissions; cross-workspace visibility without grant fails.
- **Failure paths:** Inaccessible workspace hidden or returns forbidden/not-found; context change with unsaved state warns or discards according to cross-cutting stale-data rules; promotion gates are not present.
- **Trace:** Capabilities 3 and 1; AR-004, AR-006, AR-028, AR-096 deferred.

### D.4 Team membership and permissions

- **Entry:** Authorised user opens organisation/access area.
- **Actor:** Administrator or permitted member.
- **Steps:**
  1. View permitted organisation membership and access information.
  2. Where allowed, add/remove members or adjust permissions through governed operations.
  3. Gateway evaluates each change under layered authorization and explicit deny.
  4. Audit evidence records the mutation.
- **Decisions:** Allowed/denied by policy; explicit deny overrides grant.
- **Resulting state:** Updated membership/permission state or unchanged denied state.
- **Permissions:** Exact first-release admin capability catalogue is not fully specified; AR-014, AR-015 and AR-016 remain P1. No full role matrix is invented.
- **Failure paths:** Denied changes return opaque correlation reference; no policy internals exposed; unauthorised users cannot view restricted user data.
- **Trace:** Capability 4; AR-008–AR-010, AR-011, AR-012; AR-014–AR-016 P1 design constraints.

### D.5 Creating, viewing, editing and managing customer/company records

- **Entry:** CRM area or dashboard/record link.
- **Actor:** Member with record permissions.
- **Steps:**
  1. Open permitted customer/company list or record detail.
  2. Create a typed record with required validated fields.
  3. View permitted fields and associations.
  4. Edit permitted fields; invalid values are rejected and record unchanged.
  5. Associate contacts or other records through labelled relationships where allowed.
  6. Mutations are audited.
- **Decisions:** Create/edit/view permission; field validation; record visibility.
- **Resulting state:** Persisted typed record or unchanged state after validation/authorization failure.
- **Permissions:** Tenant, workspace, record and field scope apply on every read and mutation.
- **Failure paths:** Wrong type/invalid value rejects; duplicate master creation across modules is not possible; cross-tenant record access returns not-found/forbidden; association to inaccessible record fails.
- **Trace:** Capabilities 5 and 6; AR-017–AR-020, AR-008, AR-073.

### D.6 Lead creation and progression into opportunities

- **Entry:** CRM Leads area or dashboard navigation.
- **Actor:** Member with lead/opportunity permissions.
- **Steps:**
  1. Create typed lead on shared business foundation.
  2. View and edit permitted lead fields.
  3. When the approved business process requires progression, create an Opportunity from permitted lead data without duplicating the customer/company master.
  4. Record associations and labels where applicable.
- **Decisions:** Conversion permitted; target opportunity data valid; related records accessible.
- **Resulting state:** Lead remains a record; opportunity exists as canonical commercial entity when progression occurs.
- **Permissions:** Same record/field/action gateway decisions as other CRM data.
- **Failure paths:** Invalid typed values rejected; inaccessible related records not returned; no separate Deal entity created.
- **Trace:** Capabilities 5 and 6; AR-017–AR-019, PD naming confirmation.

### D.7 Opportunity management and pipeline-stage progression

- **Entry:** Opportunity detail or Pipeline area.
- **Actor:** Member with pipeline/opportunity permissions.
- **Steps:**
  1. View permitted opportunity.
  2. Change its stage through a managed pipeline list or approved transition.
  3. Stage membership is stored as list/entry data; opportunity master fields are not silently modified by list-only attributes.
  4. Activity/task context may be viewed from the opportunity.
- **Decisions:** Stage change permitted; managed list vs filtered view; transition validation.
- **Resulting state:** Opportunity remains canonical; pipeline stage/list membership updated.
- **Permissions:** Pipeline views must not expose unauthorised opportunities; stage changes require action permission.
- **Failure paths:** Filtered views update automatically with record data; manually removed managed-list entries do not reappear through filter; invalid stage data fails validation; Deal is never a separate entity.
- **Trace:** Capabilities 6 and 7; AR-021, AR-022, AR-033 P1 design constraint.

```mermaid
flowchart TD
    C[Customer/company master] --> L[Create typed lead]
    L --> V[View/edit permitted lead]
    V --> Q{Qualified/progressed?}
    Q -->|No| L
    Q -->|Yes| O[Create Opportunity on same foundation]
    O --> P[Assign pipeline stage/list entry]
    P --> R[View/manage opportunity]
    R --> A[Record activity or linked task]
    A --> R
    P -->|Invalid stage/input| E[Validation error; record unchanged]
    V -->|No permission| D[Opaque denial; no field values]
```

### D.8 Creating, assigning, editing and completing tasks

- **Entry:** Tasks & Activities area or record detail.
- **Actor:** Member with task permissions; optional assignee.
- **Steps:**
  1. Create task with required title.
  2. Optionally add description, authorised assignee, due date and related business record.
  3. View/edit permitted tasks.
  4. Complete task; status changes from Open to Completed.
  5. Overdue status is derived when due date precedes current local date and status is not Completed.
  6. Task mutations produce audit evidence.
- **Decisions:** Create/edit/complete permission; assignee authorised; related record accessible; required title valid.
- **Resulting state:** Task Open or Completed; overdue is derived, not a stored third status.
- **Permissions:** Organisation and workspace ownership mandatory; assignment cannot widen access beyond policy.
- **Failure paths:** Missing title fails validation; unauthorized assignee or related record denied; cross-tenant/workspace access hidden or forbidden.
- **Exclusions:** No recurring tasks, reminders, automated notification delivery or advanced task automation.
- **Trace:** Capability 8; PD-09; AR-017, AR-024 (P1), AR-036 (P1 not promoted).

### D.9 Recording notes, calls, meetings and logged email interactions

- **Entry:** Record detail activity context or Tasks & Activities area.
- **Actor:** Member with activity-create permission.
- **Steps:**
  1. Choose activity type: note, call, meeting or email interaction.
  2. Enter summary and related business record where applicable.
  3. System records actor and timestamp.
  4. Email interaction is logged as a record only; no email is sent.
- **Decisions:** Type valid; related record accessible; create permission.
- **Resulting state:** Persisted activity entry visible chronologically in record context.
- **Permissions:** Record and field permissions apply; activity history is not audit history.
- **Failure paths:** Invalid type/summary fails validation; inaccessible related record denied; no email delivery or synchronization attempted.
- **Trace:** Capability 8; PD-09; AR-024 (P1 source wording preserved).

### D.10 Viewing chronological activity history

- **Entry:** Customer/company, lead, opportunity or task detail.
- **Actor:** Member with record and activity-view permissions.
- **Steps:**
  1. Open activity context for the record.
  2. View entries in chronological order.
  3. View type, summary, actor, timestamp and related record where permitted.
  4. Relevant agent/workflow execution events may appear.
  5. Audit history remains a separate authorised destination.
- **Decisions:** Record accessible; activity visibility permitted.
- **Resulting state:** Read-only chronological context view.
- **Permissions:** Entries never expose inaccessible records or field values.
- **Failure paths:** Missing/inaccessible record returns not-found/forbidden; activity history must not be presented as immutable audit evidence.
- **Trace:** Capability 8 and 12 boundary; PD-09, AR-024 (P1), AR-073.

```mermaid
flowchart TD
    R[Customer / company / lead / opportunity record] --> T[Create task with required title]
    R --> A[Log note / call / meeting / email interaction]
    T --> V{Assign / due date / related record?}
    V -->|Optional values added| TP[Persist task in organisation + workspace]
    V -->|None| TP
    TP --> S{Task status}
    S -->|Open and due date before local date| OVD[Derived overdue]
    S -->|Open not overdue| OPEN[Open]
    S -->|Completed| DONE[Completed]
    A --> CH[Chronological activity context on record]
    CH --> AE[Relevant agent/workflow event where permitted]
    TP --> AU[Task mutation audit evidence]
    CH --> NA[Not audit history]
```

### D.11 Dashboard loading, metrics, empty states and navigation

- **Entry:** Dashboard navigation after authentication.
- **Actor:** Member with dashboard access.
- **Steps:**
  1. Application loads four PD-10 areas from persisted records.
  2. Values are filtered by organisation, workspace and record-level permissions.
  3. Empty areas show accurate absence-of-data states.
  4. User selects a metric/list entry to navigate to permitted underlying records.
- **Decisions:** Metric has data or empty; navigation permitted or denied.
- **Resulting state:** Live dashboard view; no static value persisted.
- **Permissions:** Dashboard never exposes records the user cannot access.
- **Failure paths:** Loading failure shows error state without placeholders; permission failure omits unavailable data; no freshness/latency target is promised.
- **Trace:** Capability 9; PD-10; AR-032.

### D.12 Starting an agent interaction and reviewing execution

- **Entry:** Agents area or permitted contextual entry.
- **Actor:** Authorised user; agent identity.
- **Steps:**
  1. User selects an enabled agent and supplies an authorised trigger/input.
  2. Gateway resolves user and agent principal, loads agent version and assembles permission-filtered typed context.
  3. Orchestrator chooses deterministic path or model call.
  4. Proposed tool actions are authorized per operation.
  5. Execution record accumulates state and trace.
  6. User reviews execution status, proposed/executed tool operations and outcome where permitted.
- **Decisions:** Agent enabled; user authorised; deterministic path vs reasoning; approval required or not; tool permitted.
- **Resulting state:** Queued, running, awaiting approval, completed, failed or halted execution state where applicable.
- **Permissions:** Agent never uses standing user/admin credentials; model output is not authority.
- **Failure paths:** Provider failure recorded; untrusted input denied; no identifiable principal fails; budgets/kill switch halt run.
- **Trace:** Capability 10; AR-011, AR-012, AR-049–AR-056.

### D.13 Agent tool execution requiring no approval

- **Entry:** Agent execution with a read-only or low-risk permitted tool operation.
- **Actor:** Agent identity; trust gateway; operation layer.
- **Steps:**
  1. Agent proposes tool call with exact parameters.
  2. Gateway validates tool identity, risk tier, permissions and parameters.
  3. Operation executes through one operation layer with tenant scope and idempotency key.
  4. Result is validated, trace updated and outcome shown.
- **Decisions:** Risk tier below approval threshold; exact parameters authorised.
- **Resulting state:** Tool operation completed and execution trace updated.
- **Permissions:** Per-tool, per-operation authorization; no raw storage access.
- **Failure paths:** Tool denied, invalid parameters rejected, duplicate retry suppressed by idempotency, failed-run recorded.
- **Trace:** Capability 10; AR-012, AR-052, AR-054, AR-044.

### D.14 Agent actions requiring approval

- **Entry:** Agent proposes approval-required or restricted operation.
- **Actor:** Agent identity, approver, gateway.
- **Steps:**
  1. Orchestrator creates approval request with exact-operation fingerprint.
  2. Execution state becomes awaiting approval.
  3. Approver reviews agent/version, tool/version, exact parameters, target/resource version, tenant/workspace, authorization reference and expiry.
  4. Approval uses one-time token; operation admitted only if fingerprint still matches.
  5. Tool executes only after approval and fresh authorization checks.
- **Decisions:** Approval required; approver authorised; fingerprint matches; token unused.
- **Resulting state:** Approved-and-executing, rejected, expired or invalidated.
- **Permissions:** Approver authority is evaluated under current permissions at decision time.
- **Failure paths:** Rejection/expiry blocks execution; material change invalidates approval; duplicate submission rejected; revoked permission denies and audits.
- **Trace:** Capability 10; AR-053, AR-054, AR-044, blueprint approval fingerprint.

### D.15 Approval, rejection, expiry, replay prevention and material operation changes

- **Entry:** Approval request detail; replay/duplicate attempt.
- **Actor:** Approver; agent/workflow execution.
- **Steps:**
  1. Approve or reject with reason where recorded.
  2. Expiry is evaluated using the product-approved expiry value when established; no value is invented here.
  3. Any parameter, resource-version, permission, agent-version, tenant/workspace or authorization change invalidates approval.
  4. Fresh authorization and, where required, fresh approval are requested.
  5. One-time token prevents duplicate admission; replay uses stable idempotency keys and immutable original history.
- **Decisions:** Current authorisation; fingerprint match; token unused; UNKNOWN external outcome reconciled.
- **Resulting state:** Decision recorded; replay creates a new linked execution, never an edited original.
- **Permissions:** Current permissions override prior approval.
- **Failure paths:** Expired/changed approval cannot be reused; duplicate replay rejected or idempotently suppressed; `UNKNOWN` external outcome requires reconciliation before unsafe re-execution.
- **Trace:** Capabilities 10/11/12; AR-039, AR-044, AR-045, AR-053, secure replay defaults.

### D.16 Basic workflow creation/configuration

- **Entry:** Workflows area.
- **Actor:** Authorised workflow author/admin.
- **Steps:**
  1. Create draft definition with supported trigger type, typed actions and conditions where available.
  2. Publish an immutable version.
  3. View draft/published/active state and version history.
  4. Configure approval step where the workflow requires human intervention.
- **Decisions:** Input types valid; publish permission granted; definition version immutable.
- **Resulting state:** Published definition version; new instances pin that version.
- **Permissions:** Only authorised users can create/publish/configure; no visual builder beyond source support.
- **Failure paths:** Invalid typed input fails before activation; definition changes create new versions; in-flight instances are not silently swapped.
- **Trace:** Capability 11; AR-038–AR-042. AI-generated drafts and visual builder are P2/out of scope.

### D.17 Workflow execution, failure, retry and completion

- **Entry:** Manual trigger, record event, schedule or internal event.
- **Actor:** Workflow/system actor; approver where needed.
- **Steps:**
  1. ATLAS creates instance from pinned published version.
  2. Each step executes with tenant context and execution-time authorization revalidation.
  3. Approval steps quiesce instance until decision.
  4. Transient failures retry; permanent failures are classified/preserved.
  5. Completion appends history.
- **Decisions:** Trigger valid; transition permitted; failure class; approval decision.
- **Resulting state:** created → running → waiting/complete/cancelled/error/failed as applicable.
- **Permissions:** Revoked principals deny at execution; workers use only scoped decision permissions.
- **Failure paths:** Duplicate delivery deduplicated; commit uncertainty reconciled; external `UNKNOWN` requires human review; no duplicate business effect.
- **Trace:** Capability 11; AR-038–AR-045; pg-boss transport only.

### D.18 Audit-history inspection

- **Entry:** Audit area or authorised link from execution/record context.
- **Actor:** Authorised auditor/admin.
- **Steps:**
  1. Query audit events by permitted scope/correlation.
  2. View immutable event details.
  3. Attempted update/delete fails.
- **Decisions:** Audit-view permission; scope permitted.
- **Resulting state:** Read-only audit view; original events unchanged.
- **Permissions:** Audit access is separate from record/activity access.
- **Failure paths:** Unauthorised access returns opaque denial; missing/inaccessible event not exposed; synthetic activity history is not audit.
- **Trace:** Capability 12; AR-073, AR-045, AR-054, NFR-05.

### D.19 Permission denial and access to unavailable resources

- **Entry:** Any protected route, record, field, action, agent tool or audit view.
- **Actor:** Any principal.
- **Steps:**
  1. Trust gateway evaluates current permissions.
  2. Deny overrides grants.
  3. External response returns opaque correlation reference.
  4. Internal audit records the winning rule and context.
- **Decisions:** Allow/deny; not-found vs forbidden presentation without revealing data.
- **Resulting state:** No mutation, no record data exposure.
- **Permissions:** Explicit deny, default-private records, field-level restrictions.
- **Failure paths:** Direct URL access, API calls and agent tools all fail closed; no internal policy structure exposed.
- **Trace:** Capabilities 2/4/10/12; AR-008–AR-010, AR-050, AR-073.

### D.20 Organisation/workspace context changes during an active session

- **Entry:** Context selector used mid-session; membership change occurs.
- **Actor:** Organisation member; system actor.
- **Steps:**
  1. User requests context switch or membership/permission change is applied.
  2. Application invalidates or re-evaluates scoped decisions.
  3. Current view refreshes to permitted data/actions.
  4. In-flight agent/workflow operations revalidate at next execution boundary.
- **Decisions:** New context permitted; decision still valid; execution boundary reached.
- **Resulting state:** New active context with updated visibility/actions; revoked operations denied and audited.
- **Permissions:** No stale context may widen access.
- **Failure paths:** In-flight operation denied; unsaved work not submitted under wrong tenant/workspace; session expiry returns to sign-in.
- **Trace:** Capabilities 1/3/4/10/11; AR-002, AR-004, AR-008, AR-078, blueprint §6.4.

### D.21 Journey map

```mermaid
flowchart TD
    A[First visit] --> B[OIDC sign-in]
    B --> C{Organisation exists?}
    C -->|No| D[Organisation registration]
    C -->|Yes| E[Workspace context]
    D --> E
    E --> F[Dashboard]
    F --> G[CRM records]
    G --> H[Leads → Opportunities]
    H --> I[Pipelines]
    G --> J[Tasks]
    G --> K[Activities]
    J --> F
    K --> F
    F --> L[Agent interaction]
    L --> M{Needs approval?}
    M -->|No| N[Tool execution + trace]
    M -->|Yes| O[Approval decision]
    O --> N
    F --> P[Workflow execution]
    P --> Q{Success / failure / approval?}
    Q --> R[History + audit]
    N --> R
    G --> R
    J --> R
    K --> R
```

---

## E. Screen and state inventory

Common state rules apply to every screen unless a screen-specific rule overrides them:

- **Loading:** show neutral progress state without exposing partial unauthorized data.
- **Empty:** accurately state that no permitted data exists; never show placeholder metrics.
- **Validation:** identify the invalid field or input without exposing internal policy details.
- **Error:** show a recoverable message and correlation reference where applicable.
- **Success:** confirm persisted outcome and expose permitted next actions.
- **Denied:** opaque correlation reference externally; no field values.

### S-01 Sign-in entry

- **Purpose:** Authenticate through external OIDC boundary.
- **Entry points:** Unauthenticated application URL; session-expiry redirect; sign-out return.
- **Primary actor:** Unauthenticated visitor.
- **Context:** No tenant context before authentication.
- **Data:** Authentication status; provider entry point; error/correlation reference.
- **Primary actions:** Sign in.
- **Secondary actions:** Return from provider error.
- **Permissions:** None before auth.
- **Navigation:** Organisation registration, authenticated shell.
- **Loading:** Provider redirect/sign-in progress.
- **Empty:** Not applicable.
- **Validation:** Invalid authentication request rejected.
- **Error:** Invalid token/provider failure with opaque reference; no tenant data.
- **Success:** Authenticated identity resolution.

### S-02 Organisation registration

- **Purpose:** Establish tenant root for a new identity.
- **Entry points:** Post-sign-in with no organisation.
- **Primary actor:** Organisation creator.
- **Context:** Authenticated identity; no active organisation yet.
- **Data:** Minimum organisation information available from approved source; exact fields not invented.
- **Primary actions:** Register organisation.
- **Secondary actions:** Cancel/sign out.
- **Permissions:** Authenticated OIDC identity only.
- **Navigation:** Initial workspace/application shell.
- **Loading:** Registration submission progress.
- **Empty:** No existing organisation explanation.
- **Validation:** Required organisation information checked; no invented field list.
- **Error:** Duplicate/conflicting registration denied without leaking tenant data.
- **Success:** Tenant root and creator membership established.

### S-03 Workspace context selector/view

- **Purpose:** Select active permitted workspace inside organisation.
- **Entry points:** Shell context control; post-registration; context change.
- **Primary actor:** Organisation member.
- **Context:** Active organisation required.
- **Data:** Permitted workspace names/identifiers.
- **Primary actions:** Select workspace.
- **Secondary actions:** Return to current context.
- **Permissions:** Workspace membership.
- **Navigation:** Same functional area reloaded under new context.
- **Loading:** Workspace list retrieval.
- **Empty:** Single-workspace case shows active context without list.
- **Validation:** Selection must be authorised.
- **Error:** Inaccessible workspace hidden or forbidden.
- **Success:** Active workspace changes; unsaved work not carried across scope.

### S-04 Organisation people and access

- **Purpose:** View permitted organisation membership/access information.
- **Entry points:** Organisation & access navigation.
- **Primary actor:** Administrator/permitted member.
- **Context:** Organisation; workspace where applicable.
- **Data:** Permitted users, teams and access facts supported by source.
- **Primary actions:** Permitted membership/permission operations where authorised.
- **Secondary actions:** View audit link where permitted.
- **Permissions:** Gateway-controlled; exact admin role catalogue not specified.
- **Navigation:** Audit, workspace context, dashboard.
- **Loading:** Membership retrieval.
- **Empty:** No permitted membership data to display.
- **Validation:** Permission changes validated; no full role matrix invented.
- **Error:** Opaque denial with audit record.
- **Success:** Authorised change persisted and audited.

### S-05 Dashboard

- **Purpose:** Display PD-10 live four-area summary.
- **Entry points:** Primary navigation; post-login landing.
- **Primary actor:** Member with dashboard access.
- **Context:** Organisation and workspace.
- **Data:** Open opportunities by stage; open/overdue tasks; latest activities; recent agent/workflow executions.
- **Primary actions:** Navigate into underlying permitted records/executions.
- **Secondary actions:** Area-level detail navigation where supported.
- **Permissions:** Organisation, workspace and record-level filtering on every value.
- **Navigation:** CRM, Pipelines, Tasks & Activities, Agents, Workflows.
- **Loading:** Area-level progress without placeholder values.
- **Empty:** Accurate no-data state per area.
- **Validation:** Not applicable to read display.
- **Error:** Load failure shown without stale/hardcoded metrics.
- **Success:** Live values displayed.

### S-06 Customer/company list

- **Purpose:** Find permitted typed customer/company records.
- **Entry points:** CRM navigation; dashboard link.
- **Primary actor:** Member with record-view permission.
- **Context:** Organisation and workspace.
- **Data:** Permitted typed fields and labels.
- **Primary actions:** Create record where permitted; open record.
- **Secondary actions:** Filter/list navigation using supported indexed lookup.
- **Permissions:** Tenant/workspace/record/field scoped.
- **Navigation:** Customer/company detail, CRM lead/opportunity views.
- **Loading:** List retrieval.
- **Empty:** No permitted records.
- **Validation:** Filter/input validation.
- **Error:** Opaque denial; no cross-tenant rows.
- **Success:** Permitted records listed.

### S-07 Customer/company detail

- **Purpose:** View and manage one permitted customer/company record.
- **Entry points:** List, dashboard, related record, activity/task context.
- **Primary actor:** Member with record permissions.
- **Context:** Organisation/workspace from record.
- **Data:** Permitted typed fields, associations, activity context, linked tasks.
- **Primary actions:** Edit permitted fields; record activity; create linked task.
- **Secondary actions:** View audit where permitted.
- **Permissions:** Record and field authorization.
- **Navigation:** Associations, activities, tasks, audit.
- **Loading:** Record retrieval.
- **Empty:** No activity/task context.
- **Validation:** Typed field validation; invalid write leaves record unchanged.
- **Error:** Missing/inaccessible record returns not-found/forbidden.
- **Success:** Saved record with audit evidence.

### S-08 Lead list/detail

- **Purpose:** Manage permitted lead records and progression context.
- **Entry points:** CRM navigation; customer detail; dashboard.
- **Primary actor:** Member with lead permissions.
- **Context:** Organisation/workspace.
- **Data:** Permitted lead typed fields and associations.
- **Primary actions:** Create/view/edit lead; progress to opportunity where authorised.
- **Secondary actions:** Record activity; link task.
- **Permissions:** Record/field/action scoped.
- **Navigation:** Opportunity detail, customer/company detail, activities.
- **Loading/Empty/Validation/Error/Success:** Same typed-record rules as S-07.
- **Special rule:** No separate Deal entity is created.

### S-09 Opportunity list/detail

- **Purpose:** View canonical commercial entity and its permitted context.
- **Entry points:** CRM navigation, lead progression, pipeline, dashboard.
- **Primary actor:** Member with opportunity permissions.
- **Context:** Organisation/workspace.
- **Data:** Typed opportunity fields, labels, pipeline stage, associations, activity/task context.
- **Primary actions:** Edit permitted fields; change stage through approved pipeline operation; record activity/task.
- **Secondary actions:** View execution/audit links where permitted.
- **Permissions:** Record/field/action scoped.
- **Navigation:** Pipeline, customer/company, activities, tasks, audit.
- **States:** Same typed-record rules; Deal is a stage label only.

### S-10 Pipeline view

- **Purpose:** View pipeline stage/list membership over opportunities.
- **Entry points:** Pipelines navigation; opportunity detail; dashboard.
- **Primary actor:** Member with pipeline permissions.
- **Context:** Organisation/workspace.
- **Data:** Permitted opportunities grouped by stage/list; list-only attributes.
- **Primary actions:** Move opportunity stage where authorised; open opportunity.
- **Secondary actions:** Distinguish managed list from filtered view.
- **Permissions:** Unauthorized opportunities absent.
- **Navigation:** Opportunity detail, CRM.
- **Loading:** Stage/list retrieval.
- **Empty:** No permitted opportunities in stage/list.
- **Validation:** Stage/list input validation.
- **Error:** Denied move shows opaque reference.
- **Success:** Stage/list updated without modifying master with list-only fields.

### S-11 Tasks list

- **Purpose:** View permitted tasks including derived overdue state.
- **Entry points:** Tasks & Activities navigation; dashboard; record detail.
- **Primary actor:** Member with task permissions.
- **Context:** Organisation/workspace.
- **Data:** Title, status, optional description/assignee/due date/related record, derived overdue indicator.
- **Primary actions:** Create task; open task.
- **Secondary actions:** Filter to open/completed/overdue where supported by source.
- **Permissions:** Tenant/workspace/record scoped.
- **Navigation:** Task detail, related record, dashboard.
- **Loading:** Task list retrieval.
- **Empty:** No permitted tasks.
- **Validation:** Required title validation.
- **Error:** Opaque denial.
- **Success:** Task listed.

### S-12 Task detail

- **Purpose:** View/edit/complete one permitted task.
- **Entry points:** Task list; related record; dashboard.
- **Primary actor:** Member with task permissions; optional assignee.
- **Context:** Organisation/workspace.
- **Data:** PD-09 task fields and derived overdue status.
- **Primary actions:** Edit, complete.
- **Secondary actions:** View related record; view audit where permitted.
- **Permissions:** Task and related record authorization.
- **Navigation:** Related record, activity context, audit.
- **Loading:** Task retrieval.
- **Empty:** Optional fields absent.
- **Validation:** Title required; assignee authorised; due date valid.
- **Error:** Invalid/unauthorised update denied.
- **Success:** Status Open/Completed persisted and audited.

### S-13 Activity context/timeline

- **Purpose:** View chronological activity entries in record context.
- **Entry points:** Record detail; Tasks & Activities area.
- **Primary actor:** Member with record/activity permissions.
- **Context:** Related record organisation/workspace.
- **Data:** Type, summary, actor, timestamp, related record where permitted; relevant agent/workflow events.
- **Primary actions:** Record note/call/meeting/logged email.
- **Secondary actions:** Open related execution/record where permitted.
- **Permissions:** Record/activity visibility.
- **Navigation:** Agent/workflow execution detail, record detail, audit.
- **Loading:** Chronological list retrieval.
- **Empty:** No activity entries.
- **Validation:** Activity type/summary validation.
- **Error:** Inaccessible related record denied.
- **Success:** Activity persisted chronologically; not presented as audit.

### S-14 Agent list/catalogue

- **Purpose:** View permitted managed agents.
- **Entry points:** Agents navigation; workflow/action context.
- **Primary actor:** Authorised user.
- **Context:** Organisation/workspace.
- **Data:** Permitted agent identity, version, enabled state, tool allowlist summary, execution history link.
- **Primary actions:** Open agent; execute where permitted.
- **Secondary actions:** Configure/disable/audit where authorised.
- **Permissions:** Agent permissions and explicit deny.
- **Navigation:** Agent detail, execution detail, audit.
- **Loading/Empty/Validation/Error/Success:** Standard rules; disabled/unauthorised agents not actionable.

### S-15 Agent detail/run initiation

- **Purpose:** Review agent definition and start an authorised interaction.
- **Entry points:** Agent list; permitted contextual entry.
- **Primary actor:** Authorised user; agent identity after initiation.
- **Context:** Organisation/workspace.
- **Data:** Agent version, instructions summary where permitted, allowed tools, risk tiers, input requirements.
- **Primary actions:** Start interaction; execute permitted tool path.
- **Secondary actions:** View execution history; disable where authorised.
- **Permissions:** User and agent permissions checked; no standing admin credentials.
- **Navigation:** Approval review, execution detail.
- **Loading:** Context assembly/provider call progress state.
- **Empty:** No prior executions.
- **Validation:** Trigger input/schema validation; untrusted inputs constrained.
- **Error:** Tool/provider denial; failed run recorded.
- **Success:** Execution created and trace updated.

### S-16 Approval review

- **Purpose:** Review and decide an exact agent/workflow operation.
- **Entry points:** Awaiting-approval execution; approval list where supported.
- **Primary actor:** Authorised approver.
- **Context:** Organisation/workspace of request.
- **Data:** Requesting principal, agent/workflow identity and version, tool/operation, normalized parameters, target resource and version, risk tier, authorization reference, expiry/status, reason if provided.
- **Primary actions:** Approve or reject with reason where recorded.
- **Secondary actions:** Open target/operation detail where permitted.
- **Permissions:** Current approval authority; explicit deny.
- **Navigation:** Execution detail, audit.
- **Loading:** Approval request retrieval.
- **Empty:** No pending approvals where list exists.
- **Validation:** Decision reason/fields where required; fingerprint rechecked.
- **Error:** Expired/materially changed approval blocks decision; opaque denial.
- **Success:** One-time decision recorded; operation admitted only if all checks pass.

### S-17 Agent execution detail

- **Purpose:** Review agent run state, tools and outcome.
- **Entry points:** Agent list, dashboard outcome area, activity event.
- **Primary actor:** Member with execution-view permission.
- **Context:** Organisation/workspace.
- **Data:** Status, agent version, proposed/executed tools, trace, approvals, result/failure, actor, correlation.
- **Primary actions:** Follow approval link where applicable.
- **Secondary actions:** View related record/activity/audit where permitted.
- **Permissions:** Execution and related record visibility.
- **Navigation:** Approval review, target records, audit.
- **Loading/Empty/Validation/Error/Success:** Standard rules; failed/unresolved outcomes shown without fake success.

### S-18 Workflow definition/list

- **Purpose:** View permitted workflow definitions and versions.
- **Entry points:** Workflows navigation.
- **Primary actor:** Authorised workflow author/admin or viewer.
- **Context:** Organisation/workspace.
- **Data:** Definition name, version state, trigger type summary, typed action summary, enabled state where source supports.
- **Primary actions:** Create/configure/publish where authorised; start allowed workflow.
- **Secondary actions:** View execution history.
- **Permissions:** Workflow definition permissions.
- **Navigation:** Workflow execution detail, dashboard.
- **Loading/Empty/Validation/Error/Success:** Standard rules; no visual builder beyond source support.

### S-19 Workflow execution detail

- **Purpose:** Track a workflow instance and its history.
- **Entry points:** Workflow list, dashboard, approval link.
- **Primary actor:** Member with execution-view permission; approver where applicable.
- **Context:** Organisation/workspace.
- **Data:** Instance state, pinned version, step history, retry/failure class, approval state, cancellation state, unresolved external outcome where applicable.
- **Primary actions:** Approve/reject where authorised; cancel where supported.
- **Secondary actions:** View audit evidence, related records.
- **Permissions:** Execution/record permissions; authorization revalidated at steps.
- **Navigation:** Approval review, audit, records.
- **Loading/Empty/Validation/Error/Success:** Standard rules; pg-boss internals not shown.

### S-20 Audit history

- **Purpose:** Inspect immutable audit evidence.
- **Entry points:** Audit navigation; authorised context links.
- **Primary actor:** Authorised auditor/admin.
- **Context:** Organisation/workspace/query scope.
- **Data:** Actor, tenant, action, resource version, correlation ID, decision/approval/execution evidence.
- **Primary actions:** Query/view events.
- **Secondary actions:** Export only if separately approved; none in first release by default.
- **Permissions:** Audit-specific authorization.
- **Navigation:** Related execution/record where permitted.
- **Loading/Empty/Validation/Error/Success:** Standard rules; update/delete attempts fail.

### S-21 Access denied / not found

- **Purpose:** Respond to unavailable resources without leaking data.
- **Entry points:** Any protected route/action.
- **Primary actor:** Any principal.
- **Context:** Current session context.
- **Data:** Opaque correlation reference only.
- **Primary actions:** Return to permitted area; sign in if session expired.
- **Secondary actions:** Request access through approved process where one exists; none is invented.
- **Permissions:** Deny path itself is available to all.
- **Navigation:** Dashboard, sign-in.
- **Loading:** Not applicable.
- **Empty:** Not applicable.
- **Validation:** Not applicable.
- **Error:** Opaque reference; no policy internals.
- **Success:** Safe return to permitted context.

### S-22 Account controls

- **Purpose:** Manage session/user-level controls.
- **Entry points:** Shell account control.
- **Primary actor:** Authenticated user.
- **Context:** Organisation/workspace not required for sign-out.
- **Data:** Identity/session summary.
- **Primary actions:** Sign out.
- **Secondary actions:** Session-expiry acknowledgement; token controls only if source-supported.
- **Permissions:** Own account/session.
- **Navigation:** Sign-in.
- **Loading/Empty/Validation/Error/Success:** Standard rules.

### S-23 Organisation/access contextual view

- **Purpose:** Show current organisation and permitted access context during active work.
- **Entry points:** Shell context indicator.
- **Primary actor:** Authenticated member.
- **Context:** Active organisation/workspace.
- **Data:** Context name and permission-derived available actions.
- **Primary actions:** Switch context where permitted.
- **Secondary actions:** Open organisation/access area.
- **Permissions:** No widening by context display.
- **Navigation:** Workspace selector, organisation/access, current area refresh.
- **Loading/Empty/Validation/Error/Success:** Standard rules.

---

## F. State and transition specifications

### F.1 State categories

| Category              | Meaning                                         | Examples                                                                             |
| --------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| Business state        | Persisted product truth owned by ATLAS.         | Task Open/Completed; Opportunity stage list membership; execution completed.         |
| UI state              | Transient presentation state.                   | Loading, empty, editing, validation error, success confirmation.                     |
| Transport state       | pg-boss job delivery state, not business truth. | Queued, active, retry, dead-letter. Never authoritative for workflow instance state. |
| Operational telemetry | Diagnostic logs/traces/metrics.                 | Correlation IDs, provider latency observations, error events. Never audit evidence.  |

### F.2 Authentication/session

| State           | Meaning                            | User-visible behaviour            | Transition                      |
| --------------- | ---------------------------------- | --------------------------------- | ------------------------------- |
| Unauthenticated | No valid session                   | Sign-in entry only                | Sign-in success → Authenticated |
| Authenticating  | OIDC flow in progress              | Progress state                    | Provider result                 |
| Authenticated   | Valid session and identity mapping | Application shell                 | Sign-out/expiry/revocation      |
| Session expired | Token/session no longer valid      | Protected views return to sign-in | Re-authenticate                 |
| Signed out      | Session ended                      | Public entry                      | Sign-in                         |

### F.3 Organisation/workspace context

| State               | Meaning                                        | Transition                                              |
| ------------------- | ---------------------------------------------- | ------------------------------------------------------- |
| No organisation     | Authenticated identity without tenant root     | Registration → Organisation created                     |
| Organisation active | Tenant resolved                                | Workspace selection/current workspace                   |
| Workspace active    | Hard tenant + soft workspace scope established | Switch permitted workspace                              |
| Context switching   | New context being validated                    | Success updates views; failure returns to prior context |
| Context unavailable | Not permitted or missing                       | Fail closed; denied/not-found                           |

### F.4 Customer/company records

The source does not define a formal lifecycle beyond persisted record existence and validation. Business state is the existence and content of typed records; UI states are view/edit/loading/empty/error/success. Invalid writes leave the record unchanged. Associations are typed and labelled.

### F.5 Leads and opportunities

Lead and Opportunity are typed records on the shared foundation. Progression creates or updates an Opportunity without duplicating the customer/company master. Pipeline stage is represented through list/entry membership and list-only attributes; stage vocabularies are tenant/configuration data, not hard-coded first-release product states. Deal is terminology only.

### F.6 Tasks

| State          | Meaning                                                                        | Transition                                                                           |
| -------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Open           | Task exists and is not completed                                               | Create → Open; Completed → Open only through an approved edit operation if supported |
| Completed      | Task explicitly completed                                                      | Open → Completed                                                                     |
| Overdue        | Derived condition: due date before current local date and status not Completed | Enters/leaves when due date or status changes                                        |
| Unassigned     | No assignee; permitted by PD-09                                                | Assignment may change where authorised                                               |
| Denied/invalid | Authorization or validation failure                                            | No persisted mutation                                                                |

Audit evidence is generated for every persisted task mutation.

### F.7 Activities

Activities are persisted chronological entries, not state machines. Each has type, summary, actor, timestamp and related record where applicable. Relevant agent/workflow execution events may appear in the chronology. Activity history is never promoted to audit evidence.

### F.8 Agent executions

| State             | User-visible meaning                        | Transition                              |
| ----------------- | ------------------------------------------- | --------------------------------------- |
| Queued            | Execution accepted, not yet running         | Worker/runner begins                    |
| Running           | Orchestration/tool work in progress         | Approval needed/completion/failure/halt |
| Awaiting approval | Exact operation pending authorised decision | Approve/reject/expire/invalidate        |
| Completed         | Run finished successfully                   | Terminal                                |
| Failed            | Run failed and failure recorded             | Terminal or controlled replay           |
| Halted            | Budget/kill switch stopped run              | Terminal or operator follow-up          |
| Unresolved        | External side-effect outcome uncertain      | Reconciliation/human review             |

Business execution records are ATLAS-owned; provider adapter and transport states are not authoritative.

### F.9 Approval requests

| State       | Meaning                                     | Transition                            |
| ----------- | ------------------------------------------- | ------------------------------------- |
| Pending     | Fingerprint captured, awaiting decision     | Approve/reject/expire                 |
| Approved    | One-time token consumed; operation admitted | Execute or fail execution checks      |
| Rejected    | Decision denied operation                   | Terminal                              |
| Expired     | Approval no longer valid                    | Fresh approval required               |
| Invalidated | Material change detected                    | Fresh authorization/approval required |
| Consumed    | Token already used                          | Further attempts rejected             |

### F.10 Workflow executions

| State               | User-visible meaning                   | ATLAS transition                   |
| ------------------- | -------------------------------------- | ---------------------------------- |
| Created             | Instance persisted from pinned version | Start                              |
| Running             | Steps executing with revalidation      | Waiting/complete/error/cancelled   |
| Waiting             | Approval or wait step                  | Authorised decision/event          |
| Retrying            | Transient failure being retried        | Success or classified failure      |
| Complete            | All required steps done                | Terminal                           |
| Cancelled           | Cancellation requested/applied         | Terminal or compensation follow-up |
| Error/Failed        | Classified failure / dead-letter       | Controlled replay where authorised |
| Unresolved external | Side-effect outcome uncertain          | Reconciliation/human follow-up     |

### F.11 Audit history

Audit events are append-only. There is no update/delete transition. Access state is either permitted read or denied.

### F.12 State diagram

```mermaid
stateDiagram-v2
    [*] --> Unauthenticated
    Unauthenticated --> Authenticated: OIDC success
    Authenticated --> NoOrgContext
    NoOrgContext --> OrgActive: register organisation
    OrgActive --> WorkspaceActive: select workspace
    WorkspaceActive --> Work: permitted operation
    Work --> AgentRunning: start agent
    AgentRunning --> AwaitingApproval: sensitive tool
    AwaitingApproval --> AgentRunning: approved fingerprint
    AwaitingApproval --> Failed: rejected/expired/invalidated
    AgentRunning --> Completed: success
    Work --> WorkflowRunning: start workflow
    WorkflowRunning --> Waiting: approval/wait
    Waiting --> WorkflowRunning: decision/event
    WorkflowRunning --> Complete: success
    WorkflowRunning --> Retrying: transient failure
    Retrying --> Complete: retry success
    Retrying --> Failed: permanent failure
    Work --> AuditRead: authorised inspection
    Work --> Denied: explicit deny
    Denied --> Work: return to permitted area
    Completed --> [*]
    Complete --> [*]
    Failed --> [*]
```

---

## G. Agent interaction and approval flows

### G.1 Initiation and identity

- An authorised user selects an enabled agent and supplies permitted input.
- Gateway resolves the human principal and the agent principal.
- Agent definition version is loaded; instructions, tool allowlist, knowledge references, model setting, autonomy tier, budget and enabled state constrain the run.
- The agent never uses the initiator’s standing credentials or an administrator identity.

### G.2 Context and deterministic-first behaviour

- Context is permission-filtered by tenant, workspace, record and field policy.
- Deterministic execution is preferred; a model call occurs only where reasoning is required (AR-051).
- Untrusted trigger payloads, documents and tool outputs cannot select unlisted tools or widen parameters (AR-056).

### G.3 Proposed tool action presentation

The user/approver can review, where permitted:

- Agent identity and version.
- Tool identity and version.
- Risk tier and permission scope.
- Exact normalized parameters.
- Target resource identity and resource version.
- Tenant/workspace.
- Authorization decision reference.
- Expiry and approval status.
- Requesting principal and correlation ID.

This is an exact-operation review, not a generic confirmation dialog.

### G.4 When approval is required

Approval is required for sensitive operations classified approval-required or restricted under AR-053. Read-only or low-risk permitted tools may execute without approval if the gateway authorizes each exact operation.

### G.5 Exact-operation fingerprint

The fingerprint binds:

- Requesting principal.
- Agent ID and version.
- Tool identity and version.
- Exact normalized parameters.
- Target resource identity and version.
- Tenant/workspace.
- Authorization decision reference.
- Expiry and status.

Execution is admitted only when the presented operation matches the approved fingerprint and the one-time token is unused.

### G.6 Rejection, expiry and material change

- Rejection blocks the operation and records the decision.
- Expiry invalidates approval; fresh authorization and approval are required.
- Material change includes parameter change, resource-version change, permission change, agent version/configuration change, tenant/workspace change or authorization change.
- A changed operation must never silently execute under the original approval.

### G.7 Revoked permissions before execution

- Permissions are revalidated at tool-execution time.
- Revoked membership/role/tool permission causes denial and audit, not execution.
- The execution may continue along a deterministic path only if subsequent operations remain authorised; otherwise it fails or halts with recorded reason.

### G.8 Duplicate requests and replay

- Tool operations carry stable idempotency keys.
- Duplicate execution attempts are rejected by one-time approval tokens or suppressed idempotently.
- Replay uses current permissions, tenant revalidation, immutable original history and a new linked execution.
- Previously approved operations are revalidated against the exact fingerprint; stale approvals cannot be reused.

### G.9 Outcomes and failures

- Completed, failed, halted and unresolved outcomes are shown without claiming external atomicity.
- Provider failures are recorded by adapters; no provider-specific error format leaks into core product language.
- Budget/kill switch halts further tool calls.
- `UNKNOWN` external outcomes require reconciliation before unsafe re-execution.

### G.10 Activity context

Relevant agent execution events may appear in activity history with actor, timestamp and related record where permitted. They do not replace immutable audit records and must not be labelled as audit evidence.

### G.11 Agent sequence diagram

```mermaid
sequenceDiagram
    participant U as Authorised user
    participant G as Trust gateway
    participant A as Agent runtime
    participant P as Provider adapter
    participant AP as Approver
    participant O as Operation layer
    participant AU as Audit/trace

    U->>G: Request agent interaction
    G->>A: Scoped decision + agent identity
    A->>G: Permission-filtered context request
    G-->>A: Allowed context
    A->>A: Deterministic path or model reasoning
    opt reasoning path
        A->>P: Normalized tool proposal
        P-->>A: Proposed tool call (untrusted)
    end
    A->>G: Authorize exact tool operation
    alt No approval required
        G-->>A: Permitted operation
    else Approval required
        A->>AP: Approval request with exact fingerprint
        AP-->>A: Approve / reject / expiry
        A->>G: Revalidate fingerprint + one-time token
        G-->>A: Permitted operation or denial
    end
    A->>O: Execute with idempotency key
    O-->>A: Result or unresolved outcome
    A->>AU: Append execution trace + audit evidence
    A-->>U: Status and outcome
```

---

## H. Workflow interaction and recovery flows

### H.1 Starting a workflow

- Entry via manual action, record event, schedule or internal event.
- ATLAS creates an instance from a pinned immutable definition version.
- Trigger permissions and tenant/workspace context are resolved from the authenticated/scoped principal.
- No external webhook trigger is available in first release.

### H.2 Tracking execution

Users with permission see:

- Instance state and pinned version.
- Current step/status where visible.
- Approval/wait state where applicable.
- Step history with actor, input, output and outcome.
- Retry/failure classification without pg-boss queue details.
- Correlation references for audit/telemetry separation.

### H.3 Approval and completion

- Approval steps quiesce the instance.
- Duplicate approval submissions are rejected by state transition and one-time token.
- Completion appends history; original history remains immutable.
- New definition versions affect new instances only.

### H.4 Failure and retry

- Transient failures retry; permanent failures are preserved for inspection/dead-letter handling.
- Retry uses stable idempotency keys.
- Numeric retry/backoff values remain AD-15 decisions; no value is invented here.
- Failed instances may be replayed only with current authorization and stable keys.

### H.5 Cancellation

- Cancellation sets `cancel_requested` and is checked at cancellation boundaries.
- Running external calls are not assumed reversible.
- Completed side effects receive compensation where supported; otherwise unresolved state and human follow-up are recorded.

### H.6 Uncertain external side effects

- ATLAS cannot atomically commit an external API effect with its own database state.
- Uncertain outcomes are marked unresolved, reconciled using stable keys/outcome queries, and escalated where reconciliation is impossible.
- No exactly-once external effect is promised.

### H.7 Duplicate delivery

- Duplicate transport delivery is removed by ATLAS inbox/deduplication.
- Duplicate events produce no duplicate step or business effect.
- pg-boss transport state is never shown as workflow truth.

### H.8 Workflow sequence diagram

```mermaid
sequenceDiagram
    participant T as Trigger / user
    participant W as ATLAS workflow engine
    participant G as Trust gateway
    participant S as Workflow step
    participant AP as Approver
    participant X as External system
    participant H as History/audit

    T->>W: Trigger instance from pinned version
    W->>G: Validate tenant + scoped decision
    G-->>W: Decision / deny
    loop Each step
        W->>G: Revalidate authorization at execution
        alt Approval wait
            W->>AP: Approval request
            AP-->>W: Decision
        else External effect
            W->>X: Idempotent call
            X-->>W: Result / unknown
        else Deterministic step
            W->>S: Execute step
        end
        W->>H: Append step history
        alt Transient failure
            W->>W: Retry with stable key
        else Permanent failure
            W->>H: Classify failed / dead-letter
        end
    end
    W-->>T: Complete / cancelled / failed / unresolved
```

---

## I. Dashboard data and navigation flows

### I.1 Pipeline area

| Field                        | Specification                                                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------- |
| Metric                       | Count of open opportunities grouped by pipeline stage.                                      |
| Source records               | Persisted Opportunity records and pipeline stage/list membership.                           |
| Organisation/workspace scope | Active organisation and workspace; workspace-scoped opportunities only where applicable.    |
| Permission filtering         | Only opportunities the user may read; denied records excluded from counts.                  |
| Empty state                  | Accurate “no permitted open opportunities in this stage/list” state; no placeholder number. |
| Navigation                   | Approved stage/list opens permitted opportunity records/list.                               |
| Freshness                    | Derived from persisted live records; no seconds/minutes/latency guarantee.                  |

### I.2 Tasks area

| Field                | Specification                                                         |
| -------------------- | --------------------------------------------------------------------- |
| Metrics              | Open task count; overdue task count.                                  |
| Source records       | Persisted tasks with PD-09 status and optional due date.              |
| Scope                | Active organisation/workspace.                                        |
| Permission filtering | Only permitted tasks are counted; overdue uses PD-09 local-date rule. |
| Empty state          | Accurate absence of open/overdue permitted tasks.                     |
| Navigation           | Task metric opens permitted task list/detail.                         |
| Freshness            | Live persisted values; no refresh interval invented.                  |

### I.3 Recent activity area

| Field                | Specification                                                                |
| -------------------- | ---------------------------------------------------------------------------- |
| Display              | Chronological latest activity entries.                                       |
| Fields               | Activity type, actor, timestamp and related record where permitted.          |
| Source records       | Persisted activity entries; relevant agent/workflow events where included.   |
| Scope                | Active organisation/workspace.                                               |
| Permission filtering | Related record and field permissions apply; no inaccessible values.          |
| Empty state          | Accurate “no permitted recent activity”.                                     |
| Navigation           | Opens permitted record/activity context; audit requires separate permission. |

### I.4 Agent and workflow outcomes area

| Field                | Specification                                                   |
| -------------------- | --------------------------------------------------------------- |
| Display              | Recent agent and workflow executions.                           |
| Statuses             | Running, awaiting approval, completed, failed where applicable. |
| Source records       | Persisted ATLAS execution records.                              |
| Scope                | Active organisation/workspace.                                  |
| Permission filtering | Execution and related-record visibility apply.                  |
| Empty state          | Accurate absence of permitted executions.                       |
| Navigation           | Opens permitted execution detail/approval review.               |
| Boundary             | pg-boss transport state is not displayed as workflow truth.     |

### I.5 Dashboard navigation diagram

```mermaid
flowchart TD
    D[Dashboard load] --> P[Pipeline area]
    D --> T[Tasks area]
    D --> A[Recent activity area]
    D --> E[Agent/workflow outcomes]
    P --> PP[Permission-filter open opportunities by stage]
    T --> TP[Permission-filter open + overdue tasks]
    A --> AP[Permission-filter latest activities]
    E --> EP[Permission-filter recent executions]
    PP --> O[Permitted opportunity records]
    TP --> TL[Permitted task list/detail]
    AP --> R[Permitted record activity context]
    EP --> ED[Permitted execution / approval detail]
    PP --> EMPTY[Accurate empty state]
    TP --> EMPTY
    AP --> EMPTY
    EP --> EMPTY
```

---

## J. Cross-cutting interaction behaviour

### J.1 Validation and form errors

- Validate required fields (for example task title and typed record fields) before submission.
- Invalid input leaves persisted state unchanged.
- Messages identify correctable input without exposing internal schema, policy or stack detail.
- Shared validation rules apply across UI and operation layer where practical.

### J.2 Loading and skeleton states

- Show neutral progress indicators while data/execution state loads.
- Do not show partial unauthorized records or placeholder metrics.
- Long-running agent/workflow operations show explicit execution status rather than indefinite generic loading.

### J.3 Empty states

- Empty states accurately represent absence of permitted data.
- They do not imply no data exists in other tenants/workspaces.
- Dashboard empty areas are per-area.

### J.4 Success feedback

- Confirm persisted outcomes: record saved, task completed, activity logged, workflow started, approval decided.
- Provide permitted next actions only.
- Never claim an external side effect completed when ATLAS has an unresolved outcome.

### J.5 Permission-denied responses

- External response returns opaque correlation reference only.
- No policy ID, rule name, denied field value or internal structure.
- Internal audit records policy reasoning.
- Agent/tool and workflow step denials are audited.

### J.6 Missing or inaccessible records

- Treat both as not-found or forbidden without revealing field values or existence where policy requires concealment.
- Direct URLs and API calls fail closed.
- Related-record links to inaccessible records are not rendered.

### J.7 Network interruptions

- Submissions use idempotency controls; retries do not duplicate business effects.
- Reconnection restores permitted state from persisted records, not stale local assumptions.
- Agent/workflow execution state is reconciled from ATLAS records after reconnect.
- No application-wide restart is implied by transport reconnection.

### J.8 Duplicate submissions

- User-visible duplicate save/approval/start attempts are rejected or idempotently suppressed.
- One-time approval tokens and stable idempotency keys prevent duplicate effects.
- Duplicate transport delivery is handled by ATLAS inbox/deduplication.

### J.9 Stale data and conflicting edits

- Detect stale edits where supported by record version information.
- Do not silently overwrite another principal’s changes.
- Workspace/context changes invalidate unsaved work submission under the new scope.
- Agent approval fingerprint invalidation follows §G.6.

### J.10 Session expiry

- Protected screens return to sign-in.
- No tenant data remains visible after expiry.
- Reauthentication re-resolves organisation/workspace context and permissions.

### J.11 Responsive web behaviour

- Core record and dashboard pages usable at 1440px and 390px widths (AR-037).
- No second/mobile client; responsive behaviour remains within the single web SPA.
- Detailed component behaviour and styling belong to Brand & Design Brief.

---

## K. Traceability

### K.1 Requirement accounting preserved

| Check               | Count/status                                    |
| ------------------- | ----------------------------------------------- |
| AR identifiers      | 99                                              |
| Active requirements | 98                                              |
| AR-087              | Superseded by AR-003; not active                |
| NFRs                | 8                                               |
| P0                  | 45                                              |
| P1                  | 21                                              |
| P2                  | 20                                              |
| Future              | 12                                              |
| AT-R01–AT-R24       | Original wording unavailable; not reconstructed |

### K.2 Capability-to-flow traceability

| #   | Capability                   | Relevant ARs / PD                      | Journeys        | Screens          |
| --- | ---------------------------- | -------------------------------------- | --------------- | ---------------- |
| 1   | Organisation registration    | AR-001, AR-003, AR-007, PD-01/07       | D.1             | S-02             |
| 2   | Authentication               | AR-007, AR-013, PD-06                  | D.2, D.20       | S-01, S-22       |
| 3   | Workspace                    | AR-004, AR-006, AR-028                 | D.3, D.20       | S-03, S-23       |
| 4   | Teams and permissions        | AR-008–AR-010; AR-014–AR-016 P1        | D.4, D.19, D.20 | S-04, S-21       |
| 5   | Customer and company records | AR-017–AR-020; AR-026 P1               | D.5, D.10       | S-06, S-07, S-13 |
| 6   | Leads and opportunities      | AR-017–AR-019; Opportunity canonical   | D.6, D.7        | S-08, S-09       |
| 7   | Pipelines                    | AR-021, AR-022; AR-033 P1              | D.7             | S-10             |
| 8   | Activities and tasks         | PD-09; AR-017; AR-024/036 P1 unchanged | D.8, D.9, D.10  | S-11, S-12, S-13 |
| 9   | Dashboard                    | PD-10; AR-032                          | D.11            | S-05             |
| 10  | Functional AI agent          | AR-011, AR-012, AR-049–AR-056          | D.12–D.15       | S-14–S-17        |
| 11  | Basic workflow               | AR-038–AR-045; pg-boss transport only  | D.16, D.17      | S-18, S-19       |
| 12  | Audit history                | AR-073, AR-045, AR-054, NFR-05         | D.18            | S-20             |

### K.3 NFR traceability

| NFR    | Flow expression                                                                                         |
| ------ | ------------------------------------------------------------------------------------------------------- |
| NFR-01 | All P0 behaviour in §D has verification expectations in PRD; implementation test plan remains separate. |
| NFR-02 | Every journey uses tenant context and gateway authorization; §C.2 and failure paths.                    |
| NFR-03 | Agent untrusted-input journey D.12/G.2 and operation validation.                                        |
| NFR-04 | Authentication journey D.2 and account controls S-22; no credentials in source/config.                  |
| NFR-05 | Mutation journeys generate structured tenant-tagged logs; audit remains separate.                       |
| NFR-06 | Versioned REST/OpenAPI is a technology boundary; no API contract invented here.                         |
| NFR-07 | Budget exhaustion behaviour is product-level halt/degradation; numeric values open under AD-15.         |
| NFR-08 | Responsive web and design-token compliance in §J.11 and PRD NFR-08; visual detail deferred.             |

### K.4 Product decision traceability

| Decision                                   | Flow expression                                             |
| ------------------------------------------ | ----------------------------------------------------------- |
| PD-01 startups                             | Product scope; no enterprise-only first-release features.   |
| PD-02 modular platform                     | Shared foundation, no module-owned identity/audit/workflow. |
| PD-03 agent-first                          | Managed agents, gateway, tools, approvals and traces.       |
| PD-04 long-term deployment direction       | SaaS first; customer-controlled future only.                |
| PD-05 first-release self-hosting exclusion | §A.5 exclusions.                                            |
| PD-06 web-first                            | Single web SPA; desktop excluded.                           |
| PD-07 twelve capabilities                  | §A.4, §K.2.                                                 |
| PD-08 quality bar                          | Functional/persistent/tested flows; no fake functionality.  |
| PD-09 activities/tasks minimum             | §D.8–D.10, §F.6–F.7, §I.2–I.3, S-11–S-13.                   |
| PD-10 dashboard metrics                    | §I, D.11, S-05, K.2.                                        |

No P1, P2 or Future requirement is claimed as satisfied merely because a related concept appears in an architecture document.

---

## L. Open questions and exclusions

### L.1 Genuine product decisions still open

These are not resolved by this specification:

- Concrete AI model provider and version, with AD-26 pricing/metering, retention/training, residency, tool-calling, rate-limit, availability and contract verification.
- Concrete OIDC provider product and operation model.
- AD-15 numeric values: budgets, retry values, approval expiry, quotas, RPO/RTO, coverage thresholds and related values.
- Search freshness contract for AR-026 P1.
- Post-first-release self-hosting facets.
- Exact first-release administrator capability catalogue beyond source-supported permissions.
- Any pricing, packaging or usage-tier product decisions.

### L.2 Behaviour explicitly deferred

- Full-text search as a P1 capability; first release uses indexed lookup only.
- Team grants, explainable decisions and delegated administration as P1 near-term requirements.
- Advanced agent inventory, multi-agent orchestration, provider portability testing and semantic metadata as P1/P2.
- Webhooks, MCP, composable dashboards, partial replay, AI-generated workflow drafts, environment promotion gates and configuration export/import.
- Automated notifications/reminders, recurring tasks, advanced task automation, integrated email and calendar integrations.
- Desktop, marketplace, application builder, full self-hosting, advanced analytics and extensive mobile.

### L.3 Details belonging to the Brand & Design Brief

- Visual layout, page composition and component styling.
- Final navigation visual treatment and iconography.
- Detailed empty-state copy and illustrations.
- Phase 0 token application rules.
- Accessibility design conventions beyond source requirements.
- Loading animations and confirmation visual patterns.
- Responsive breakpoint design details beyond the approved 1440px/390px verification widths.

### L.4 Details belonging to the Implementation Plan

- URL routes and component tree.
- API endpoints, schemas and OpenAPI contract.
- Database schemas and migrations.
- Concrete frontend support libraries and backend packages.
- OTel exporter/sampler and log sink.
- Migration runner product.
- Environment strategy, CI, test automation and deployment runbooks.
- Concrete retry/backoff and expiry configuration once product values exist.

### L.5 Known source gaps

- Original Phase 0 file is not in the repository; §§14–15 are reproduced in product sources.
- AT-R01–AT-R24 original wording is unavailable.
- AR-035, AR-036, AR-086, AR-091 and AR-095–AR-099 lack substantive standalone statements in the source.
- Exact role hierarchy and administrator catalogue remain unspecified.
- The concrete IdP and AI provider are intentionally open.

No gap was filled by assumption in this specification.

### L.6 Stop

This document is the authoritative application-flow specification for the approved first-release product. It does not authorise implementation, the Brand & Design Brief or the Implementation Plan. Await product-lead review.
