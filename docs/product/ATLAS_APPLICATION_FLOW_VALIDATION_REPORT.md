# ATLAS — Application Flow Specification Validation Report

**Date:** 02 Dec 2026  
**Specification validated:** `docs/product/ATLAS_APPLICATION_FLOW_SPECIFICATION.md` v1.0  
**Authority:** `docs/product/ATLAS_PRODUCT_REQUIREMENTS_DOCUMENT.md` v1.1 and `docs/product/PRODUCT_DECISIONS.md` PD-01–PD-10.  
**Method:** Direct source inspection, structural checks against the required A–L sections, journey/screen/diagram counts and targeted consistency checks. This is internal validation, not an independent third-party audit.

## 1. Files inspected

Mandatory sources inspected:

- `docs/product/ATLAS_PRODUCT_REQUIREMENTS_DOCUMENT.md`
- `docs/product/PRODUCT_DECISIONS.md`
- `docs/product/REQUIREMENT_TRACEABILITY_MATRIX.md`
- `docs/architecture/ATLAS_ARCHITECTURE_BLUEPRINT.md`
- `docs/architecture/DOMAIN_BOUNDARIES.md`
- `docs/architecture/ARCHITECTURE_FLOWS.md`
- `docs/architecture/ARCHITECTURE_TRACEABILITY_MATRIX.md`
- `docs/architecture/INITIAL_TECHNOLOGY_STACK.md`
- `docs/architecture/IMPLEMENTATION_READINESS_ASSESSMENT.md`

All listed paths existed. No substitute path was required.

## 2. Specification sections completed

All required sections A–L are present:

| Section | Purpose                                 | Status   |
| ------- | --------------------------------------- | -------- |
| A       | Document control and authority          | Complete |
| B       | Application structure and navigation    | Complete |
| C       | Actors and access                       | Complete |
| D       | End-to-end user journeys                | Complete |
| E       | Screen and state inventory              | Complete |
| F       | State and transition specifications     | Complete |
| G       | Agent interaction and approval flows    | Complete |
| H       | Workflow interaction and recovery flows | Complete |
| I       | Dashboard data and navigation flows     | Complete |
| J       | Cross-cutting interaction behaviour     | Complete |
| K       | Traceability                            | Complete |
| L       | Open questions and exclusions           | Complete |

## 3. Journeys and screens covered

### Journeys

21 numbered journeys are specified in §D, exceeding the required minimum of 20:

1. First visit and organisation registration.
2. Authentication, sign-in, sign-out and session expiry.
3. Initial workspace access and workspace switching.
4. Team membership and permissions.
5. Creating, viewing, editing and managing customer/company records.
6. Lead creation and progression into opportunities.
7. Opportunity management and pipeline-stage progression.
8. Creating, assigning, editing and completing tasks.
9. Recording notes, calls, meetings and logged email interactions.
10. Viewing chronological activity history.
11. Dashboard loading, metrics, empty states and navigation.
12. Starting an agent interaction and reviewing execution.
13. Agent tool execution requiring no approval.
14. Agent actions requiring approval.
15. Approval, rejection, expiry, replay prevention and material operation changes.
16. Basic workflow creation/configuration.
17. Workflow execution, failure, retry and completion.
18. Audit-history inspection.
19. Permission denial and access to unavailable resources.
20. Organisation/workspace context changes during an active session.
21. Journey map.

Each required journey states entry conditions, actor, steps, decisions, resulting state, permissions and failure paths.

### Screens

23 first-release screens/views are inventoried in §E:

S-01 Sign-in entry, S-02 Organisation registration, S-03 Workspace context selector, S-04 Organisation people and access, S-05 Dashboard, S-06 Customer/company list, S-07 Customer/company detail, S-08 Lead list/detail, S-09 Opportunity list/detail, S-10 Pipeline view, S-11 Tasks list, S-12 Task detail, S-13 Activity context/timeline, S-14 Agent list/catalogue, S-15 Agent detail/run initiation, S-16 Approval review, S-17 Agent execution detail, S-18 Workflow definition/list, S-19 Workflow execution detail, S-20 Audit history, S-21 Access denied/not found, S-22 Account controls, S-23 Organisation/access contextual view.

Each screen specifies purpose, entry points, actor, required context, data, primary/secondary actions, permissions, navigation destinations and loading/empty/validation/error/success behaviour.

## 4. Diagrams created

Nine Mermaid diagrams were created:

1. Application navigation map (§B.6).
2. Organisation registration and onboarding journey (§D.1).
3. Core CRM and opportunity journey (§D.7).
4. Task/activity journey (§D.10).
5. Overall journey map (§D.21).
6. State diagram (§F.12).
7. Agent execution and approval sequence (§G.11).
8. Workflow execution and recovery sequence (§H.8).
9. Dashboard data/navigation flow (§I.5).

All required minimum diagrams are present. Written descriptions remain authoritative; diagrams do not replace permissions, failure paths or state transitions.

## 5. Requirement and product-decision traceability

| Check                           | Result                                   | Status |
| ------------------------------- | ---------------------------------------- | ------ |
| AR identifiers                  | 99                                       | PASS   |
| Active AR requirements          | 98                                       | PASS   |
| AR-087                          | Superseded by AR-003; not active         | PASS   |
| NFRs                            | 8                                        | PASS   |
| P0                              | 45                                       | PASS   |
| P1                              | 21                                       | PASS   |
| P2                              | 20                                       | PASS   |
| Future                          | 12                                       | PASS   |
| AT-R01–AT-R24                   | Unavailable; not reconstructed           | PASS   |
| 12 capabilities retained        | All present in §A.4 and §K.2             | PASS   |
| P1/P2/Future promotion          | None promoted                            | PASS   |
| PD-09 reflected                 | §D.8–D.10, §F.6–F.7, §I.2–I.3, S-11–S-13 | PASS   |
| PD-10 reflected                 | §D.11, §I, S-05, §K.2/K.4                | PASS   |
| Opportunity canonical           | §D.6/D.7, S-08/S-09, §K.2                | PASS   |
| Deal not a separate entity      | Explicit exclusions and flow rules       | PASS   |
| pg-boss transport only          | §F.1, §H, S-19                           | PASS   |
| ATLAS-owned agent orchestration | §C, §D.12–D.15, §G                       | PASS   |
| Trust gateway / explicit deny   | §C.2, §D.19, §J.5                        | PASS   |

No flow claims to satisfy a requirement without source support.

## 6. Numeric and unsupported-claim checks

- No concrete AI provider selected.
- No concrete OIDC product selected.
- No migration runner, frontend support library or infrastructure product selected.
- No retry count, expiry value, freshness interval, latency target, quota, retention target or RPO/RTO invented.
- The only numeric viewport values used are 1440px and 390px from AR-037.
- PD-10 metrics are product definitions, not performance/freshness guarantees.
- No customer quotations, market size, competitor benchmarking or marketing claims added.
- No application screens beyond the approved capabilities were added.

Result: **PASS**.

## 7. Unresolved conflicts, gaps and unsupported details

1. **Original Phase 0 file:** absent; §§14–15 reproduced in product sources.
2. **AT-R01–AT-R24:** original wording unavailable; not reconstructed.
3. **Source-incomplete ARs:** AR-035, AR-036, AR-086, AR-091 and AR-095–AR-099 remain source-incomplete; no wording invented.
4. **Exact administrator catalogue:** PRD leaves it unspecified; the specification uses only source-supported access operations and does not invent a role matrix.
5. **Concrete IdP/AI provider:** deliberately open; no selection made.
6. **AD-15 numeric values:** deliberately open; no values added.
7. **Search freshness:** P1 and open; first release uses indexed lookup only.
8. **Brand-level detail:** layout, visual tokens application, icons, component styling and final copy are deferred to the Brand & Design Brief.
9. **Implementation detail:** routes, API contracts, schemas, migrations, packages, tests and runbooks are deferred to the Implementation Plan.

No source conflict required modification of the PRD or product decision record.

## 8. Scope integrity

Checked that the first release excludes:

- Full enterprise self-hosting.
- Desktop and any second client.
- Marketplace and application builder.
- Dedicated search and Redis/cache infrastructure.
- A separate Deal entity.
- Integrated email sending/synchronization, calendar-provider integrations, reminders, recurring tasks and advanced task automation.
- Unrestricted autonomous agents.

Result: **PASS**. No excluded capability was introduced through an example, journey, screen or diagram.

## 9. Documentation-only confirmation

| Check                                   | Result |
| --------------------------------------- | ------ |
| Application code created/modified       | No     |
| Schemas or migrations created/modified  | No     |
| Packages installed or manifests changed | No     |
| Infrastructure created or changed       | No     |
| PRD modified                            | No     |
| Permanent product decisions modified    | No     |
| Brand & Design Brief created/modified   | No     |
| Implementation Plan created/modified    | No     |
| Application Flow Specification created  | Yes    |
| This validation report created          | Yes    |

No git commit or push was performed.

## 10. Final validation verdict

**PASS.** `ATLAS_APPLICATION_FLOW_SPECIFICATION.md` v1.0 is complete, internally consistent with PRD v1.1 and PD-01–PD-10, traceable to the approved requirements and architecture, and honest about open decisions and source gaps.

Implementation has not started. Await product-lead review.
