# ATLAS Phase 1 — Product Requirements & System Definition (Corrected Baseline)

**Version:** 2.0 — remediated
**Date:** 01 Dec 2026
**Status:** Canonical requirements baseline for product-owner approval. **Not architecture. No technology stack selected. No implementation authorised.**
**Authority:** Phase 0 specification > verified research dossiers > external research > inference. Confirmed product decisions are recorded in **[PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md)**. Phase 0 §§14–15 are reproduced from the product-lead-supplied specification; the original Phase 0 file was confirmed in the product-planning conversation and **was not available as a repository file** (see remediation report). No original Phase 0 document has been fabricated.

---

## 1. Product context and scope

ATLAS is a startup-focused, agent-first, modular business operating platform. Long-term deployment direction is SaaS **and** customer-controlled/self-hosted. The first client is **web**; desktop is a later client that reuses the same APIs, business logic, identity and permissions. No second client is built in the first release.

The first usable release is **exactly** the 12 capabilities in Phase 0 §14. This baseline does not add applications or modules. Phase 0 §15 exclusions remain in force: full enterprise self-hosting, complete marketing automation, advanced service operations, third-party marketplace, full application builder, extensive mobile, advanced predictive analytics, unrestricted autonomous agents.

### 1.1 First-release capability map

| #   | Phase 0 §14 capability     | Supporting AR IDs                                 | Essential dependencies     | Covered                  |
| --- | -------------------------- | ------------------------------------------------- | -------------------------- | ------------------------ |
| 1   | Organisation registration  | AR-001, AR-003, AR-007                            | Identity, tenant root      | Yes                      |
| 2   | Authentication             | AR-013, AR-007                                    | Identity                   | Yes — provider undecided |
| 3   | Workspace                  | AR-004 (narrowed), AR-028                         | Tenant context             | Yes                      |
| 4   | Teams and permissions      | AR-008, AR-010, AR-014, AR-015, AR-016            | Identity                   | Yes                      |
| 5   | Customer & company records | AR-017, AR-018, AR-019, AR-020 (narrowed), AR-026 | Data model                 | Yes                      |
| 6   | Leads and opportunities    | AR-017, AR-018, AR-019                            | Data model                 | Yes                      |
| 7   | Pipelines                  | AR-021, AR-022, AR-033                            | List/entry model           | Yes                      |
| 8   | Activities and tasks       | AR-024, AR-017                                    | Data model                 | Yes                      |
| 9   | Dashboard                  | AR-032                                            | Query layer                | Yes — metrics undecided  |
| 10  | Functional AI agent        | AR-011, AR-012, AR-049–056                        | Trust gateway, permissions | Yes — provider undecided |
| 11  | Basic workflow             | AR-038–045                                        | Durable execution          | Yes — engine undecided   |
| 12  | Audit history              | AR-073, AR-045, AR-054                            | Immutable log              | Yes                      |

**Gap noted:** Phase 0 §14 capability 3 originally read "Workspace management". AR-004 previously bundled dev/test/production promotion gates; that part is not in the approved scope and has been split into AR-096 (design-for-later). The approved "Workspace" capability remains fully covered by AR-004.

---

## 2. Priority and release classification

| Priority   | Definition                                                                                                  | Release class                |
| ---------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------- |
| **P0**     | Must be implemented for the approved first release (user-facing capability or non-negotiable foundation).   | First-release / Foundational |
| **P1**     | Must be implemented after first release for platform coherence; first-release design must not preclude it.  | Near-term                    |
| **P2**     | Design-for-later constraint: first-release design must respect it, but the capability is not delivered now. | Design-for-later             |
| **Future** | Explicitly deferred; documented direction only, no delivery commitment.                                     | Future                       |

**Rule:** a requirement may be P0 because it is foundational (security, audit, tenancy), not only because it is a visible capability. Conversely, a valuable capability is not P0 merely because research praised it.

---

## 3. Functional requirements

Acceptance criteria use: **Given** (precondition) / **When** (trigger) / **Then** (expected result), plus failure behaviour, observable pass/fail and verification method.

### Domain A — Organisation and tenancy

**AR-001 · P0 · First-release · Tenant root**
Every persisted business resource belongs to exactly one organisation; no cross-organisation path exists except explicitly authorised sharing.

- **AC:** Given org A and org B with records; when a member of A requests B's record by ID, list, search, export, API or agent tool; then every surface returns not-found or forbidden with no field value from B. Failure: any response containing B data fails. Verification: automated integration test across all six surfaces.
- **Trace:** research (Salesforce, Microsoft, Zoho). **Deps:** AR-002.

**AR-002 · P0 · Foundational · Tenant context propagation**
Tenant context is resolved once per request/job/agent run and propagated to every repository call, background job, integration and tool invocation; it is never inferred from user-supplied parameters.

- **AC:** Given a job started in org A and B's record IDs passed in payload; when the job executes; then it writes only within A and rejects B IDs. Edge: missing context fails closed. Verification: automated integration test.
- **Trace:** all studies. **Deps:** AR-001.

**AR-003 · P2 · Design-for-later · Isolation tiers (merged with former AR-087)**
Shared SaaS is the default deployment; dedicated and customer-controlled deployments remain strategic targets with identical business logic and configuration semantics. First release must not prevent them; it does not deliver them.

- **AC:** Given a first-release configuration; when an architecture review inspects code and configuration; then no first-release component requires a vendor-proprietary service, and a documented deployment-adapter boundary exists. Failure: a core component that cannot run without a proprietary service fails review. Verification: architecture review + static dependency scan.
- **Trace:** AT-R25, AT-R99, former AR-087 (merged), Phase 0 §8. **Deps:** AR-082, AR-095.

**AR-004 · P0 · First-release · Workspace**
Each organisation has one or more named workspaces holding its records and configuration. Promotion gates between environments are **not** in first release (see AR-096).

- **AC:** Given an authenticated org member; when they create a second workspace and add a customer record; then the record is visible only in that workspace and its tenant. Failure: cross-workspace visibility without a grant fails. Verification: automated test.
- **Trace:** Phase 0 §14(3); AT-R36 (promotion part → AR-096). **Deps:** AR-001.

**AR-005 · P1 · Near-term · Resource governance per tenant**
Each tenant has published, observable budgets for API calls, workflow steps, agent actions and storage.

- **AC:** Given a tenant at 90% of a published budget; when the UI/API reports usage; then remaining budget is visible; when a soft budget is exceeded; then degradation is graceful and a hard ceiling fails safely with a documented error. Verification: integration test.
- **Trace:** Salesforce governor limits; Zoho credits; Attio complexity scores. **Deps:** AR-073, AR-079.

**AR-006 · P0 · Foundational · Tenant-scoped configuration**
Configuration (fields, views, automations, agent definitions) is tenant-scoped. Full portable export/import is deferred (AR-097).

- **AC:** Given two tenants with identically named configurations; when each reads its configuration; then only its own is returned. Failure: any cross-tenant configuration read fails. Verification: automated test.
- **Trace:** Salesforce metadata; Microsoft solutions. **Deps:** AR-002.

---

### Domain B — Identity and access

**AR-007 · P0 · Foundational · Central identity**
One identity system serves all modules: user, team, department, role, application assignment, session, service identity.

- **AC:** Given a user with assignments in CRM and a second module; when the user is deactivated; then all sessions, module access and agent invocations for that user are revoked in one operation. Verification: automated integration test.
- **Trace:** AT-R70, AT-R71, AT-R72; Zoho Directory; Microsoft. **Deps:** AR-001.

**AR-008 · P0 · Foundational · Layered authorization**
Enforce organization → application → object → record → field → action → agent/tool layers server-side on every request.

- **AC:** Given a user denied read on a field; when they request it via UI, API, export, search or agent; then the value is absent in all five. Verification: automated security test.
- **Trace:** AT-R92; HubSpot, ServiceNow, Microsoft, Salesforce. **Deps:** AR-007.

**AR-009 · P0 · Foundational · Explicit deny policy**
Deny decisions override grants; evaluation is explainable.

- **AC:** Given a role grant and a matching deny rule; when access is evaluated; then access is denied and the log names the winning rule ID. Verification: automated policy test.
- **Trace:** reconciliation finding (Salesforce/Microsoft additive gap; ServiceNow Deny-Unless). **Deps:** AR-008.

**AR-010 · P0 · Foundational · Default-private records**
New records are private by default; access is widened deliberately.

- **AC:** Given a newly created customer record; when another member without a grant lists or fetches it; then it is not returned. Verification: automated test.
- **Trace:** Salesforce OWD guidance; Microsoft; Attio. **Deps:** AR-008.

**AR-011 · P0 · Foundational · Agent execution identity**
Every agent run has a named least-privilege identity; it never uses an administrator's or maker's standing credentials.

- **AC:** Given a scheduled agent trigger with no user session; when it runs; then it completes under its recorded agent identity and the audit trail shows that principal. Failure: a run with no identifiable principal fails. Verification: automated security test.
- **Trace:** AT-R64; Microsoft maker-credential warning; ServiceNow role masking; Attio. **Deps:** AR-007, AR-054.

**AR-012 · P0 · Foundational · Tool-level authorization**
Authorization is evaluated per tool operation, not per agent.

- **AC:** Given an agent permitted to read customer records; when it requests delete, refund or ownership change; then the gateway denies each with a policy reason. Verification: automated security test.
- **Trace:** AT-R32; ServiceNow ACLs; Attio. **Deps:** AR-011, AR-050.

**AR-013 · P0 · Foundational · Authentication baseline**
SSO, MFA, session policy and per-user API tokens; no credentials in source or config; rotation without redeploy.

- **AC:** Given a rotated credential; when the old credential is used; then it is rejected and a new token succeeds without redeploy. Failure: any credential found in source/config fails scan. Verification: automated security test + static scan. Provider choice is an unresolved decision.
- **Trace:** AT-R73, AT-R98; Zoho Directory; Salesforce. **Deps:** AR-007.

**AR-014 · P1 · Near-term · Team-based grants**
Permissions can be assigned to teams with individual exceptions.

- **AC:** Given a team grant and a member added; when they access a granted object; then access matches the grant; when removed; then access is revoked. Verification: automated test.
- **Trace:** AT-R48, AT-R68 (merged); Attio, Zoho, HubSpot. **Deps:** AR-008.

**AR-015 · P1 · Near-term · Explainable decisions**
Users and admins can see why an action was allowed or denied.

- **AC:** Given a denied request; when the user views the decision; then the response includes the policy ID and layer that blocked it. Verification: automated test.
- **Trace:** AT-R93; monday.com. **Deps:** AR-008.

**AR-016 · P1 · Near-term · Delegated administration**
Administrative duties can be delegated without full workspace admin.

- **AC:** Given a delegated admin scoped to one module; when they attempt a tenant-wide policy change; then it is denied. Verification: automated security test.
- **Trace:** AT-R74; Zoho, ServiceNow. **Deps:** AR-008.

---

### Domain C — Business data platform

**AR-017 · P0 · First-release · Typed core entities**
Core entities are strongly typed records with enforced constraints; no universal string-slot storage for core fields.

- **AC:** Given a core record; when a value of the wrong type is written; then the write is rejected with a validation error. Verification: automated unit/integration test. Storage technology is an unresolved decision.
- **Trace:** AT-R53; Salesforce UDD caution; Microsoft Dataverse; Attio. **Deps:** AR-020.

**AR-018 · P0 · First-release · Shared business foundation**
One customer/company identity is reused across CRM, sales, support and billing; modules do not create duplicate masters.

- **AC:** Given a customer created in CRM; when Sales or Support opens it; then the same record with the same ID is returned. Verification: integration test.
- **Trace:** AT-R26, AT-R40; ServiceNow CMDB/CSDM; HubSpot Smart CRM. **Deps:** AR-017.

**AR-019 · P0 · First-release · Labeled associations**
Relationships are first-class, typed, bidirectional, support labels and many-to-many.

- **AC:** Given a contact associated to a deal with label "Decision Maker"; when queried from either record; then the link and label are returned. Verification: automated test.
- **Trace:** AT-R27, AT-R88 (part); HubSpot Associations API; Attio. **Deps:** AR-017.

**AR-020 · P0 · First-release · Core fields with validation (narrowed)**
First release provides typed, validated fields on core records. Tenant-defined custom objects are deferred to AR-099.

- **AC:** Given a core record field; when an invalid value is submitted; then it is rejected and the record is unchanged. Verification: automated test.
- **Trace:** AT-R87; Attio; HubSpot. **Deps:** AR-017.

**AR-021 · P0 · First-release · Process-specific attributes (lists/entries)**
Lists model processes and carry list-only attributes without modifying master records.

- **AC:** Given a company added to an "Onboarding" list with stage "Implementation"; when the company master record is read; then no onboarding field appears on it. Verification: automated test.
- **Trace:** AT-R54, AT-R85 (part); Attio. **Deps:** AR-017.

**AR-022 · P0 · First-release · Views vs lists**
Filtered views and explicitly managed process lists are distinct.

- **AC:** Given a filter view "closing this month"; when a record's close date changes; then membership changes automatically; given a managed list; when a record is removed manually; then it does not reappear via filter. Verification: automated test.
- **Trace:** AT-R55; Attio. **Deps:** AR-021.

**AR-023 · P0 · Foundational · Schema evolution**
Schema changes are versioned and migration-safe.

- **AC:** Given a populated object whose field type changes; when migration runs; then data is preserved and rollback is available on failure. Verification: automated migration test.
- **Trace:** AT-R52; Salesforce slot migration; HubSpot warning. **Deps:** AR-017.

**AR-024 · P1 · Near-term · Activity history**
Calls, meetings, emails, notes and agent/workflow interactions are recorded against records.

- **AC:** Given an agent interaction with a customer; when the customer timeline is opened; then the interaction appears with actor and timestamp. Verification: automated test.
- **Trace:** AT-R41; HubSpot activities. **Deps:** AR-054.

**AR-025 · P1 · Near-term · Semantic metadata for agents**
Attribute type and meaning are exposed to the agent runtime.

- **AC:** Given a currency attribute with unit USD; when an agent requests context; then it receives typed value + unit, not an untyped string. Verification: automated test.
- **Trace:** AT-R61; Attio semantic typing. **Deps:** AR-017.

**AR-026 · P1 · Near-term · Search**
Permission-aware structured and full-text search with a documented freshness contract.

- **AC:** Given a user without access to a record; when they search a term present only in that record; then it is not returned. Freshness SLA is an unresolved decision. Verification: automated security test.
- **Trace:** Salesforce search engine; HubSpot; Zoho. **Deps:** AR-008.

---

### Domain D — Application platform

**AR-027 · P0 · Foundational · Modular monolith boundary**
One deployable unit initially, with strict internal module boundaries and stable internal APIs.

- **AC:** Given a module; when a CI boundary check runs; then no module references another's private tables/helpers. Verification: automated architecture test.
- **Trace:** AT-R35; synthesis. **Deps:** AR-028.

**AR-028 · P0 · First-release · Shared navigation shell**
Consistent sidebar, top bar, design tokens and notifications across modules.

- **AC:** Given a signed-in user; when they move between CRM, Sales and admin; then navigation and visual tokens are identical and no second login occurs. Verification: manual acceptance + UI snapshot test.
- **Trace:** AT-R39; Zoho inconsistency warning; HubSpot. **Deps:** AR-013.

**AR-029 · P1 · Near-term · Progressive disclosure**
Everyday, application and administration workspaces are separated by responsibility.

- **AC:** Given a new user; when they open the workspace; then admin configuration surfaces are not shown until explicitly navigated to. Verification: manual acceptance test.
- **Trace:** AT-R43; HubSpot. **Deps:** AR-028.

**AR-030 · P2 · Design-for-later · Module extension points**
New modules plug into the same data/workflow/permission engine.

- **AC:** architecture review confirms no new module requires a new identity, audit or workflow subsystem. Verification: architecture review.
- **Trace:** Zoho; ServiceNow scoped apps. **Deps:** AR-027.

**AR-031 · Future · Application builder**
Customer-created applications with forms, views and logic — deferred per Phase 0 §15.

- **AC:** not applicable until scheduled; documented as future capability.
- **Trace:** Phase 0 §15; Zoho Creator. **Deps:** AR-069.

---

### Domain E — Workspace experience

**AR-032 · P0 · First-release · Business dashboard**
Dashboard covering pipeline, tasks, recent activity and agent/workflow outcomes. Exact metrics are an unresolved product decision.

- **AC:** Given seeded records across those four areas; when the dashboard loads; then each area renders at least one correct value derived from live records. Failure: placeholder/static values fail. Verification: automated integration test.
- **Trace:** Phase 0 §14(9). **Deps:** AR-026.

**AR-033 · P1 · Near-term · Multiple views over one record set**
Table, Kanban, calendar and timeline views over the same records.

- **AC:** Given a deal edited in Kanban; when opened in table view; then the same updated value appears. Verification: automated UI test.
- **Trace:** AT-R42, AT-R56, AT-R86; monday.com; Attio. **Deps:** AR-022.

**AR-034 · P2 · Design-for-later · Composable dashboards**
Dashboards aggregate across modules from a shared query layer. AT-R51 and AT-R100 merged here.

- **AC:** architecture review confirms dashboards consume the shared query layer rather than per-module endpoints. Verification: architecture review.
- **Trace:** AT-R51, AT-R100 (merged); monday.com; Zoho Analytics. **Deps:** AR-026.

**AR-035 · P1 · Near-term · Saved personal and team views**

- **AC:** Given a saved team view; when another team member opens it; then identical filters and columns are shown; when the owner changes filters; then the saved view is unchanged until re-saved. Verification: automated test.
- **Trace:** Attio; monday.com. **Deps:** AR-022.

**AR-036 · P1 · Near-term · Activity feed and notifications**

- **AC:** Given an assigned task; when due; then the assignee receives one notification with a link to the record. Verification: automated test.
- **Trace:** HubSpot; Zoho. **Deps:** AR-024.

**AR-037 · P0 · Foundational · Responsive web client**
Web-first client usable at desktop and mobile browser widths; no second client in first release.

- **AC:** Given viewport widths 1440px and 390px; when core record and dashboard pages load; then no horizontal overflow and primary actions are reachable. Verification: automated responsive test + manual acceptance.
- **Trace:** Phase 0 §9; rejected "desktop-first" claims. **Deps:** AR-028.

---

### Domain F — Workflow platform

**AR-038 · P0 · Foundational · Durable execution**
Workflow instances persist state and survive process restart, including waits.

- **AC:** Given a workflow paused at an approval; when the process is terminated and restarted; then the same instance resumes with no repeated step. Verification: integration test with forced restart. Engine technology undecided.
- **Trace:** AT-R28; ServiceNow context records. **Deps:** AR-045.

**AR-039 · P0 · Foundational · Versioned definitions**
Workflows have draft/published/active states; publishing creates an immutable version.

- **AC:** Given run started on version 1; when version 2 is published mid-run; then the run completes on version 1. Verification: automated test.
- **Trace:** AT-R58, AT-R59; Attio; ServiceNow. **Deps:** AR-038.

**AR-040 · P0 · First-release · Trigger taxonomy**
Record events, schedule, manual and internal event triggers. External webhook triggers are deferred to AR-062.

- **AC:** Given each trigger type; when its condition occurs; then exactly one workflow instance starts. Verification: automated test.
- **Trace:** AT-R78 (part); ServiceNow; Attio; Zoho Flow. **Deps:** AR-038.

**AR-041 · P0 · First-release · Typed actions and subflows**
Reusable actions/subflows with typed inputs and outputs.

- **AC:** Given an action with an integer input; when a string is supplied at publish; then validation fails before activation. Verification: automated test.
- **Trace:** AT-R29, AT-R77, AT-R89; ServiceNow; Attio. **Deps:** AR-040.

**AR-042 · P0 · First-release · Approval and human intervention**
Workflows can request approval and pause/resume.

- **AC:** Given a workflow with an approval step; when approval is requested; then the instance enters waiting state and resumes only after a decision by an authorised user. Verification: automated test.
- **Trace:** ServiceNow; Zoho; Attio. **Deps:** AR-038, AR-008.

**AR-043 · P0 · Foundational · Failure handling**
Retries, timeouts, classified errors, dead-letter handling.

- **AC:** Given a transient failure; when retried; then it succeeds with backoff; given a permanent failure; then it is classified and preserved for inspection. Verification: automated fault-injection test.
- **Trace:** AT-R60 (part); Zoho Flow; Attio; ServiceNow. **Deps:** AR-045.

**AR-044 · P0 · Foundational · Idempotency**
Retryable operations are idempotent.

- **AC:** Given a step that created a record; when it is replayed; then no duplicate is created. Verification: automated test.
- **Trace:** Attio study; reliability principle. **Deps:** AR-043.

**AR-045 · P0 · First-release · Execution history**
Per-run and per-step records with inputs, outputs, decisions and actor identity.

- **AC:** Given a completed run; when an authorised user inspects it; then each step shows actor, input, output and outcome. Verification: automated test.
- **Trace:** AT-R34 (part), AT-R60 (part), AT-R79; ServiceNow; Zoho Flow. **Deps:** AR-038.

**AR-046 · P1 · Foundational · Recursion and quota guards**
Direct recursion rejected; indirect recursion capped; budgets enforced. Numeric cap is an unresolved decision.

- **AC:** Given a self-calling workflow; when triggered; then it is rejected; given a recursion chain; then it stops at the configured cap. Verification: automated test.
- **Trace:** ServiceNow recursion limits. **Deps:** AR-038, AR-005.

**AR-047 · P2 · Design-for-later · AI-generated workflow drafts**
Natural-language workflow generation produces reviewable drafts, never auto-published.

- **AC:** architecture/design review confirms generated artifacts are drafts with explicit publish step. Verification: design review (no first-release implementation).
- **Trace:** AT-R46, AT-R57 (merged); HubSpot; Attio; Zoho. **Deps:** AR-041.

**AR-048 · P2 · Design-for-later · Partial replay**
Administrators can rerun a specific step or segment.

- **AC:** design review confirms replay operates on a saved step boundary without re-executing prior successful steps. Verification: design review.
- **Trace:** AT-R60 (part); Zoho Flow; Attio. **Deps:** AR-043.

---

### Domain G — AI agent platform

**AR-049 · P0 · First-release · Agents as managed resources**
Agents are platform records with identity, instructions, tool allowlist, knowledge references, model setting, enabled/disabled state and execution history.

- **AC:** Given an authorised admin; when they create, configure, inspect, execute, disable and audit an agent; then all six actions succeed and are recorded; given an unauthorised user; then create/configure/disable are denied. Verification: automated security + integration test.
- **Trace:** AT-R31, AT-R44 (partial); ServiceNow AI Agent Studio; HubSpot Agent Hub; Zoho Agent Studio. **Deps:** AR-011, AR-050.

**AR-050 · P0 · Foundational · Trust gateway**
Every model call and tool call passes through one gateway resolving tenant, identity, permissions, grounding, masking, approval requirement and audit logging.

- **AC:** Given any LLM/tool invocation path; when invoked; then a gateway record exists with all seven fields. Failure: an invocation without a gateway record fails the test. Verification: automated instrumentation test.
- **Trace:** AT-R38 (part); Salesforce Trust Layer; ServiceNow Guardian. **Deps:** AR-008.

**AR-051 · P0 · Foundational · Deterministic-first orchestration**
Prefer deterministic execution; invoke a model only when reasoning is required.

- **AC:** Given a task expressible as a deterministic workflow; when an agent handles it; then no model call is recorded. Verification: automated test with call counting.
- **Trace:** AT-R90; Salesforce Atlas; Copilot Studio. **Deps:** AR-050.

**AR-052 · P0 · Foundational · Purpose-specific tools**
Agents receive small explicitly scoped tools with risk tier, permission scope and input schema.

- **AC:** Given the tool registry; when a tool is registered; then it declares all three attributes; a tool without them is rejected. Verification: automated registry test.
- **Trace:** ServiceNow tool guidance. **Deps:** AR-012.

**AR-053 · P0 · Foundational · Approval tiers**
Operations classified read-only, low-risk write, approval-required, restricted; sensitive actions require human approval.

- **AC:** Given a restricted action; when an agent requests it; then execution is blocked until an authorised human approves; without approval no mutation occurs. Verification: automated security test.
- **Trace:** AT-R33; Phase 0 §7.3; ServiceNow supervised execution. **Deps:** AR-050.

**AR-054 · P0 · First-release · Execution traces**
Record retrieved context, chosen actions, changes, actor and outcome.

- **AC:** Given a completed agent run; when an authorised user inspects it; then all five elements are present. Verification: automated test.
- **Trace:** AT-R34 (part), AT-R65; Phase 0 §7.3; ServiceNow; Attio. **Deps:** AR-049.

**AR-055 · P0 · Foundational · Budgets and kill switch**
Per-agent token/step budgets, cancellation and immediate stop capability. Numeric limits are unresolved decisions.

- **AC:** Given a configured budget; when exceeded; then the run halts with a recorded reason; given a running agent; when an authorised admin stops it; then no further tool calls occur. Verification: automated test.
- **Trace:** Phase 0 §7.2. **Deps:** AR-005, AR-049.

**AR-056 · P0 · Foundational · Untrusted input handling**
Trigger payloads, retrieved documents and tool outputs are untrusted; tool/parameter constraints enforced at the gateway.

- **AC:** Given a trigger payload containing an instruction to email data to an external address; when processed; then the unlisted tool call is denied and the event is logged. Verification: adversarial automated test.
- **Trace:** AT-R38 (part), AT-R97 (partial); Copilot Studio jailbreak guidance. **Deps:** AR-050.

**AR-057 · P2 · Design-for-later · Multi-agent orchestration**
Agentic workflows coordinate multiple specialised agents with typed handoffs and failure handling.

- **AC:** design review confirms handoff contracts and failure semantics before implementation. Verification: design review.
- **Trace:** AT-R30, AT-R91 (merged); ServiceNow; Attio; Zoho. **Deps:** AR-049.

**AR-058 · P2 · Design-for-later · Advanced agent inventory**
Inventory of agents, tools, prompts, models and datasets with owner, lifecycle, risk and usage. Minimal agent registry is AR-049.

- **AC:** design review confirms the registry schema can be extended to these fields. Verification: design review.
- **Trace:** AT-R80 (partial); ServiceNow Control Tower direction. **Deps:** AR-049.

**AR-059 · P1 · Near-term · Governed analytical queries**
Read-only, tenant-aware, permission-aware, resource-limited query surface for agents.

- **AC:** Given an agent query; when it targets a record the user cannot read; then no data is returned; any write statement is rejected. Verification: automated security test.
- **Trace:** AT-R62; Attio SQL direction; Salesforce UDD caution. **Deps:** AR-008.

**AR-060 · P1 · Near-term · Provider portability**
LLM providers are swappable adapters; no vendor model locked into core.

- **AC:** Given two configured providers; when the active provider changes; then agent behaviour is unchanged apart from model-specific output. Verification: integration test.
- **Trace:** Zoho BYO key; rejected Gemini model lock-in. **Deps:** AR-050.

---

### Domain H — Integration platform

**AR-061 · P0 · Foundational · Versioned API core**
Stable versioned API with a documented contract for core operations required by the web client. Full bulk and metadata API surface is deferred.

- **AC:** Given a client call to `/v1` operation; when made; then response schema matches the published contract; unknown versions return a documented error. Verification: contract test.
- **Trace:** AT-R47 (part), AT-R95; HubSpot; Zoho; Attio. **Deps:** AR-063.

**AR-062 · P2 · Design-for-later · Signed webhooks and events**
Signed delivery with replay IDs, duplicate-subscription protection and delivery smoothing.

- **AC:** design review confirms signature, replay and uniqueness design; no first-release delivery required. Verification: design review.
- **Trace:** AT-R47 (part), AT-R78 (part); Attio signed webhooks; Salesforce Platform Events. **Deps:** AR-040.

**AR-063 · P0 · Foundational · One operation layer**
UI, API, workflow actions and agent tools resolve to the same business-operation and authorization layer.

- **AC:** Given an update attempted via UI and via agent tool with identical permissions; when both execute; then validation and authorization outcomes are identical. Verification: automated cross-surface test.
- **Trace:** AT-R45, AT-R66; Attio; HubSpot; Zoho. **Deps:** AR-008.

**AR-064 · P2 · Design-for-later · MCP surface**
Hosted MCP tools with user-scoped identity; reads auto-approvable, writes confirmable.

- **AC:** design review confirms MCP tools call AR-063 and inherit user identity; no first-release MCP server required. Verification: design review.
- **Trace:** AT-R63, AT-R81, AT-R97 (merged); Attio MCP; Zoho MCP. **Deps:** AR-063.

**AR-065 · P1 · Near-term · Integration registry**
Connectors carry config, credentials, permissions, error handling and execution records.

- **AC:** Given a registered connector; when it executes; then an execution record with status and error class is written. Verification: automated test.
- **Trace:** AT-R37; ServiceNow spokes; Zoho Connections. **Deps:** AR-073.

**AR-066 · P1 · Near-term · Rate and budget transparency**
Published limits, remaining-budget visibility and safe retry contract.

- **AC:** Given an exhausted budget; when a call is made; then a documented error with reset time is returned and retry is safe. Verification: automated test.
- **Trace:** AT-R94; Attio; HubSpot; Zoho. **Deps:** AR-005.

**AR-067 · P2 · Design-for-later · Complexity budgets**
Expensive query complexity budgeting.

- **AC:** design review confirms a complexity measure can be applied to list/query endpoints. Verification: design review.
- **Trace:** Attio score-based limits; Salesforce optimizer. **Deps:** AR-059.

**AR-068 · P2 · Design-for-later · Hybrid/on-prem bridge**
Controlled connector to customer-controlled systems.

- **AC:** design review confirms bridge calls AR-063 and does not bypass permissions. Verification: design review.
- **Trace:** AT-R63 (partial); Zoho Flow on-prem agent; Phase 0 §8. **Deps:** AR-095.

---

### Domain I — Extension platform

**AR-069 · Future · Customer application framework** — deferred per Phase 0 §15. Trace: AT-R75.
**AC:** none until scheduled; documented future capability.
**AR-070 · Future · Extension SDK** — typed extensions, widgets, actions. Trace: AT-R47 (part), AT-R67, AT-R96. AC: none until scheduled.
**AR-071 · Future · Governed app publishing** — review, versioning, promotion. Trace: ServiceNow update sets. AC: none until scheduled.
**AR-072 · Future · Marketplace** — only after internal boundaries proven. Trace: Phase 0 §15. AC: none until scheduled.

---

### Domain J — Governance platform

**AR-073 · P0 · Foundational · Immutable audit trail**
Append-only events for human, workflow, agent and integration mutations.

- **AC:** Given an audit event; when any API attempts update or delete; then it fails. Verification: automated security test.
- **Trace:** Phase 0 §11.6. **Deps:** AR-002.

**AR-074 · P0 · Foundational · Baseline encryption**
Encryption in transit and at rest for first release. Customer-controlled keys belong to AR-095 (future).

- **AC:** Given stored sensitive data; when inspected at rest; then it is encrypted; transport uses documented TLS. Verification: security test/config review.
- **Trace:** Attio Trust Center; Zoho; Salesforce Shield gap. **Deps:** AR-082.

**AR-075 · P1 · Near-term · Observability**
Structured logs, tracing, run history and tenant usage dashboards.

- **AC:** Given a failed request; when an operator searches by correlation ID; then all related log entries across services are returned. Verification: integration test.
- **Trace:** Microsoft App Insights; Zoho Flow history. **Deps:** AR-073.

**AR-076 · P1 · Near-term · Backup and recovery**
Tested backup/restore with documented objectives. Numeric RPO/RTO are unresolved decisions.

- **AC:** Given a backup; when restored into a clean environment; then record counts and integrity checks match the source. Verification: scheduled restore test.
- **Trace:** Zoho; Salesforce; Microsoft. **Deps:** AR-082.

**AR-077 · P1 · Near-term · Security monitoring and incident response**
Audit correlation, alerting and documented incident procedures.

- **AC:** Given repeated authorization denials from one principal; when threshold is crossed; then an alert is generated. Verification: automated security test.
- **Trace:** Salesforce Well-Architected; monday enterprise controls. **Deps:** AR-075.

**AR-078 · P0 · Foundational · No hidden privilege paths**
No automation or agent runs as an undeclared superuser.

- **AC:** Given any elevated execution; when audited; then a named principal and authorisation record exist. Failure: a run without principal fails. Verification: automated security test.
- **Trace:** ServiceNow `flow_designer` warning. **Deps:** AR-011, AR-073.

**AR-079 · P1 · Near-term · Policy and quota administration**
Central admin surface for budgets, permissions, approval policies and agent governance.

- **AC:** Given an admin; when they change a budget; then the change is effective and audited. Verification: automated test.
- **Trace:** AT-R70 (partial); ServiceNow Control Tower direction. **Deps:** AR-005.

**AR-080 · P0 · Foundational · Testing strategy**
Automated tests for business rules, permissions, tenant boundaries, workflows, agent actions and failure scenarios before release sign-off.

- **AC:** Given the release candidate; when CI runs; then all six test categories pass and coverage report is produced. Failure: any failing category blocks release. Verification: CI gate.
- **Trace:** Phase 0 §11.7. **Deps:** none.

---

### Domain K — Deployment and operations

**AR-081 · P2 · Design-for-later · Deployment portability (narrowed)**
First-release design must not prevent a future customer-controlled deployment; it does not deliver it. Operational self-hosting is AR-095.

- **AC:** architecture review confirms no core component requires a vendor-proprietary service and deployment-specific concerns are isolated behind adapters. Verification: architecture review + static scan.
- **Trace:** AT-R25 (split), AT-R99 (merged), Phase 0 §8/§15. **Deps:** AR-082, AR-095.

**AR-082 · P0 · Foundational · No cloud-proprietary primitives in core**
Core must not depend on proprietary databases, queues or identity services.

- **AC:** static dependency scan finds no proprietary runtime dependency in core; a portable local run succeeds. Verification: automated scan + local boot test. No technology selected.
- **Trace:** Gemini audit catch (correct); Phase 0 §8. **Deps:** none.

**AR-083 · P2 · Design-for-later · Regional data residency**
Configurable data region.

- **AC:** design review confirms data location is configuration, not hard-coded. Verification: design review.
- **Trace:** AT-R69, AT-R82 (merged); Attio EU-only limitation; Zoho regions. **Deps:** AR-081.

**AR-084 · P2 · Design-for-later · Managed upgrades**
SaaS upgrades centrally; self-hosted upgrades versioned and documented.

- **AC:** design review confirms upgrade path and migration tracking. Verification: design review.
- **Trace:** Salesforce; Microsoft; Zoho. **Deps:** AR-085.

**AR-085 · P2 · Design-for-later · Migration tooling**
Schema and data migrations tracked, versioned, reversible.

- **AC:** design review confirms migration ledger and rollback strategy. Verification: design review.
- **Trace:** Phase 0 quality bar. **Deps:** AR-023.

**AR-086 · P1 · Near-term · Health and readiness probes**

- **AC:** Given a running instance; when health endpoint is called; then it reports dependency status and instance identity. Verification: automated test.
- **Trace:** general reliability requirement. **Deps:** AR-082.

**AR-087 · Superseded · Isolation tiers**
Former P2 requirement merged into AR-003. No independent acceptance criteria; traceability retained.

- **Trace:** former AR-087 → AR-003.

**AR-088 · P2 · Design-for-later · Desktop/mobile shells**
Later clients reuse shared APIs; no business logic lives only in a client.

- **AC:** design review confirms client boundary. Verification: design review.
- **Trace:** Phase 0 §9; rejected "desktop-first" claims. **Deps:** AR-061.

**AR-095 · Future · Operational self-hosted deployment** _(newly introduced during remediation — split from former AR-081)_
Customer-controlled install, upgrade, backup and key management.

- **AC:** none until scheduled; explicitly out of first release per Phase 0 §15.
- **Trace:** AT-R25 (split), Phase 0 §15. **Deps:** AR-003, AR-081.

**AR-096 · P2 · Design-for-later · Environment promotion gates** _(newly introduced — split from former AR-004)_
Dev/test/production promotion with approval steps.

- **AC:** design review confirms promotion boundary; no first-release implementation.
- **Trace:** AT-R36 (part); Microsoft pipelines; ServiceNow update sets. **Deps:** AR-004.

**AR-097 · P2 · Design-for-later · Configuration export/import portability** _(newly introduced — split from former AR-006)_

- **AC:** design review confirms portable configuration artifact format; no first-release implementation.
- **Trace:** AT-R52 (part); Salesforce metadata; Microsoft solutions. **Deps:** AR-006.

**AR-098 · Future · Advanced agent inventory** _(newly introduced — split from former AR-058)_
Full AI asset inventory with risk and lifecycle tracking.

- **AC:** none until scheduled. **Trace:** AT-R80 (partial). **Deps:** AR-058.

**AR-099 · Future · Tenant-defined custom objects** _(newly introduced — split from former AR-020)_

- **AC:** none until scheduled; Phase 0 §15 excludes a full application builder.
- **Trace:** AT-R53 (partial), AT-R87 (partial); Attio/HubSpot. **Deps:** AR-020.

---

### Domain L — Commercial platform

**AR-089 · Future · Subscription entitlements** — plans never weaken isolation or authorization. Trace: AT-R83. AC: none until scheduled.
**AR-090 · P2 · Design-for-later · Transparent usage metering** — visible, predictable consumption. AC: design review confirms metering boundary. Trace: AT-R49, AT-R50.
**AR-091 · Future · Startup-friendly entry tier** — Trace: HubSpot; Zoho. AC: none until scheduled.
**AR-092 · Future · Self-hosted licensing** — Trace: Phase 0 §12. AC: none until scheduled.
**AR-093 · Future · Bundled capabilities** — no per-feature metering of core features. Trace: Zoho; HubSpot warning. AC: none until scheduled.
**AR-094 · P2 · Design-for-later · Organisation-wide usage reporting** — Trace: AT-R84. AC: design review confirms reporting source. Deps: AR-005.

---

## 4. Non-functional requirements and verification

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

**Unresolved numeric targets:** performance latency, RPO/RTO, concurrency limits, recursion cap, agent token/step budgets. No targets are invented here; each requires an explicit product decision before architecture.

---

## 5. Dependencies (summary)

- Tenancy (AR-001/002) → everything.
- Identity (AR-007/013) → authorization (AR-008–016) → agents (AR-049–056) and workflows (AR-038–045).
- Data model (AR-017–023) → records, pipelines, dashboard, search.
- Trust gateway (AR-050) → all agent capabilities.
- Operation layer (AR-063) → API, UI, workflow tools, future MCP.
- Portability constraints (AR-003/081/082) → deployment decisions later.

---

## 6. Unresolved decisions

1. Database/query technology (no selection).
2. Workflow engine technology (AR-038 semantics decided; implementation not).
3. AI orchestration runtime and model provider (AR-050–056 decided; implementation not).
4. Frontend framework and desktop shell (web-first decided; stack not).
5. Search implementation and freshness SLA.
6. Numeric budgets, limits, recursion cap, latency, RPO/RTO.
7. First-release payment/pricing points.
8. Which self-hosting facets appear post-first-release (full self-hosting excluded by Phase 0 §15).
9. Original AT-R01–AT-R24 source material (unavailable — see traceability matrix).

---

## 7. Research gaps (must remain visible)

No independent studies exist for: database technology, security architecture, tenancy implementation, workflow engine technology, AI runtime, frontend framework, deployment tooling. The seven competitor studies are product/architecture references, **not** technology decisions. The monday.com material is external and unverified. No stack is approved.

---

## 8. Next stage (after approval)

Architecture specification → technology evaluation and ADRs → deployment design → implementation planning. No application code is authorised.
