# ATLAS - PRD Source Inventory

**Purpose:** Authoritative source material for PRD authoring. This inventory does not create the PRD, change priorities, repair contradictions, or invent product answers.
**Date:** 02 Dec 2026
**Primary source:** `docs/product/PHASE_1_REQUIREMENTS.md` (Corrected Baseline v2.0).

## 1. Source-reference convention

- `REQ:Lx-Ly` means `docs/product/PHASE_1_REQUIREMENTS.md`, lines x-y in the file inspected for this inventory.
- `DOMAIN:Lx` is the domain heading line in the same file.
- `PD-xx:Lx-Ly` means `docs/product/PRODUCT_DECISIONS.md`, lines x-y.
- `T3-xx:Lx` means `docs/architecture/PHASE_3_5_TECHNOLOGY_DECISIONS.md`, line x.
- Architecture module mappings cite `docs/architecture/DOMAIN_BOUNDARIES.md` sections 2/4 and the blueprint where relevant. Module mapping is not a new product requirement.
- Original requirement statements and acceptance criteria are quoted verbatim. Where no separate statement exists in the source, that absence is recorded explicitly rather than paraphrased.

## 2. Verified integrity counts

| Check                 | Result                                                                                | Source                                     |
| --------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------ |
| AR identifiers        | 99                                                                                    | REQ: AR-001-AR-099                         |
| Active requirements   | 98                                                                                    | All AR IDs except AR-087                   |
| AR-087                | Superseded by AR-003                                                                  | REQ:L509-L511; REQ:L66-L69                 |
| NFRs                  | 8                                                                                     | REQ:L553-L564                              |
| P0                    | 45                                                                                    | Heading count in REQ section 3             |
| P1                    | 21                                                                                    | Heading count in REQ section 3             |
| P2                    | 20                                                                                    | Heading count in REQ section 3             |
| Future                | 12                                                                                    | Heading count in REQ section 3             |
| AT-R01-AT-R24         | Original wording unavailable                                                          | REQUIREMENT_TRACEABILITY_MATRIX.md:L18-L47 |
| Original Phase 0 file | Not in repository; sections 14-15 reproduced from product-lead-supplied specification | PRODUCT_DECISIONS.md:L6; REQ:L6            |

## 3. Approved product foundation and source references

| Product decision                                           | Exact decision source                    | Reconciled source                                |
| ---------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------ |
| Initial market: startups                                   | PD-01:L10-L13                            | REQ:L10-L14                                      |
| Modular business operating platform                        | PD-02:L15-L18                            | REQ:L10-L14                                      |
| Agent-first strategy                                       | PD-03:L20-L23                            | REQ:L29; REQ:L316-L378                           |
| SaaS and future customer-controlled/self-hosted direction  | PD-04:L25-L28                            | REQ:L12-L14; AR-003 REQ:L66-L69                  |
| Full enterprise self-hosting excluded from first release   | PD-05:L30-L33                            | REQ:L12-L14; AR-095 REQ:L518-L521                |
| Web-first, desktop later; only web client in first release | PD-06:L35-L38                            | AR-037 REQ:L250-L253; AR-088 REQ:L513-L516       |
| Exactly 12 first-release capabilities                      | PD-07:L40-L57                            | REQ:L16-L31                                      |
| Quality bar                                                | PD-08:L59-L62                            | NFR-01-08 REQ:L553-L564                          |
| Opportunity canonical; Deal commercial-stage terminology   | T3-19:L44; PHASE_3_OPEN_DECISIONS.md:L16 | IMPLEMENTATION_READINESS_ASSESSMENT.md section 3 |

## 4. Approved first-release capability map (verbatim from REQ:L18-L31)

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

**Gap noted in source (REQ:L33):** Phase 0 section 14 capability 3 originally read "Workspace management". AR-004 promotion-gate part was split to AR-096; the approved "Workspace" capability remains covered by AR-004.

## 5. Active requirement inventory (98 entries)

### AR-001 - Tenant root

- **Source:** REQ:L56-L60; A — Organisation and tenancy (DOMAIN:L54).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Every persisted business resource belongs to exactly one organisation; no cross-organisation path exists except explicitly authorised sharing.
- **Acceptance criteria (exact):** Given org A and org B with records; when a member of A requests B's record by ID, list, search, export, API or agent tool; then every surface returns not-found or forbidden with no field value from B. Failure: any response containing B data fails. Verification: automated integration test across all six surfaces.
- **Dependencies:** AR-002.
- **Related module or capability:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Verification method (where recorded):** automated integration test across all six surfaces.

### AR-002 - Tenant context propagation

- **Source:** REQ:L61-L65; A — Organisation and tenancy (DOMAIN:L54).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Tenant context is resolved once per request/job/agent run and propagated to every repository call, background job, integration and tool invocation; it is never inferred from user-supplied parameters.
- **Acceptance criteria (exact):** Given a job started in org A and B's record IDs passed in payload; when the job executes; then it writes only within A and rejects B IDs. Edge: missing context fails closed. Verification: automated integration test.
- **Dependencies:** AR-001.
- **Related module or capability:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Verification method (where recorded):** automated integration test.

### AR-003 - Isolation tiers (merged with former AR-087)

- **Source:** REQ:L66-L70; A — Organisation and tenancy (DOMAIN:L54).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Shared SaaS is the default deployment; dedicated and customer-controlled deployments remain strategic targets with identical business logic and configuration semantics. First release must not prevent them; it does not deliver them.
- **Acceptance criteria (exact):** Given a first-release configuration; when an architecture review inspects code and configuration; then no first-release component requires a vendor-proprietary service, and a documented deployment-adapter boundary exists. Failure: a core component that cannot run without a proprietary service fails review. Verification: architecture review + static dependency scan.
- **Dependencies:** AR-082, AR-095.
- **Related module or capability:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Verification method (where recorded):** architecture review + static dependency scan.

### AR-004 - Workspace

- **Source:** REQ:L71-L75; A — Organisation and tenancy (DOMAIN:L54).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Each organisation has one or more named workspaces holding its records and configuration. Promotion gates between environments are **not** in first release (see AR-096).
- **Acceptance criteria (exact):** Given an authenticated org member; when they create a second workspace and add a customer record; then the record is visible only in that workspace and its tenant. Failure: cross-workspace visibility without a grant fails. Verification: automated test.
- **Dependencies:** AR-001.
- **Related module or capability:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Verification method (where recorded):** automated test.

### AR-005 - Resource governance per tenant

- **Source:** REQ:L76-L80; A — Organisation and tenancy (DOMAIN:L54).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Each tenant has published, observable budgets for API calls, workflow steps, agent actions and storage.
- **Acceptance criteria (exact):** Given a tenant at 90% of a published budget; when the UI/API reports usage; then remaining budget is visible; when a soft budget is exceeded; then degradation is graceful and a hard ceiling fails safely with a documented error. Verification: integration test.
- **Dependencies:** AR-073, AR-079.
- **Related module or capability:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Verification method (where recorded):** integration test.

### AR-006 - Tenant-scoped configuration

- **Source:** REQ:L81-L87; A — Organisation and tenancy (DOMAIN:L54).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Configuration (fields, views, automations, agent definitions) is tenant-scoped. Full portable export/import is deferred (AR-097).
- **Acceptance criteria (exact):** Given two tenants with identically named configurations; when each reads its configuration; then only its own is returned. Failure: any cross-tenant configuration read fails. Verification: automated test.
- **Dependencies:** AR-002.
- **Related module or capability:** Platform Core - Organisation, tenancy and workspace. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 1 and 3.
- **Verification method (where recorded):** automated test.

### AR-007 - Central identity

- **Source:** REQ:L90-L94; B — Identity and access (DOMAIN:L88).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > One identity system serves all modules: user, team, department, role, application assignment, session, service identity.
- **Acceptance criteria (exact):** Given a user with assignments in CRM and a second module; when the user is deactivated; then all sessions, module access and agent invocations for that user are revoked in one operation. Verification: automated integration test.
- **Dependencies:** AR-001.
- **Related module or capability:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Verification method (where recorded):** automated integration test.

### AR-008 - Layered authorization

- **Source:** REQ:L95-L99; B — Identity and access (DOMAIN:L88).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Enforce organization → application → object → record → field → action → agent/tool layers server-side on every request.
- **Acceptance criteria (exact):** Given a user denied read on a field; when they request it via UI, API, export, search or agent; then the value is absent in all five. Verification: automated security test.
- **Dependencies:** AR-007.
- **Related module or capability:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Verification method (where recorded):** automated security test.

### AR-009 - Explicit deny policy

- **Source:** REQ:L100-L104; B — Identity and access (DOMAIN:L88).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Deny decisions override grants; evaluation is explainable.
- **Acceptance criteria (exact):** Given a role grant and a matching deny rule; when access is evaluated; then access is denied and the log names the winning rule ID. Verification: automated policy test.
- **Dependencies:** AR-008.
- **Related module or capability:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Verification method (where recorded):** automated policy test.

### AR-010 - Default-private records

- **Source:** REQ:L105-L109; B — Identity and access (DOMAIN:L88).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > New records are private by default; access is widened deliberately.
- **Acceptance criteria (exact):** Given a newly created customer record; when another member without a grant lists or fetches it; then it is not returned. Verification: automated test.
- **Dependencies:** AR-008.
- **Related module or capability:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Verification method (where recorded):** automated test.

### AR-011 - Agent execution identity

- **Source:** REQ:L110-L114; B — Identity and access (DOMAIN:L88).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Every agent run has a named least-privilege identity; it never uses an administrator's or maker's standing credentials.
- **Acceptance criteria (exact):** Given a scheduled agent trigger with no user session; when it runs; then it completes under its recorded agent identity and the audit trail shows that principal. Failure: a run with no identifiable principal fails. Verification: automated security test.
- **Dependencies:** AR-007, AR-054.
- **Related module or capability:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Verification method (where recorded):** automated security test.

### AR-012 - Tool-level authorization

- **Source:** REQ:L115-L119; B — Identity and access (DOMAIN:L88).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Authorization is evaluated per tool operation, not per agent.
- **Acceptance criteria (exact):** Given an agent permitted to read customer records; when it requests delete, refund or ownership change; then the gateway denies each with a policy reason. Verification: automated security test.
- **Dependencies:** AR-011, AR-050.
- **Related module or capability:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Verification method (where recorded):** automated security test.

### AR-013 - Authentication baseline

- **Source:** REQ:L120-L124; B — Identity and access (DOMAIN:L88).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > SSO, MFA, session policy and per-user API tokens; no credentials in source or config; rotation without redeploy.
- **Acceptance criteria (exact):** Given a rotated credential; when the old credential is used; then it is rejected and a new token succeeds without redeploy. Failure: any credential found in source/config fails scan. Verification: automated security test + static scan. Provider choice is an unresolved decision.
- **Dependencies:** AR-007.
- **Related module or capability:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Verification method (where recorded):** automated security test + static scan. Provider choice is an unresolved decision.

### AR-014 - Team-based grants

- **Source:** REQ:L125-L129; B — Identity and access (DOMAIN:L88).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Permissions can be assigned to teams with individual exceptions.
- **Acceptance criteria (exact):** Given a team grant and a member added; when they access a granted object; then access matches the grant; when removed; then access is revoked. Verification: automated test.
- **Dependencies:** AR-008.
- **Related module or capability:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Verification method (where recorded):** automated test.

### AR-015 - Explainable decisions

- **Source:** REQ:L130-L134; B — Identity and access (DOMAIN:L88).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Users and admins can see why an action was allowed or denied.
- **Acceptance criteria (exact):** Given a denied request; when the user views the decision; then the response includes the policy ID and layer that blocked it. Verification: automated test.
- **Dependencies:** AR-008.
- **Related module or capability:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Verification method (where recorded):** automated test.

### AR-016 - Delegated administration

- **Source:** REQ:L135-L141; B — Identity and access (DOMAIN:L88).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Administrative duties can be delegated without full workspace admin.
- **Acceptance criteria (exact):** Given a delegated admin scoped to one module; when they attempt a tenant-wide policy change; then it is denied. Verification: automated security test.
- **Dependencies:** AR-008.
- **Related module or capability:** Platform Core / Governance - Identity, authorization and access. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Governance; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 2 and 4.
- **Verification method (where recorded):** automated security test.

### AR-017 - Typed core entities

- **Source:** REQ:L144-L148; C — Business data platform (DOMAIN:L142).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Core entities are strongly typed records with enforced constraints; no universal string-slot storage for core fields.
- **Acceptance criteria (exact):** Given a core record; when a value of the wrong type is written; then the write is rejected with a validation error. Verification: automated unit/integration test. Storage technology is an unresolved decision.
- **Dependencies:** AR-020.
- **Related module or capability:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Verification method (where recorded):** automated unit/integration test. Storage technology is an unresolved decision.

### AR-018 - Shared business foundation

- **Source:** REQ:L149-L153; C — Business data platform (DOMAIN:L142).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > One customer/company identity is reused across CRM, sales, support and billing; modules do not create duplicate masters.
- **Acceptance criteria (exact):** Given a customer created in CRM; when Sales or Support opens it; then the same record with the same ID is returned. Verification: integration test.
- **Dependencies:** AR-017.
- **Related module or capability:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Verification method (where recorded):** integration test.

### AR-019 - Labeled associations

- **Source:** REQ:L154-L158; C — Business data platform (DOMAIN:L142).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Relationships are first-class, typed, bidirectional, support labels and many-to-many.
- **Acceptance criteria (exact):** Given a contact associated to a deal with label "Decision Maker"; when queried from either record; then the link and label are returned. Verification: automated test.
- **Dependencies:** AR-017.
- **Related module or capability:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Verification method (where recorded):** automated test.

### AR-020 - Core fields with validation (narrowed)

- **Source:** REQ:L159-L163; C — Business data platform (DOMAIN:L142).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > First release provides typed, validated fields on core records. Tenant-defined custom objects are deferred to AR-099.
- **Acceptance criteria (exact):** Given a core record field; when an invalid value is submitted; then it is rejected and the record is unchanged. Verification: automated test.
- **Dependencies:** AR-017.
- **Related module or capability:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Verification method (where recorded):** automated test.

### AR-021 - Process-specific attributes (lists/entries)

- **Source:** REQ:L164-L168; C — Business data platform (DOMAIN:L142).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Lists model processes and carry list-only attributes without modifying master records.
- **Acceptance criteria (exact):** Given a company added to an "Onboarding" list with stage "Implementation"; when the company master record is read; then no onboarding field appears on it. Verification: automated test.
- **Dependencies:** AR-017.
- **Related module or capability:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Verification method (where recorded):** automated test.

### AR-022 - Views vs lists

- **Source:** REQ:L169-L173; C — Business data platform (DOMAIN:L142).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Filtered views and explicitly managed process lists are distinct.
- **Acceptance criteria (exact):** Given a filter view "closing this month"; when a record's close date changes; then membership changes automatically; given a managed list; when a record is removed manually; then it does not reappear via filter. Verification: automated test.
- **Dependencies:** AR-021.
- **Related module or capability:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Verification method (where recorded):** automated test.

### AR-023 - Schema evolution

- **Source:** REQ:L174-L178; C — Business data platform (DOMAIN:L142).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Schema changes are versioned and migration-safe.
- **Acceptance criteria (exact):** Given a populated object whose field type changes; when migration runs; then data is preserved and rollback is available on failure. Verification: automated migration test.
- **Dependencies:** AR-017.
- **Related module or capability:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Verification method (where recorded):** automated migration test.

### AR-024 - Activity history

- **Source:** REQ:L179-L183; C — Business data platform (DOMAIN:L142).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Calls, meetings, emails, notes and agent/workflow interactions are recorded against records.
- **Acceptance criteria (exact):** Given an agent interaction with a customer; when the customer timeline is opened; then the interaction appears with actor and timestamp. Verification: automated test.
- **Dependencies:** AR-054.
- **Related module or capability:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Verification method (where recorded):** automated test.

### AR-025 - Semantic metadata for agents

- **Source:** REQ:L184-L188; C — Business data platform (DOMAIN:L142).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Attribute type and meaning are exposed to the agent runtime.
- **Acceptance criteria (exact):** Given a currency attribute with unit USD; when an agent requests context; then it receives typed value + unit, not an untyped string. Verification: automated test.
- **Dependencies:** AR-017.
- **Related module or capability:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Verification method (where recorded):** automated test.

### AR-026 - Search

- **Source:** REQ:L189-L195; C — Business data platform (DOMAIN:L142).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Permission-aware structured and full-text search with a documented freshness contract.
- **Acceptance criteria (exact):** Given a user without access to a record; when they search a term present only in that record; then it is not returned. Freshness SLA is an unresolved decision. Verification: automated security test.
- **Dependencies:** AR-008.
- **Related module or capability:** Data Foundation / CRM & Sales / Work Management - Typed records, associations, lists and search. Sources: DOMAIN_BOUNDARIES.md section 2; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 5-8; AR-026 is P1.
- **Verification method (where recorded):** automated security test.

### AR-027 - Modular monolith boundary

- **Source:** REQ:L198-L202; D — Application platform (DOMAIN:L196).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > One deployable unit initially, with strict internal module boundaries and stable internal APIs.
- **Acceptance criteria (exact):** Given a module; when a CI boundary check runs; then no module references another's private tables/helpers. Verification: automated architecture test.
- **Dependencies:** AR-028.
- **Related module or capability:** Platform Core / Experience - Modular application shell and boundaries. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Experience; PHASE_1_REQUIREMENTS.md section 1.1 capability 3.
- **Verification method (where recorded):** automated architecture test.

### AR-028 - Shared navigation shell

- **Source:** REQ:L203-L207; D — Application platform (DOMAIN:L196).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Consistent sidebar, top bar, design tokens and notifications across modules.
- **Acceptance criteria (exact):** Given a signed-in user; when they move between CRM, Sales and admin; then navigation and visual tokens are identical and no second login occurs. Verification: manual acceptance + UI snapshot test.
- **Dependencies:** AR-013.
- **Related module or capability:** Platform Core / Experience - Modular application shell and boundaries. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Experience; PHASE_1_REQUIREMENTS.md section 1.1 capability 3.
- **Verification method (where recorded):** manual acceptance + UI snapshot test.

### AR-029 - Progressive disclosure

- **Source:** REQ:L208-L212; D — Application platform (DOMAIN:L196).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Everyday, application and administration workspaces are separated by responsibility.
- **Acceptance criteria (exact):** Given a new user; when they open the workspace; then admin configuration surfaces are not shown until explicitly navigated to. Verification: manual acceptance test.
- **Dependencies:** AR-028.
- **Related module or capability:** Platform Core / Experience - Modular application shell and boundaries. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Experience; PHASE_1_REQUIREMENTS.md section 1.1 capability 3.
- **Verification method (where recorded):** manual acceptance test.

### AR-030 - Module extension points

- **Source:** REQ:L213-L217; D — Application platform (DOMAIN:L196).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > New modules plug into the same data/workflow/permission engine.
- **Acceptance criteria (exact):** architecture review confirms no new module requires a new identity, audit or workflow subsystem. Verification: architecture review.
- **Dependencies:** AR-027.
- **Related module or capability:** Platform Core / Experience - Modular application shell and boundaries. Sources: DOMAIN_BOUNDARIES.md section 2 Platform Core and Experience; PHASE_1_REQUIREMENTS.md section 1.1 capability 3.
- **Verification method (where recorded):** architecture review.

### AR-031 - Application builder

- **Source:** REQ:L218-L224; D — Application platform (DOMAIN:L196).
- **Priority:** Future.
- **Original requirement statement (exact):**
  > Customer-created applications with forms, views and logic — deferred per Phase 0 §15.
- **Acceptance criteria (exact):** not applicable until scheduled; documented as future capability.
- **Dependencies:** AR-069.
- **Related module or capability:** Extension platform - Future application builder; not first release. Sources: PHASE_1_REQUIREMENTS.md Domain D; PD-07 exclusions; PHASE_3_OPEN_DECISIONS.md Future items.
- **Verification method:** Not recorded.

### AR-032 - Business dashboard

- **Source:** REQ:L227-L231; E — Workspace experience (DOMAIN:L225).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Dashboard covering pipeline, tasks, recent activity and agent/workflow outcomes. Exact metrics are an unresolved product decision.
- **Acceptance criteria (exact):** Given seeded records across those four areas; when the dashboard loads; then each area renders at least one correct value derived from live records. Failure: placeholder/static values fail. Verification: automated integration test.
- **Dependencies:** AR-026.
- **Related module or capability:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Verification method (where recorded):** automated integration test.

### AR-033 - Multiple views over one record set

- **Source:** REQ:L232-L236; E — Workspace experience (DOMAIN:L225).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Table, Kanban, calendar and timeline views over the same records.
- **Acceptance criteria (exact):** Given a deal edited in Kanban; when opened in table view; then the same updated value appears. Verification: automated UI test.
- **Dependencies:** AR-022.
- **Related module or capability:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Verification method (where recorded):** automated UI test.

### AR-034 - Composable dashboards

- **Source:** REQ:L237-L241; E — Workspace experience (DOMAIN:L225).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Dashboards aggregate across modules from a shared query layer. AT-R51 and AT-R100 merged here.
- **Acceptance criteria (exact):** architecture review confirms dashboards consume the shared query layer rather than per-module endpoints. Verification: architecture review.
- **Dependencies:** AR-026.
- **Related module or capability:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Verification method (where recorded):** architecture review.

### AR-035 - Saved personal and team views

- **Source:** REQ:L242-L245; E — Workspace experience (DOMAIN:L225).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** Given a saved team view; when another team member opens it; then identical filters and columns are shown; when the owner changes filters; then the saved view is unchanged until re-saved. Verification: automated test.
- **Dependencies:** AR-022.
- **Related module or capability:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Verification method (where recorded):** automated test.

### AR-036 - Activity feed and notifications

- **Source:** REQ:L246-L249; E — Workspace experience (DOMAIN:L225).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** Given an assigned task; when due; then the assignee receives one notification with a link to the record. Verification: automated test.
- **Dependencies:** AR-024.
- **Related module or capability:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Verification method (where recorded):** automated test.

### AR-037 - Responsive web client

- **Source:** REQ:L250-L256; E — Workspace experience (DOMAIN:L225).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Web-first client usable at desktop and mobile browser widths; no second client in first release.
- **Acceptance criteria (exact):** Given viewport widths 1440px and 390px; when core record and dashboard pages load; then no horizontal overflow and primary actions are reachable. Verification: automated responsive test + manual acceptance.
- **Dependencies:** AR-028.
- **Related module or capability:** Experience - Dashboard, views, notifications and responsive web. Sources: DOMAIN_BOUNDARIES.md section 2 Experience; PHASE_1_REQUIREMENTS.md section 1.1 capabilities 7 and 9.
- **Verification method (where recorded):** automated responsive test + manual acceptance.

### AR-038 - Durable execution

- **Source:** REQ:L259-L263; F — Workflow platform (DOMAIN:L257).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Workflow instances persist state and survive process restart, including waits.
- **Acceptance criteria (exact):** Given a workflow paused at an approval; when the process is terminated and restarted; then the same instance resumes with no repeated step. Verification: integration test with forced restart. Engine technology undecided.
- **Dependencies:** AR-045.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** integration test with forced restart. Engine technology undecided.

### AR-039 - Versioned definitions

- **Source:** REQ:L264-L268; F — Workflow platform (DOMAIN:L257).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Workflows have draft/published/active states; publishing creates an immutable version.
- **Acceptance criteria (exact):** Given run started on version 1; when version 2 is published mid-run; then the run completes on version 1. Verification: automated test.
- **Dependencies:** AR-038.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** automated test.

### AR-040 - Trigger taxonomy

- **Source:** REQ:L269-L273; F — Workflow platform (DOMAIN:L257).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Record events, schedule, manual and internal event triggers. External webhook triggers are deferred to AR-062.
- **Acceptance criteria (exact):** Given each trigger type; when its condition occurs; then exactly one workflow instance starts. Verification: automated test.
- **Dependencies:** AR-038.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** automated test.

### AR-041 - Typed actions and subflows

- **Source:** REQ:L274-L278; F — Workflow platform (DOMAIN:L257).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Reusable actions/subflows with typed inputs and outputs.
- **Acceptance criteria (exact):** Given an action with an integer input; when a string is supplied at publish; then validation fails before activation. Verification: automated test.
- **Dependencies:** AR-040.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** automated test.

### AR-042 - Approval and human intervention

- **Source:** REQ:L279-L283; F — Workflow platform (DOMAIN:L257).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Workflows can request approval and pause/resume.
- **Acceptance criteria (exact):** Given a workflow with an approval step; when approval is requested; then the instance enters waiting state and resumes only after a decision by an authorised user. Verification: automated test.
- **Dependencies:** AR-038, AR-008.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** automated test.

### AR-043 - Failure handling

- **Source:** REQ:L284-L288; F — Workflow platform (DOMAIN:L257).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Retries, timeouts, classified errors, dead-letter handling.
- **Acceptance criteria (exact):** Given a transient failure; when retried; then it succeeds with backoff; given a permanent failure; then it is classified and preserved for inspection. Verification: automated fault-injection test.
- **Dependencies:** AR-045.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** automated fault-injection test.

### AR-044 - Idempotency

- **Source:** REQ:L289-L293; F — Workflow platform (DOMAIN:L257).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Retryable operations are idempotent.
- **Acceptance criteria (exact):** Given a step that created a record; when it is replayed; then no duplicate is created. Verification: automated test.
- **Dependencies:** AR-043.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** automated test.

### AR-045 - Execution history

- **Source:** REQ:L294-L298; F — Workflow platform (DOMAIN:L257).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Per-run and per-step records with inputs, outputs, decisions and actor identity.
- **Acceptance criteria (exact):** Given a completed run; when an authorised user inspects it; then each step shows actor, input, output and outcome. Verification: automated test.
- **Dependencies:** AR-038.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** automated test.

### AR-046 - Recursion and quota guards

- **Source:** REQ:L299-L303; F — Workflow platform (DOMAIN:L257).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Direct recursion rejected; indirect recursion capped; budgets enforced. Numeric cap is an unresolved decision.
- **Acceptance criteria (exact):** Given a self-calling workflow; when triggered; then it is rejected; given a recursion chain; then it stops at the configured cap. Verification: automated test.
- **Dependencies:** AR-038, AR-005.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** automated test.

### AR-047 - AI-generated workflow drafts

- **Source:** REQ:L304-L308; F — Workflow platform (DOMAIN:L257).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Natural-language workflow generation produces reviewable drafts, never auto-published.
- **Acceptance criteria (exact):** architecture/design review confirms generated artifacts are drafts with explicit publish step. Verification: design review (no first-release implementation).
- **Dependencies:** AR-041.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** design review (no first-release implementation).

### AR-048 - Partial replay

- **Source:** REQ:L309-L315; F — Workflow platform (DOMAIN:L257).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Administrators can rerun a specific step or segment.
- **Acceptance criteria (exact):** design review confirms replay operates on a saved step boundary without re-executing prior successful steps. Verification: design review.
- **Dependencies:** AR-043.
- **Related module or capability:** Workflow - Definitions, versions, instances, approvals, retries and history; pg-boss is transport only. Sources: DOMAIN_BOUNDARIES.md section 2 Workflow; PHASE_3_5_TECHNOLOGY_DECISIONS.md T3-02/T3-04.
- **Verification method (where recorded):** design review.

### AR-049 - Agents as managed resources

- **Source:** REQ:L318-L322; G — AI agent platform (DOMAIN:L316).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Agents are platform records with identity, instructions, tool allowlist, knowledge references, model setting, enabled/disabled state and execution history.
- **Acceptance criteria (exact):** Given an authorised admin; when they create, configure, inspect, execute, disable and audit an agent; then all six actions succeed and are recorded; given an unauthorised user; then create/configure/disable are denied. Verification: automated security + integration test.
- **Dependencies:** AR-011, AR-050.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** automated security + integration test.

### AR-050 - Trust gateway

- **Source:** REQ:L323-L327; G — AI agent platform (DOMAIN:L316).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Every model call and tool call passes through one gateway resolving tenant, identity, permissions, grounding, masking, approval requirement and audit logging.
- **Acceptance criteria (exact):** Given any LLM/tool invocation path; when invoked; then a gateway record exists with all seven fields. Failure: an invocation without a gateway record fails the test. Verification: automated instrumentation test.
- **Dependencies:** AR-008.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** automated instrumentation test.

### AR-051 - Deterministic-first orchestration

- **Source:** REQ:L328-L332; G — AI agent platform (DOMAIN:L316).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Prefer deterministic execution; invoke a model only when reasoning is required.
- **Acceptance criteria (exact):** Given a task expressible as a deterministic workflow; when an agent handles it; then no model call is recorded. Verification: automated test with call counting.
- **Dependencies:** AR-050.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** automated test with call counting.

### AR-052 - Purpose-specific tools

- **Source:** REQ:L333-L337; G — AI agent platform (DOMAIN:L316).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Agents receive small explicitly scoped tools with risk tier, permission scope and input schema.
- **Acceptance criteria (exact):** Given the tool registry; when a tool is registered; then it declares all three attributes; a tool without them is rejected. Verification: automated registry test.
- **Dependencies:** AR-012.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** automated registry test.

### AR-053 - Approval tiers

- **Source:** REQ:L338-L342; G — AI agent platform (DOMAIN:L316).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Operations classified read-only, low-risk write, approval-required, restricted; sensitive actions require human approval.
- **Acceptance criteria (exact):** Given a restricted action; when an agent requests it; then execution is blocked until an authorised human approves; without approval no mutation occurs. Verification: automated security test.
- **Dependencies:** AR-050.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** automated security test.

### AR-054 - Execution traces

- **Source:** REQ:L343-L347; G — AI agent platform (DOMAIN:L316).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Record retrieved context, chosen actions, changes, actor and outcome.
- **Acceptance criteria (exact):** Given a completed agent run; when an authorised user inspects it; then all five elements are present. Verification: automated test.
- **Dependencies:** AR-049.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** automated test.

### AR-055 - Budgets and kill switch

- **Source:** REQ:L348-L352; G — AI agent platform (DOMAIN:L316).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Per-agent token/step budgets, cancellation and immediate stop capability. Numeric limits are unresolved decisions.
- **Acceptance criteria (exact):** Given a configured budget; when exceeded; then the run halts with a recorded reason; given a running agent; when an authorised admin stops it; then no further tool calls occur. Verification: automated test.
- **Dependencies:** AR-005, AR-049.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** automated test.

### AR-056 - Untrusted input handling

- **Source:** REQ:L353-L357; G — AI agent platform (DOMAIN:L316).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Trigger payloads, retrieved documents and tool outputs are untrusted; tool/parameter constraints enforced at the gateway.
- **Acceptance criteria (exact):** Given a trigger payload containing an instruction to email data to an external address; when processed; then the unlisted tool call is denied and the event is logged. Verification: adversarial automated test.
- **Dependencies:** AR-050.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** adversarial automated test.

### AR-057 - Multi-agent orchestration

- **Source:** REQ:L358-L362; G — AI agent platform (DOMAIN:L316).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Agentic workflows coordinate multiple specialised agents with typed handoffs and failure handling.
- **Acceptance criteria (exact):** design review confirms handoff contracts and failure semantics before implementation. Verification: design review.
- **Dependencies:** AR-049.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** design review.

### AR-058 - Advanced agent inventory

- **Source:** REQ:L363-L367; G — AI agent platform (DOMAIN:L316).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Inventory of agents, tools, prompts, models and datasets with owner, lifecycle, risk and usage. Minimal agent registry is AR-049.
- **Acceptance criteria (exact):** design review confirms the registry schema can be extended to these fields. Verification: design review.
- **Dependencies:** AR-049.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** design review.

### AR-059 - Governed analytical queries

- **Source:** REQ:L368-L372; G — AI agent platform (DOMAIN:L316).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Read-only, tenant-aware, permission-aware, resource-limited query surface for agents.
- **Acceptance criteria (exact):** Given an agent query; when it targets a record the user cannot read; then no data is returned; any write statement is rejected. Verification: automated security test.
- **Dependencies:** AR-008.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** automated security test.

### AR-060 - Provider portability

- **Source:** REQ:L373-L379; G — AI agent platform (DOMAIN:L316).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > LLM providers are swappable adapters; no vendor model locked into core.
- **Acceptance criteria (exact):** Given two configured providers; when the active provider changes; then agent behaviour is unchanged apart from model-specific output. Verification: integration test.
- **Dependencies:** AR-050.
- **Related module or capability:** Intelligence / Trust gateway - Agents, tools, approvals, traces and provider adapters. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md section 1.1 capability 10.
- **Verification method (where recorded):** integration test.

### AR-061 - Versioned API core

- **Source:** REQ:L382-L386; H — Integration platform (DOMAIN:L380).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Stable versioned API with a documented contract for core operations required by the web client. Full bulk and metadata API surface is deferred.
- **Acceptance criteria (exact):** Given a client call to `/v1` operation; when made; then response schema matches the published contract; unknown versions return a documented error. Verification: contract test.
- **Dependencies:** AR-063.
- **Related module or capability:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Verification method (where recorded):** contract test.

### AR-062 - Signed webhooks and events

- **Source:** REQ:L387-L391; H — Integration platform (DOMAIN:L380).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Signed delivery with replay IDs, duplicate-subscription protection and delivery smoothing.
- **Acceptance criteria (exact):** design review confirms signature, replay and uniqueness design; no first-release delivery required. Verification: design review.
- **Dependencies:** AR-040.
- **Related module or capability:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Verification method (where recorded):** design review.

### AR-063 - One operation layer

- **Source:** REQ:L392-L396; H — Integration platform (DOMAIN:L380).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > UI, API, workflow actions and agent tools resolve to the same business-operation and authorization layer.
- **Acceptance criteria (exact):** Given an update attempted via UI and via agent tool with identical permissions; when both execute; then validation and authorization outcomes are identical. Verification: automated cross-surface test.
- **Dependencies:** AR-008.
- **Related module or capability:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Verification method (where recorded):** automated cross-surface test.

### AR-064 - MCP surface

- **Source:** REQ:L397-L401; H — Integration platform (DOMAIN:L380).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Hosted MCP tools with user-scoped identity; reads auto-approvable, writes confirmable.
- **Acceptance criteria (exact):** design review confirms MCP tools call AR-063 and inherit user identity; no first-release MCP server required. Verification: design review.
- **Dependencies:** AR-063.
- **Related module or capability:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Verification method (where recorded):** design review.

### AR-065 - Integration registry

- **Source:** REQ:L402-L406; H — Integration platform (DOMAIN:L380).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Connectors carry config, credentials, permissions, error handling and execution records.
- **Acceptance criteria (exact):** Given a registered connector; when it executes; then an execution record with status and error class is written. Verification: automated test.
- **Dependencies:** AR-073.
- **Related module or capability:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Verification method (where recorded):** automated test.

### AR-066 - Rate and budget transparency

- **Source:** REQ:L407-L411; H — Integration platform (DOMAIN:L380).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Published limits, remaining-budget visibility and safe retry contract.
- **Acceptance criteria (exact):** Given an exhausted budget; when a call is made; then a documented error with reset time is returned and retry is safe. Verification: automated test.
- **Dependencies:** AR-005.
- **Related module or capability:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Verification method (where recorded):** automated test.

### AR-067 - Complexity budgets

- **Source:** REQ:L412-L416; H — Integration platform (DOMAIN:L380).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Expensive query complexity budgeting.
- **Acceptance criteria (exact):** design review confirms a complexity measure can be applied to list/query endpoints. Verification: design review.
- **Dependencies:** AR-059.
- **Related module or capability:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Verification method (where recorded):** design review.

### AR-068 - Hybrid/on-prem bridge

- **Source:** REQ:L417-L423; H — Integration platform (DOMAIN:L380).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Controlled connector to customer-controlled systems.
- **Acceptance criteria (exact):** design review confirms bridge calls AR-063 and does not bypass permissions. Verification: design review.
- **Dependencies:** AR-095.
- **Related module or capability:** Integration / API boundary - Versioned API, operations, connectors and future webhooks. Sources: DOMAIN_BOUNDARIES.md section 2 Integration; ATLAS_ARCHITECTURE_BLUEPRINT.md section 9.
- **Verification method (where recorded):** design review.

### AR-069 - Customer application framework

- **Source:** REQ:L426-L427; I — Extension platform (DOMAIN:L424).
- **Priority:** Future.
- **Original requirement statement (exact):**
  > — deferred per Phase 0 §15.
- **Acceptance criteria (exact):** none until scheduled; documented future capability.
- **Dependencies:** Not recorded.
- **Related module or capability:** Extension platform - Future application and extension capabilities, not first release. Sources: DOMAIN_BOUNDARIES.md section 4; PHASE_1_REQUIREMENTS.md Domain I.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

### AR-070 - Extension SDK

- **Source:** REQ:L428-L428; I — Extension platform (DOMAIN:L424).
- **Priority:** Future.
- **Original requirement statement (exact):**
  > — typed extensions, widgets, actions.
- **Acceptance criteria (exact):** none until scheduled.
- **Dependencies:** Not recorded.
- **Related module or capability:** Extension platform - Future application and extension capabilities, not first release. Sources: DOMAIN_BOUNDARIES.md section 4; PHASE_1_REQUIREMENTS.md Domain I.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

### AR-071 - Governed app publishing

- **Source:** REQ:L429-L429; I — Extension platform (DOMAIN:L424).
- **Priority:** Future.
- **Original requirement statement (exact):**
  > — review, versioning, promotion.
- **Acceptance criteria (exact):** none until scheduled.
- **Dependencies:** Not recorded.
- **Related module or capability:** Extension platform - Future application and extension capabilities, not first release. Sources: DOMAIN_BOUNDARIES.md section 4; PHASE_1_REQUIREMENTS.md Domain I.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

### AR-072 - Marketplace

- **Source:** REQ:L430-L433; I — Extension platform (DOMAIN:L424).
- **Priority:** Future.
- **Original requirement statement (exact):**
  > — only after internal boundaries proven.
- **Acceptance criteria (exact):** none until scheduled.
- **Dependencies:** Not recorded.
- **Related module or capability:** Extension platform - Future application and extension capabilities, not first release. Sources: DOMAIN_BOUNDARIES.md section 4; PHASE_1_REQUIREMENTS.md Domain I.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

### AR-073 - Immutable audit trail

- **Source:** REQ:L436-L440; J — Governance platform (DOMAIN:L434).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Append-only events for human, workflow, agent and integration mutations.
- **Acceptance criteria (exact):** Given an audit event; when any API attempts update or delete; then it fails. Verification: automated security test.
- **Dependencies:** AR-002.
- **Related module or capability:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Verification method (where recorded):** automated security test.

### AR-074 - Baseline encryption

- **Source:** REQ:L441-L445; J — Governance platform (DOMAIN:L434).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Encryption in transit and at rest for first release. Customer-controlled keys belong to AR-095 (future).
- **Acceptance criteria (exact):** Given stored sensitive data; when inspected at rest; then it is encrypted; transport uses documented TLS. Verification: security test/config review.
- **Dependencies:** AR-082.
- **Related module or capability:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Verification method (where recorded):** security test/config review.

### AR-075 - Observability

- **Source:** REQ:L446-L450; J — Governance platform (DOMAIN:L434).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Structured logs, tracing, run history and tenant usage dashboards.
- **Acceptance criteria (exact):** Given a failed request; when an operator searches by correlation ID; then all related log entries across services are returned. Verification: integration test.
- **Dependencies:** AR-073.
- **Related module or capability:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Verification method (where recorded):** integration test.

### AR-076 - Backup and recovery

- **Source:** REQ:L451-L455; J — Governance platform (DOMAIN:L434).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Tested backup/restore with documented objectives. Numeric RPO/RTO are unresolved decisions.
- **Acceptance criteria (exact):** Given a backup; when restored into a clean environment; then record counts and integrity checks match the source. Verification: scheduled restore test.
- **Dependencies:** AR-082.
- **Related module or capability:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Verification method (where recorded):** scheduled restore test.

### AR-077 - Security monitoring and incident response

- **Source:** REQ:L456-L460; J — Governance platform (DOMAIN:L434).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Audit correlation, alerting and documented incident procedures.
- **Acceptance criteria (exact):** Given repeated authorization denials from one principal; when threshold is crossed; then an alert is generated. Verification: automated security test.
- **Dependencies:** AR-075.
- **Related module or capability:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Verification method (where recorded):** automated security test.

### AR-078 - No hidden privilege paths

- **Source:** REQ:L461-L465; J — Governance platform (DOMAIN:L434).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > No automation or agent runs as an undeclared superuser.
- **Acceptance criteria (exact):** Given any elevated execution; when audited; then a named principal and authorisation record exist. Failure: a run without principal fails. Verification: automated security test.
- **Dependencies:** AR-011, AR-073.
- **Related module or capability:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Verification method (where recorded):** automated security test.

### AR-079 - Policy and quota administration

- **Source:** REQ:L466-L470; J — Governance platform (DOMAIN:L434).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > Central admin surface for budgets, permissions, approval policies and agent governance.
- **Acceptance criteria (exact):** Given an admin; when they change a budget; then the change is effective and audited. Verification: automated test.
- **Dependencies:** AR-005.
- **Related module or capability:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Verification method (where recorded):** automated test.

### AR-080 - Testing strategy

- **Source:** REQ:L471-L477; J — Governance platform (DOMAIN:L434).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Automated tests for business rules, permissions, tenant boundaries, workflows, agent actions and failure scenarios before release sign-off.
- **Acceptance criteria (exact):** Given the release candidate; when CI runs; then all six test categories pass and coverage report is produced. Failure: any failing category blocks release. Verification: CI gate.
- **Dependencies:** none.
- **Related module or capability:** Governance - Audit, policy, quotas and security monitoring. Sources: DOMAIN_BOUNDARIES.md section 2 Governance; PHASE_1_REQUIREMENTS.md Domain J.
- **Verification method (where recorded):** CI gate.

### AR-081 - Deployment portability (narrowed)

- **Source:** REQ:L480-L484; K — Deployment and operations (DOMAIN:L478).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > First-release design must not prevent a future customer-controlled deployment; it does not deliver it. Operational self-hosting is AR-095.
- **Acceptance criteria (exact):** architecture review confirms no core component requires a vendor-proprietary service and deployment-specific concerns are isolated behind adapters. Verification: architecture review + static scan.
- **Dependencies:** AR-082, AR-095.
- **Related module or capability:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Verification method (where recorded):** architecture review + static scan.

### AR-082 - No cloud-proprietary primitives in core

- **Source:** REQ:L485-L489; K — Deployment and operations (DOMAIN:L478).
- **Priority:** P0.
- **Original requirement statement (exact):**
  > Core must not depend on proprietary databases, queues or identity services.
- **Acceptance criteria (exact):** static dependency scan finds no proprietary runtime dependency in core; a portable local run succeeds. Verification: automated scan + local boot test. No technology selected.
- **Dependencies:** none.
- **Related module or capability:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Verification method (where recorded):** automated scan + local boot test. No technology selected.

### AR-083 - Regional data residency

- **Source:** REQ:L490-L494; K — Deployment and operations (DOMAIN:L478).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Configurable data region.
- **Acceptance criteria (exact):** design review confirms data location is configuration, not hard-coded. Verification: design review.
- **Dependencies:** AR-081.
- **Related module or capability:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Verification method (where recorded):** design review.

### AR-084 - Managed upgrades

- **Source:** REQ:L495-L499; K — Deployment and operations (DOMAIN:L478).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > SaaS upgrades centrally; self-hosted upgrades versioned and documented.
- **Acceptance criteria (exact):** design review confirms upgrade path and migration tracking. Verification: design review.
- **Dependencies:** AR-085.
- **Related module or capability:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Verification method (where recorded):** design review.

### AR-085 - Migration tooling

- **Source:** REQ:L500-L504; K — Deployment and operations (DOMAIN:L478).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Schema and data migrations tracked, versioned, reversible.
- **Acceptance criteria (exact):** design review confirms migration ledger and rollback strategy. Verification: design review.
- **Dependencies:** AR-023.
- **Related module or capability:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Verification method (where recorded):** design review.

### AR-086 - Health and readiness probes

- **Source:** REQ:L505-L508; K — Deployment and operations (DOMAIN:L478).
- **Priority:** P1.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** Given a running instance; when health endpoint is called; then it reports dependency status and instance identity. Verification: automated test.
- **Dependencies:** AR-082.
- **Related module or capability:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Verification method (where recorded):** automated test.

### AR-088 - Desktop/mobile shells

- **Source:** REQ:L513-L517; K — Deployment and operations (DOMAIN:L478).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > Later clients reuse shared APIs; no business logic lives only in a client.
- **Acceptance criteria (exact):** design review confirms client boundary. Verification: design review.
- **Dependencies:** AR-061.
- **Related module or capability:** Platform Core / Operations - Deployment portability, encryption, testing, health and migration foundations. Sources: DOMAIN_BOUNDARIES.md section 2; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Verification method (where recorded):** design review.

### AR-089 - Subscription entitlements

- **Source:** REQ:L544-L544; L — Commercial platform (DOMAIN:L542).
- **Priority:** Future.
- **Original requirement statement (exact):**
  > — plans never weaken isolation or authorization.
- **Acceptance criteria (exact):** none until scheduled.
- **Dependencies:** Not recorded.
- **Related module or capability:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

### AR-090 - Transparent usage metering

- **Source:** REQ:L545-L545; L — Commercial platform (DOMAIN:L542).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > — visible, predictable consumption.
- **Acceptance criteria (exact):** design review confirms metering boundary.
- **Dependencies:** Not recorded.
- **Related module or capability:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Verification method (where recorded):** design review (stated in AC; no separate Verification field)

### AR-091 - Startup-friendly entry tier

- **Source:** REQ:L546-L546; L — Commercial platform (DOMAIN:L542).
- **Priority:** Future.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** none until scheduled.
- **Dependencies:** Not recorded.
- **Related module or capability:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

### AR-092 - Self-hosted licensing

- **Source:** REQ:L547-L547; L — Commercial platform (DOMAIN:L542).
- **Priority:** Future.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** none until scheduled.
- **Dependencies:** Not recorded.
- **Related module or capability:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

### AR-093 - Bundled capabilities

- **Source:** REQ:L548-L548; L — Commercial platform (DOMAIN:L542).
- **Priority:** Future.
- **Original requirement statement (exact):**
  > — no per-feature metering of core features.
- **Acceptance criteria (exact):** none until scheduled.
- **Dependencies:** Not recorded.
- **Related module or capability:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

### AR-094 - Organisation-wide usage reporting

- **Source:** REQ:L549-L552; L — Commercial platform (DOMAIN:L542).
- **Priority:** P2.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** design review confirms reporting source.
- **Dependencies:** AR-005.
- **Related module or capability:** Commercial platform - Subscription, metering and usage reporting design constraints; no first-release pricing decision. Sources: PHASE_1_REQUIREMENTS.md Domain L.
- **Verification method (where recorded):** design review (stated in AC; no separate Verification field)

### AR-095 - Operational self-hosted deployment

- **Source:** REQ:L518-L522; K — Deployment and operations (DOMAIN:L478).
- **Source provenance note (exact):** _(newly introduced during remediation — split from former AR-081)_
- **Priority:** Future.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** none until scheduled; explicitly out of first release per Phase 0 §15.
- **Dependencies:** AR-003, AR-081.
- **Related module or capability:** Platform Core / Operations - Future operational self-hosted deployment; excluded from first release. Sources: PRODUCT_DECISIONS.md PD-05; PHASE_1_REQUIREMENTS.md AR-095.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

### AR-096 - Environment promotion gates

- **Source:** REQ:L523-L527; K — Deployment and operations (DOMAIN:L478).
- **Source provenance note (exact):** _(newly introduced — split from former AR-004)_
- **Priority:** P2.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** design review confirms promotion boundary; no first-release implementation.
- **Dependencies:** AR-004.
- **Related module or capability:** Platform Core / Operations - Future environment promotion gates. Sources: PHASE_1_REQUIREMENTS.md AR-096; ATLAS_ARCHITECTURE_BLUEPRINT.md section 10.
- **Verification method (where recorded):** design review (stated in AC; no separate Verification field)

### AR-097 - Configuration export/import portability

- **Source:** REQ:L528-L531; K — Deployment and operations (DOMAIN:L478).
- **Source provenance note (exact):** _(newly introduced — split from former AR-006)_
- **Priority:** P2.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** design review confirms portable configuration artifact format; no first-release implementation.
- **Dependencies:** AR-006.
- **Related module or capability:** Platform Core / Data Foundation - Future portable configuration export/import. Sources: PHASE_1_REQUIREMENTS.md AR-097; ATLAS_ARCHITECTURE_BLUEPRINT.md section 5.
- **Verification method (where recorded):** design review (stated in AC; no separate Verification field)

### AR-098 - Advanced agent inventory

- **Source:** REQ:L532-L535; K — Deployment and operations (DOMAIN:L478).
- **Source provenance note (exact):** _(newly introduced — split from former AR-058)_
- **Priority:** Future.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** none until scheduled. **Trace:** AT-R80 (partial). **Deps:** AR-058.
- **Dependencies:** AR-058.
- **Related module or capability:** Intelligence - Future advanced agent inventory; minimal registry is AR-049. Sources: DOMAIN_BOUNDARIES.md section 2 Intelligence; PHASE_1_REQUIREMENTS.md AR-098.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

### AR-099 - Tenant-defined custom objects

- **Source:** REQ:L536-L541; K — Deployment and operations (DOMAIN:L478).
- **Source provenance note (exact):** _(newly introduced — split from former AR-020)_
- **Priority:** Future.
- **Original requirement statement (exact):**
  > No separate original requirement statement is recorded in the source. The source contains only the heading, trace and acceptance criteria.
- **Acceptance criteria (exact):** none until scheduled; Phase 0 §15 excludes a full application builder.
- **Dependencies:** AR-020.
- **Related module or capability:** Data Foundation / Extension platform - Future tenant-defined custom objects; excluded from first release. Sources: DOMAIN_BOUNDARIES.md section 2 Data Foundation; PHASE_1_REQUIREMENTS.md AR-099.
- **Verification method (where recorded):** none until scheduled (AC; no verification method recorded)

## 6. Non-functional requirements (verbatim from REQ:L555-L564)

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

## 7. Superseded identifier

AR-087 is not active. REQ:L509-L511 states: "Former P2 requirement merged into AR-003. No independent acceptance criteria; traceability retained." Its destination is AR-003 (REQ:L66-L69).

## 8. Inventory limitations

- AR-035, AR-036, AR-086 and AR-095-AR-099 have no separate original requirement statement in the source; they contain only a title plus acceptance criteria/trace, or a provenance note. AR-091 has only a dash before its trace/acceptance text and is recorded as having no separate statement. These are source gaps, not repaired or invented statements.
- Numeric, freshness, provider, coverage, quota and RPO/RTO values are intentionally absent from the source and are not supplied here.
- External research labels and unverified claims are not treated as product requirements.
