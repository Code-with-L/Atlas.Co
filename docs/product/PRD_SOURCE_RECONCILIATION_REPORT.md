# ATLAS — PRD Source Reconciliation Report

**Purpose:** Reconcile approved requirements, product decisions and architecture sources for PRD authoring. This report does not author the PRD, change priorities, repair contradictions or select open products.  
**Date:** 02 Dec 2026  
**Status:** Source consolidation only. Await product-lead review.

## 1. Files inspected

Authoritative product sources:

- `docs/product/PHASE_1_REQUIREMENTS.md`
- `docs/product/PRODUCT_DECISIONS.md`
- `docs/product/REQUIREMENT_TRACEABILITY_MATRIX.md`
- `docs/product/PHASE_1_READINESS_REPORT.md`
- `docs/product/PHASE_1_REQUIREMENTS_REMEDIATION.md`

Architecture and decision sources:

- `docs/architecture/ATLAS_ARCHITECTURE_BLUEPRINT.md`
- `docs/architecture/DOMAIN_BOUNDARIES.md`
- `docs/architecture/ARCHITECTURE_FLOWS.md`
- `docs/architecture/ARCHITECTURE_TRACEABILITY_MATRIX.md`
- `docs/architecture/ARCHITECTURE_DECISIONS_REGISTER.md`
- `docs/architecture/TECHNOLOGY_DECISION_MATRIX.md`
- `docs/architecture/PHASE_3_5_TECHNOLOGY_DECISIONS.md`
- `docs/architecture/PHASE_3_5_FINAL_REPORT.md`
- `docs/architecture/IMPLEMENTATION_READINESS_ASSESSMENT.md`
- `docs/architecture/INITIAL_TECHNOLOGY_STACK.md`
- `docs/architecture/PHASE_3_OPEN_DECISIONS.md`
- `docs/architecture/README.md`
- `docs/architecture/PHASE_3_TECHNOLOGY_EVALUATION.md`
- `docs/architecture/PHASE_3_RECOMMENDATIONS_AND_OPEN_DECISIONS.md`
- `docs/architecture/PHASE_3_1_EVIDENCE_REMEDIATION_REPORT.md`
- AD-09–AD-13 dossiers under `docs/architecture/decisions/`
- Phase 3.2/3.3/3.3 validation reports under `docs/architecture/validation/`

## 2. Requirement integrity — verified directly

| Check                 | Result                                                                             | Source reference                                              |
| --------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| AR identifiers        | **99**                                                                             | `PHASE_1_REQUIREMENTS.md`, AR-001–AR-099 headings             |
| Active requirements   | **98**                                                                             | All AR IDs except AR-087                                      |
| AR-087                | **Superseded by AR-003**                                                           | `PHASE_1_REQUIREMENTS.md:L509-L511`; destination `L66-L69`    |
| NFRs                  | **8**                                                                              | `PHASE_1_REQUIREMENTS.md:L553-L564`                           |
| P0                    | **45**                                                                             | Heading priority count in `PHASE_1_REQUIREMENTS.md` section 3 |
| P1                    | **21**                                                                             | Same                                                          |
| P2                    | **20**                                                                             | Same                                                          |
| Future                | **12**                                                                             | Same                                                          |
| AT-R01–AT-R24         | **Original wording unavailable**                                                   | `REQUIREMENT_TRACEABILITY_MATRIX.md:L18-L47`                  |
| Original Phase 0 file | **Not in repository; §§14–15 reproduced from product-lead-supplied specification** | `PRODUCT_DECISIONS.md:L6`; `PHASE_1_REQUIREMENTS.md:L6`       |

No missing wording was reconstructed. No priority was changed. The complete exact-text extraction is in `PRD_SOURCE_INVENTORY.md`.

## 3. Approved product foundation

| Foundation               | Source                                                                   | Reconciled statement                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Initial market           | `PRODUCT_DECISIONS.md:L10-L13`                                           | Startups.                                                                                                            |
| Product category         | `PRODUCT_DECISIONS.md:L15-L18`                                           | Modular business operating platform, not a CRM clone.                                                                |
| Strategy                 | `PRODUCT_DECISIONS.md:L20-L23`                                           | Agent-first; managed agents with identities, permissions, tools and execution records.                               |
| Deployment direction     | `PRODUCT_DECISIONS.md:L25-L33`                                           | SaaS and future customer-controlled/self-hosted direction; full enterprise self-hosting excluded from first release. |
| Application strategy     | `PRODUCT_DECISIONS.md:L35-L38`                                           | Web-first; desktop later; only web client in first release.                                                          |
| Quality bar              | `PRODUCT_DECISIONS.md:L59-L62`                                           | Functional, persistent and tested capabilities; no fake functionality, leakage or hidden credentials.                |
| Commercial entity naming | `PHASE_3_5_TECHNOLOGY_DECISIONS.md:L44`; `PHASE_3_OPEN_DECISIONS.md:L16` | Opportunity canonical; Deal is commercial-stage terminology, not a separate first-release entity.                    |

The technology decisions in Phase 3.5 are not product requirements; they constrain how the approved product is built. For example, pg-boss is a transport, not a workflow product or user-facing feature.

## 4. First-release capabilities

These are the **exact 12 capabilities** approved in Phase 0 §14 and reproduced in `PRODUCT_DECISIONS.md:L40-L57` and `PHASE_1_REQUIREMENTS.md:L18-L31`:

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

No additional application or module is added without explicit product-lead approval (`PRODUCT_DECISIONS.md:L57`).

### Architectural capabilities are not user-facing features

The following are architectural foundations, not first-release user-facing capabilities: Platform Core, Data Foundation, trust gateway, central authorization, workflow runtime, provider adapters, observability, audit infrastructure and deployment roles. They are documented in `ATLAS_ARCHITECTURE_BLUEPRINT.md` §§3–4 and `DOMAIN_BOUNDARIES.md` §2. Do not add them to the PRD capability list as separate products.

## 5. Deferred capabilities

Deferred means the canonical requirements assign P1, P2 or Future and the first-release design must not preclude them; it does not mean they are first-release deliverables. Priority definitions are in `PHASE_1_REQUIREMENTS.md:L39-L46`.

### P1 — Near-term (21)

AR-005 Resource governance per tenant; AR-014 Team-based grants; AR-015 Explainable decisions; AR-016 Delegated administration; AR-024 Activity history; AR-025 Semantic metadata for agents; AR-026 Search; AR-029 Progressive disclosure; AR-033 Multiple views over one record set; AR-035 Saved personal and team views; AR-036 Activity feed and notifications; AR-046 Recursion and quota guards; AR-059 Governed analytical queries; AR-060 Provider portability; AR-065 Integration registry; AR-066 Rate and budget transparency; AR-075 Observability; AR-076 Backup and recovery; AR-077 Security monitoring and incident response; AR-079 Policy and quota administration; AR-086 Health and readiness probes.

### P2 — Design-for-later (20)

AR-003 Isolation tiers; AR-030 Module extension points; AR-034 Composable dashboards; AR-047 AI-generated workflow drafts; AR-048 Partial replay; AR-057 Multi-agent orchestration; AR-058 Advanced agent inventory; AR-062 Signed webhooks and events; AR-064 MCP surface; AR-067 Complexity budgets; AR-068 Hybrid/on-prem bridge; AR-081 Deployment portability; AR-083 Regional data residency; AR-084 Managed upgrades; AR-085 Migration tooling; AR-088 Desktop/mobile shells; AR-090 Transparent usage metering; AR-094 Organisation-wide usage reporting; AR-096 Environment promotion gates; AR-097 Configuration export/import portability.

### Future (12)

AR-031 Application builder; AR-069 Customer application framework; AR-070 Extension SDK; AR-071 Governed app publishing; AR-072 Marketplace; AR-089 Subscription entitlements; AR-091 Startup-friendly entry tier; AR-092 Self-hosted licensing; AR-093 Bundled capabilities; AR-095 Operational self-hosted deployment; AR-098 Advanced agent inventory; AR-099 Tenant-defined custom objects.

## 6. Explicit exclusions from the first release

Source: `PHASE_1_REQUIREMENTS.md:L12-L14`, which reproduces Phase 0 §15 exclusions:

> "full enterprise self-hosting, complete marketing automation, advanced service operations, third-party marketplace, full application builder, extensive mobile, advanced predictive analytics, unrestricted autonomous agents."

Additional explicit boundaries:

| Exclusion                                                                                                           | Source                                                                           |
| ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Full enterprise self-hosting is excluded; design direction only                                                     | `PRODUCT_DECISIONS.md:L30-L33`; AR-095 `PHASE_1_REQUIREMENTS.md:L518-L521`       |
| No second client in first release; desktop later                                                                    | `PRODUCT_DECISIONS.md:L35-L38`; AR-088 `PHASE_1_REQUIREMENTS.md:L513-L516`       |
| No additional application/module beyond the 12 capabilities                                                         | `PRODUCT_DECISIONS.md:L40-L57`                                                   |
| No separate Deal entity                                                                                             | `PHASE_3_5_TECHNOLOGY_DECISIONS.md:L44`; `PHASE_3_OPEN_DECISIONS.md:L16`         |
| No Temporal-class engine, Redis/cache service, SSR framework, custom IAM or vendor-specific agent platform selected | `PHASE_3_5_TECHNOLOGY_DECISIONS.md:L26-L45`; `PHASE_3_OPEN_DECISIONS.md:L25-L26` |
| No dedicated search infrastructure in first release                                                                 | `PHASE_3_5_TECHNOLOGY_DECISIONS.md:L41`; AR-026 is P1                            |

## 7. Approved requirement-to-capability mapping

The exact capability map is reproduced in `PRD_SOURCE_INVENTORY.md` §4 from `PHASE_1_REQUIREMENTS.md:L18-L31`. Key reconciliations:

- Organisation registration: AR-001, AR-003, AR-007.
- Authentication: AR-013, AR-007; provider undecided.
- Workspace: AR-004 narrowed, AR-028; promotion gates split to AR-096.
- Teams and permissions: AR-008, AR-010, AR-014, AR-015, AR-016.
- Customer & company records: AR-017, AR-018, AR-019, AR-020 narrowed, AR-026.
- Leads and opportunities: AR-017, AR-018, AR-019.
- Pipelines: AR-021, AR-022, AR-033.
- Activities and tasks: AR-024, AR-017.
- Dashboard: AR-032; metrics undecided.
- Functional AI agent: AR-011, AR-012, AR-049–AR-056; provider undecided.
- Basic workflow: AR-038–AR-045; engine historically undecided, transport now selected as pg-boss.
- Audit history: AR-073, AR-045, AR-054.

## 8. Conflicts and source positions

### 8.1 Historical "no technology selected" vs Phase 3.5 decisions

- **Position A:** Phase 1 and early Phase 3 documents state that no technology is selected and that stack selection awaits product-lead approval (`PHASE_1_REQUIREMENTS.md:L581-L591`; `PHASE_3_TECHNOLOGY_EVALUATION.md:L3-L24`; `PHASE_3_RECOMMENDATIONS_AND_OPEN_DECISIONS.md:L1-L7`).
- **Position B:** Phase 3.5 records product-lead closure: PostgreSQL family approved, pg-boss selected, TypeScript/Express/React/Vite/TypeScript/REST/OpenAPI/OTel closed (`PHASE_3_5_TECHNOLOGY_DECISIONS.md:L22-L45`; `PHASE_3_OPEN_DECISIONS.md:L5-L26`).
- **Reconciliation recorded, not silent:** later product-lead decisions supersede earlier research status. Historical documents remain as evidence and are marked historical/superseded.

### 8.2 "Deal" as entity vs Opportunity canonical

- **Position A:** `PHASE_1_REQUIREMENTS.md:L156` uses "deal" in an AR-019 example; `ATLAS_ARCHITECTURE_BLUEPRINT.md:L23` and `L101` list "deal" among first-release typed entities.
- **Position B:** Phase 3.5 confirms Opportunity canonical and Deal commercial-stage terminology, not a separate entity (`PHASE_3_5_TECHNOLOGY_DECISIONS.md:L44`; `PHASE_3_OPEN_DECISIONS.md:L16`).
- **Reconciliation recorded, not silent:** use the Phase 3.5 confirmation for PRD naming; do not create two entities. UI/reporting terminology must be reviewed for consistency.

### 8.3 AR-005 "90%" example vs open budget numbers

- **Source:** AR-005 AC says "Given a tenant at 90% of a published budget" (`PHASE_1_REQUIREMENTS.md:L78`).
- **Conflict:** AD-15 states numeric budgets remain product decisions and no numeric values are invented (`PHASE_3_OPEN_DECISIONS.md:L12`; `PHASE_3_5_TECHNOLOGY_DECISIONS.md:L242-L259`).
- **Requires product-lead resolution:** clarify whether 90% is illustrative AC phrasing or a normative notification threshold. No number is changed here.

### 8.4 "Engine undecided" notes vs selected pg-boss

- **Position A:** `PHASE_1_REQUIREMENTS.md:L261` says "Engine technology undecided"; capability map line 30 says "engine undecided".
- **Position B:** pg-boss selected in Phase 3.5 as transport, with ATLAS-owned semantics (`PHASE_3_5_TECHNOLOGY_DECISIONS.md:L27-L29`).
- **Reconciliation recorded:** the phrase is historical. Do not treat it as an open product decision; do not treat pg-boss as a workflow engine.

### 8.5 Authentication provider open vs OIDC boundary approved

- **Position A:** `PHASE_1_REQUIREMENTS.md:L122` says provider choice is unresolved.
- **Position B:** Phase 3.5 approves external OIDC boundary and defers the concrete product (`PHASE_3_5_TECHNOLOGY_DECISIONS.md:L37`).
- **Reconciliation recorded:** boundary decided; product still open. No IdP is selected.

## 9. Requirements whose scope or AC are insufficiently clear for a reliable PRD

| Requirement / source                                | Issue                                                             | Required product-lead action                                                    |
| --------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| AR-032 `REQ:L227-L230`                              | Exact dashboard metrics undecided                                 | Define metrics for pipeline, tasks, recent activity and agent/workflow outcomes |
| AR-013 `REQ:L120-L123`                              | Provider choice unresolved; boundary now OIDC but product open    | Select or accept OIDC product acceptance criteria                               |
| AR-026 `REQ:L189-L192`                              | Freshness SLA unresolved; P1 not first release                    | Define freshness contract before P1 implementation                              |
| AR-005 `REQ:L76-L79`                                | "90%" example vs open numeric budgets                             | Clarify whether 90% is normative or illustrative                                |
| AR-046 `REQ:L299-L302`                              | Recursion cap numeric value unresolved                            | Define cap or accept configurable policy with product value                     |
| AR-055 `REQ:L348-L351`                              | Token/step budget numeric values unresolved                       | Define agent budgets and halt thresholds                                        |
| AR-076 `REQ:L451-L454`                              | RPO/RTO unresolved                                                | Define recovery objectives                                                      |
| AR-077 `REQ:L456-L459`                              | Alert threshold unspecified                                       | Define abuse/denial alert threshold                                             |
| AR-066 `REQ:L407-L410`                              | "Reset time" format and numeric limits unspecified                | Define published limit and reset representation                                 |
| AR-035, AR-036, AR-086 `REQ:L242-L249`, `L505-L508` | No separate original requirement statement; only title and AC     | Confirm whether title+AC is sufficient or supply original statement             |
| AR-091, AR-095–AR-099 `REQ:L518-L549`               | No substantive requirement statement; future/provenance text only | Treat as future direction; do not turn into first-release PRD commitments       |

Future requirements with `AC: none until scheduled` are intentionally not implementation-ready: AR-031, AR-069–AR-072, AR-089, AR-091–AR-093, AR-095 and AR-098–AR-099.

## 10. Missing source material

1. **Original Phase 0 specification file** — not in repository; §§14–15 reproduced from product-lead conversation in `PRODUCT_DECISIONS.md` and `PHASE_1_REQUIREMENTS.md`.
2. **AT-R01–AT-R24 original wording** — unavailable; marked "Source unavailable" in `REQUIREMENT_TRACEABILITY_MATRIX.md:L18-L47`.
3. **Independent monday.com study** — absent; existing material is external/unverified and not authority.
4. **Concrete IdP and AI provider evidence** — no selection; verification criteria recorded but not satisfied in repository.
5. **Numeric AD-15 values** — absent by design; no invented thresholds.
6. **Final PRD** — not created; this is source preparation only.

No missing source was fabricated, repaired or inferred.

## 11. Source consolidation verdict

The repository contains a stable, traceable requirements baseline and product-decision record sufficient to prepare a PRD source pack. The product lead must still resolve the open decisions in `PRD_OPEN_PRODUCT_DECISIONS.md` and the ambiguities in §9 before authoring final PRD acceptance criteria. No implementation work is authorised.
