# ATLAS — Implementation Plan Validation Report

**Version:** 1.2 — dependency independence and governance-numbering correction  
**Date:** 03 Dec 2026  
**Plan validated:** `docs/product/ATLAS_IMPLEMENTATION_PLAN.md` v1.0 after focused remediation  
**Method:** Direct source inspection, repository-state inspection, structural checks and requirement/decision consistency review. This is internal validation, not independent engineering approval.

## 1. Sources inspected

Product authorities:

- `docs/product/ATLAS_PRODUCT_REQUIREMENTS_DOCUMENT.md` v1.1
- `docs/product/ATLAS_APPLICATION_FLOW_SPECIFICATION.md` v1.0
- `docs/product/ATLAS_BRAND_AND_DESIGN_BRIEF.md` v1.0
- `docs/product/PRODUCT_DECISIONS.md`
- `docs/product/REQUIREMENT_TRACEABILITY_MATRIX.md`

Architecture and technology authorities:

- `docs/architecture/ATLAS_ARCHITECTURE_BLUEPRINT.md`
- `docs/architecture/ARCHITECTURE_COMPONENT_CATALOG.md`
- `docs/architecture/DOMAIN_BOUNDARIES.md`
- `docs/architecture/ARCHITECTURE_FLOWS.md`
- `docs/architecture/ARCHITECTURE_TRACEABILITY_MATRIX.md`
- `docs/architecture/ARCHITECTURE_DECISIONS_REGISTER.md`
- `docs/architecture/INITIAL_TECHNOLOGY_STACK.md`
- `docs/architecture/PHASE_3_5_TECHNOLOGY_DECISIONS.md`
- `docs/architecture/IMPLEMENTATION_READINESS_ASSESSMENT.md`
- `docs/architecture/PHASE_3_OPEN_DECISIONS.md`
- Relevant AD dossiers and Phase 3.2/3.3/3.4 validation reports cited by those authorities

All mandatory paths existed. No substitute path was required.

## 2. Repository state and existing assets found

Inspected repository root:

- `docs/` — documentation.
- `validation/` — disposable validation harnesses, scripts and results.
- `ATLAS_Research_Review_Package.docx`
- `ATLAS_Research_Review_Package.pdf`

Findings:

| Item                                  | Result                                                        |
| ------------------------------------- | ------------------------------------------------------------- |
| Application source code               | None found                                                    |
| Frontend or backend scaffold          | None found                                                    |
| Root package manifest                 | None found                                                    |
| Root TypeScript/Vite config           | None found                                                    |
| Application CSS/token files           | None found                                                    |
| Application UI components             | None found                                                    |
| Application test suite                | None found                                                    |
| Application DB schema/migration       | None found                                                    |
| Application infrastructure definition | None found                                                    |
| Git repository                        | No `.git` directory                                           |
| Validation-only package manifests     | Present under `validation/phase3_2` and `validation/phase3_3` |
| Validation-only SQL dump              | `validation/phase3_2/atlasval_dump.sql`                       |
| Validation harness scripts/results    | Present under `validation/phase3_2`, `phase3_3`, `phase3_4`   |

Completed research and validation artifacts remain evidence only and are not production application code.

## 3. Focused remediation applied

| Review correction                                                             | Result |
| ----------------------------------------------------------------------------- | ------ |
| Resolve agent/workflow dependency cycle                                       | PASS   |
| Add D.6 durable approval/execution foundation                                 | PASS   |
| Move agent platform to D.7                                                    | PASS   |
| Move full workflow platform to D.8                                            | PASS   |
| Renumber downstream phases and cross-references                               | PASS   |
| Reduce D.0 to genuine foundation decisions                                    | PASS   |
| Narrow §J blocking scopes                                                     | PASS   |
| Move mandatory security controls into dependent implementation gates          | PASS   |
| Distinguish AFS journey IDs from implementation phase IDs                     | PASS   |
| Correct all vertical-slice journey/screen references                          | PASS   |
| Make D.7 and D.8 independent consumers of D.6                                 | PASS   |
| Remove D.7 as a prerequisite for D.8                                          | PASS   |
| Present roadmap discipline as programme-wide governance, not a delivery phase | PASS   |

## 4. Revised roadmap

Phases are:

- D.0 Pre-implementation closure
- D.1 Repository and application foundation
- D.2 Identity, organisation and tenant foundation
- D.3 Shared experience foundation
- D.4 Core CRM foundation
- D.5 Activities, tasks and dashboard
- D.6 Durable approval and execution foundation
- D.7 Agent platform
- D.8 Full workflow platform
- D.9 Integration and hardening
- D.10 Release preparation

Programme-wide governance applies to D.0–D.10. It is not a delivery phase and has no prerequisite, objective, deliverable, relative size or exit gate of its own.

The dependency graph is acyclic:

`D.0 → D.1 → D.2; D.1 and D.2 → D.3; D.2 and D.3 → D.4 → D.5; D.2 and D.4 → D.6; then D.6 → D.7 and D.6 → D.8 independently; D.7 and D.8 → D.9 → D.10`

D.6 is the single owner of the shared durable approval/execution-state foundation. D.7 consumes it for governed agent approvals. D.8 consumes it for the full user-facing workflow capability. D.7 and D.8 are independent, may proceed independently or concurrently after D.6 passes its exit gate, and neither is a prerequisite for the other. D.7 does not implement workflow approval primitives, and D.8 does not duplicate them. Any later invocation between the two capabilities is an explicit integration contract, not a phase dependency.

D.6 is explicitly a technical foundation, not a new user-facing workflow capability. D.8 is the actual first-release workflow capability.

## 5. Plan structure completed

All required sections A–N are present. Workstreams and vertical slices were updated for the new dependency order:

| Check                                 | Result                                      |
| ------------------------------------- | ------------------------------------------- |
| Foundation closure phase              | D.0                                         |
| Repository/application foundation     | D.1                                         |
| Identity/org/tenant foundation        | D.2                                         |
| Shared experience foundation          | D.3                                         |
| Core CRM foundation                   | D.4                                         |
| Activities/tasks/dashboard            | D.5                                         |
| Durable approval/execution foundation | D.6                                         |
| Agent platform                        | D.7                                         |
| Full workflow platform                | D.8                                         |
| Integration/hardening                 | D.9                                         |
| Release preparation                   | D.10                                        |
| Programme-wide governance             | Applies to D.0–D.10; not a delivery phase   |
| Actionable workstreams                | 18, including the D.6 foundation workstream |
| Vertical delivery slices              | 12                                          |

## 6. Corrected vertical-slice references

Application Flow Specification journey IDs are written as `AFS-Jx`; implementation phases remain `D.x`. `AFS-J21` is the journey map and is not used as a slice reference.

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

All referenced journey and screen IDs were checked against Application Flow Specification v1.0. No new journey or screen was invented.

## 7. Requirement and NFR traceability

| Check                       | Result                           |
| --------------------------- | -------------------------------- |
| AR identifiers              | 99                               |
| Active AR requirements      | 98                               |
| AR-087                      | Superseded by AR-003; not active |
| Active AR IDs accounted for | 98 of 98                         |
| NFRs                        | 8                                |
| P0                          | 45                               |
| P1                          | 21, not promoted                 |
| P2                          | 20, deferred                     |
| Future                      | 12, deferred                     |
| AT-R01–AT-R24               | Unavailable; not reconstructed   |

Assignment to a phase remains a plan, not a delivery claim.

## 8. Product decision traceability

PD-01 through PD-10 remain preserved.

- PD-09 remains the minimum task/activity behaviour in D.5 without promoting AR-024 or AR-036.
- PD-10 remains the four dashboard areas in D.5 without invented metrics.
- Opportunity remains canonical; Deal is terminology only.
- Phase 3.5 technology decisions remain unchanged: PostgreSQL, pg-boss transport, TypeScript/Express, React/Vite/TypeScript SPA, REST/OpenAPI, OTel and the other approved choices.
- No full self-hosting, desktop client, marketplace, application builder or excluded module was introduced.

## 9. Security-control phase mapping

§H now distinguishes design, implementation, automated verification and operational verification gates. Critical implementation placement:

| Control                                                                       | First implementation gate                          |
| ----------------------------------------------------------------------------- | -------------------------------------------------- |
| Tenant isolation and transaction-local context                                | D.2, before tenant-owned business records          |
| Tenant-scoped FKs/composite uniqueness                                        | D.2, before business schema use                    |
| Non-privileged DB role / no BYPASSRLS                                         | D.2                                                |
| Explicit deny / trust gateway                                                 | D.2, before business, agent or workflow actions    |
| Append-only audit                                                             | D.2, before auditable mutations                    |
| Permission revalidation at execution                                          | D.2 for requests; D.6 for durable/async operations |
| Agent tool authorization and scoped identities                                | D.7, before consequential agent actions            |
| Exact-operation approval fingerprints, tokens, expiry, replay and idempotency | D.6, once                                          |
| Outbox/inbox and safe resume                                                  | D.6; workflow delivery handling in D.8             |
| External-effect reconciliation                                                | Before live side effects in D.7/D.8                |
| Restart recovery and DLQ/replay                                               | D.6/D.8, verified in D.9                           |
| Production PgBouncer configuration verification                               | D.9/D.10 release gate                              |
| Backup/restore evidence                                                       | D.9/D.10                                           |
| Secret handling and provider credentials                                      | D.1/D.7, verified D.9                              |
| Audit/telemetry separation                                                    | D.2                                                |

D.9 verifies controls already delivered; it is not the first implementation point.

## 10. Open decisions and blocking scope

§J now blocks only dependent scope:

- D.0 closes repository/package policy, approved stack confirmation, standards, minimum scaffold dependency policy and CI/quality conventions.
- Frontend support libraries are selected in the frontend workstream before use.
- Backend supporting packages are selected in the backend workstream before use.
- Migration runner is required before the first application schema migration only.
- Concrete OIDC provider blocks identity integration only.
- AI provider selection blocks live adapter/live acceptance only; mock provider testing is permitted.
- AD-15 values block only features/acceptance requiring them.
- PgBouncer production configuration blocks production deployment only.
- External reconciliation constraints block live external side effects only.
- Coverage percentage blocks final NFR-01 sign-off only.
- Backup retention/RPO/RTO block production acceptance only.
- Search freshness remains deferred beyond first release.

No unresolved decision is presented as selected.

## 11. Unresolved conflicts and missing source material

1. Original Phase 0 file remains absent; §§14–15 are reproduced in product sources.
2. AT-R01–AT-R24 wording remains unavailable.
3. AR-035, AR-036, AR-086, AR-091 and AR-095–AR-099 remain source-incomplete.
4. AD register still labels AD-14 partially open; PD-10 resolves first-release metrics under the plan’s conflict rules.
5. Concrete providers, AD-15 numeric values, deployment tooling and telemetry backend remain open by authority.

No conflict required modification of a prior authority.

## 12. Documentation-only confirmation

| Check                                        | Result                                 |
| -------------------------------------------- | -------------------------------------- |
| PRD v1.1 modified                            | No                                     |
| Application Flow Specification v1.0 modified | No                                     |
| Brand & Design Brief v1.0 modified           | No                                     |
| PRODUCT_DECISIONS.md modified                | No                                     |
| Architecture documents modified              | No                                     |
| Application code created/modified            | No                                     |
| Scaffold created                             | No                                     |
| Schemas/migrations created                   | No                                     |
| Packages installed/manifests changed         | No                                     |
| CI workflows created                         | No                                     |
| Infrastructure created/changed               | No                                     |
| Provider configuration created               | No                                     |
| Implementation Plan updated                  | Yes                                    |
| This validation report updated               | Yes                                    |
| Git commit/push                              | No; repository is not a git repository |

Only the implementation plan and its validation report were updated during this remediation.

## 13. Final validation verdict

**PASS.** The focused remediation resolves the agent/workflow dependency cycle, makes D.7 and D.8 independent consumers of D.6, removes D.7 as a prerequisite for D.8, presents roadmap discipline as programme-wide governance rather than a delivery phase, narrows global pre-implementation blockers, places mandatory controls in correct implementation gates, corrects Application Flow journey/screen references, and preserves all requirement counts, priorities, capabilities, product decisions and Phase 3.5 technology decisions.

Implementation has not started. Await product-lead review.
