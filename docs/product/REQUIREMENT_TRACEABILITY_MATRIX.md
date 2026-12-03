# ATLAS — Requirement Traceability Matrix (AT-R01 → AT-R100)

**Date:** 01 Dec 2026
**Purpose:** Complete source-to-destination mapping of the preliminary AT-R register to the canonical AR baseline.

## Source labels

| Label                       | Source                                                                                                                            | Availability                                        |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `PL-CGPT-03` … `PL-CGPT-07` | Product-lead-supplied ChatGPT research message, studies 03–07, 01 Dec 2026 (conversation, **not a repository file**)              | Wording available in conversation; transcribed here |
| `RANGE-ONLY`                | Repository references: `docs/research/reconciliation.md` line 49; `docs/research/external/chatgpt-studies-digest.md` lines 20, 80 | Range references only — no individual wording       |
| `P0-SPEC`                   | Product-lead-supplied Phase 0 specification (conversation); §§14–15 reproduced in requirements doc                                | Conversation only — no repository file              |

**Rule:** exactly one disposition per original ID. "Source unavailable" is used where original wording could not be recovered. No wording has been invented.

---

## AT-R01 – AT-R24 — source unavailable

| ID     | Original wording | Disposition        | Destination | Reason                                                                         | Source / location | Unresolved issue                 |
| ------ | ---------------- | ------------------ | ----------- | ------------------------------------------------------------------------------ | ----------------- | -------------------------------- |
| AT-R01 | Unavailable      | Source unavailable | —           | Original study 01–02 register was never supplied; only the range is referenced | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R02 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R03 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R04 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R05 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R06 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R07 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R08 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R09 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R10 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R11 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R12 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R13 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R14 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R15 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R16 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R17 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R18 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R19 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R20 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R21 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R22 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R23 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |
| AT-R24 | Unavailable      | Source unavailable | —           | Same as above                                                                  | RANGE-ONLY        | Cannot verify wording or mapping |

**Note:** the subject matter of studies 01–02 is covered by AR requirements derived from our own verified dossiers (notably AR-001, 002, 006, 008, 010, 013, 017, 018, 023, 026, 050, 061, 073, 074), but this is **not** a claim that those IDs map 1:1 to AT-R01–24.

---

## AT-R25 – AT-R100 — recovered from product-lead-supplied research

| ID      | Original wording (as supplied)                                      | Disposition | Destination AR         | Reason                                                                         | Source     | Unresolved issue                           |
| ------- | ------------------------------------------------------------------- | ----------- | ---------------------- | ------------------------------------------------------------------------------ | ---------- | ------------------------------------------ |
| AT-R25  | Support shared, dedicated and self-hosted deployment models         | Split       | AR-003, AR-095         | Design constraint + future capability separated to protect Phase 0 §15         | PL-CGPT-03 | Self-hosting scope post-release undecided  |
| AT-R26  | Maintain a shared business data foundation                          | Retained    | AR-018                 | Directly carried into first-release data foundation                            | PL-CGPT-03 | —                                          |
| AT-R27  | Support explicit relationships between business entities            | Retained    | AR-019                 | First-release association model                                                | PL-CGPT-03 | —                                          |
| AT-R28  | Provide a durable workflow execution engine                         | Retained    | AR-038                 | First-release foundational behaviour                                           | PL-CGPT-03 | Engine technology undecided                |
| AT-R29  | Support reusable, purpose-specific workflow actions                 | Retained    | AR-041                 | First-release workflow actions                                                 | PL-CGPT-03 | —                                          |
| AT-R30  | Support multi-agent orchestration (High)                            | Retained    | AR-057                 | Deferred from P1 to P2; single functional agent retained in AR-049             | PL-CGPT-03 | Multi-agent timing undecided               |
| AT-R31  | Treat agents as managed and versioned resources                     | Retained    | AR-049                 | First-release functional agent requirement                                     | PL-CGPT-03 | —                                          |
| AT-R32  | Enforce user and agent permissions at tool-execution time           | Retained    | AR-012                 | Foundational tool-level authorization                                          | PL-CGPT-03 | —                                          |
| AT-R33  | Support human approval for sensitive agent actions                  | Retained    | AR-053                 | Foundational approval tiers                                                    | PL-CGPT-03 | Tier definitions undecided                 |
| AT-R34  | Record agent and workflow execution histories                       | Split       | AR-045, AR-054         | Distinct workflow history vs agent trace                                       | PL-CGPT-03 | —                                          |
| AT-R35  | Isolate application modules and control cross-module access         | Retained    | AR-027                 | Modular monolith boundary                                                      | PL-CGPT-03 | —                                          |
| AT-R36  | Support versioned application deployment and release promotion      | Retained    | AR-096                 | Promotion deferred; workflow versioning already in AR-039                      | PL-CGPT-03 | Promotion timing undecided                 |
| AT-R37  | Provide a central integration framework                             | Retained    | AR-065                 | Connector registry                                                             | PL-CGPT-03 | —                                          |
| AT-R38  | Provide AI-specific governance and runtime protections              | Split       | AR-050, AR-056         | Gateway and untrusted-input controls separated                                 | PL-CGPT-03 | —                                          |
| AT-R39  | Provide a unified workspace across business applications            | Retained    | AR-028                 | First-release navigation shell                                                 | PL-CGPT-04 | —                                          |
| AT-R40  | Support a shared CRM and business record foundation                 | Retained    | AR-018                 | Same foundation as AT-R26                                                      | PL-CGPT-04 | —                                          |
| AT-R41  | Maintain activity histories associated with business records        | Retained    | AR-024                 | Activity timeline                                                              | PL-CGPT-04 | —                                          |
| AT-R42  | Provide configurable record layouts and views                       | Retained    | AR-033                 | View model                                                                     | PL-CGPT-04 | —                                          |
| AT-R43  | Support progressive feature discovery and onboarding                | Retained    | AR-029                 | Progressive disclosure                                                         | PL-CGPT-04 | —                                          |
| AT-R44  | Provide a central AI assistant accessible across applications       | Superseded  | AR-049                 | Central assistant UI deferred; agent resource model covers first-release agent | PL-CGPT-04 | Assistant UI timing undecided              |
| AT-R45  | Allow agents to be embedded into business workflows                 | Retained    | AR-063                 | One operation layer enables agent tool use in workflows                        | PL-CGPT-04 | —                                          |
| AT-R46  | Support AI-generated workflow drafts with human review              | Merged      | AR-047                 | Same capability as AT-R57                                                      | PL-CGPT-04 | Deferred to P2                             |
| AT-R47  | Provide developer APIs, webhooks and extension capabilities         | Split       | AR-061, AR-062, AR-070 | API / webhook / extension separated                                            | PL-CGPT-04 | Bulk API surface deferred                  |
| AT-R48  | Support team-based and record-level access policies                 | Retained    | AR-014                 | Team grants                                                                    | PL-CGPT-04 | —                                          |
| AT-R49  | Provide understandable subscription and usage limits                | Retained    | AR-090                 | Usage transparency design constraint                                           | PL-CGPT-04 | Pricing undecided                          |
| AT-R50  | Support transparent AI credit and consumption tracking              | Retained    | AR-090                 | Same metering theme as AT-R49                                                  | PL-CGPT-04 | Credit model undecided                     |
| AT-R51  | Support application-specific dashboards and reporting               | Merged      | AR-034                 | Composable dashboards                                                          | PL-CGPT-04 | Metrics undecided                          |
| AT-R52  | Allow capabilities to grow without requiring a platform migration   | Retained    | AR-023                 | Schema evolution                                                               | PL-CGPT-04 | Config portability in AR-097               |
| AT-R53  | Separate business objects, attributes, records and relationships    | Split       | AR-017, AR-020         | Typed core entities and core fields                                            | PL-CGPT-05 | Custom objects in AR-099                   |
| AT-R54  | Support process-specific attributes without modifying core records  | Retained    | AR-021                 | List/entry attributes                                                          | PL-CGPT-05 | —                                          |
| AT-R55  | Distinguish filtered views from manually managed process lists      | Retained    | AR-022                 | Views vs lists                                                                 | PL-CGPT-05 | —                                          |
| AT-R56  | Support configurable table and Kanban views                         | Retained    | AR-033                 | View presentation                                                              | PL-CGPT-05 | —                                          |
| AT-R57  | Provide AI-assisted workflow construction                           | Merged      | AR-047                 | Same capability as AT-R46                                                      | PL-CGPT-05 | Deferred to P2                             |
| AT-R58  | Maintain draft and published workflow versions                      | Retained    | AR-039                 | Workflow versioning                                                            | PL-CGPT-05 | —                                          |
| AT-R59  | Preserve the workflow version used by in-progress executions        | Retained    | AR-039                 | Same versioning behaviour                                                      | PL-CGPT-05 | —                                          |
| AT-R60  | Provide execution history, retry and recovery capabilities          | Split       | AR-043, AR-045, AR-048 | Failure handling / history / partial replay                                    | PL-CGPT-05 | Partial replay deferred                    |
| AT-R61  | Provide a shared context layer for users and agents                 | Retained    | AR-025                 | Semantic metadata exposure                                                     | PL-CGPT-05 | Full context layer future                  |
| AT-R62  | Support governed analytical queries across business records         | Retained    | AR-059                 | Read-only query surface                                                        | PL-CGPT-05 | —                                          |
| AT-R63  | Support controlled live data access for external tools              | Retained    | AR-064                 | Governed external tool access                                                  | PL-CGPT-05 | MCP deferred to P2                         |
| AT-R64  | Provide structured agent execution identities                       | Retained    | AR-011                 | Agent identity                                                                 | PL-CGPT-05 | —                                          |
| AT-R65  | Provide traceable agent decisions and tool operations               | Retained    | AR-054                 | Agent execution traces                                                         | PL-CGPT-05 | —                                          |
| AT-R66  | Provide a unified API, extension and MCP access strategy            | Retained    | AR-063                 | One operation layer                                                            | PL-CGPT-05 | —                                          |
| AT-R67  | Support reusable application extensions (Future)                    | Retained    | AR-070                 | Future extension SDK                                                           | PL-CGPT-05 | —                                          |
| AT-R68  | Support team-based and additive permission policies                 | Merged      | AR-014                 | Same theme as AT-R48                                                           | PL-CGPT-05 | Additive-only semantics rejected in AR-009 |
| AT-R69  | Support regional deployment and data residency controls             | Retained    | AR-083                 | Design-for-later residency                                                     | PL-CGPT-05 | Regions undecided                          |
| AT-R70  | Provide a central organisation and application administration layer | Retained    | AR-079                 | Admin surface design                                                           | PL-CGPT-06 | —                                          |
| AT-R71  | Support centralised user, team and department management            | Retained    | AR-007                 | Identity system                                                                | PL-CGPT-06 | —                                          |
| AT-R72  | Support application-level user assignments                          | Retained    | AR-007                 | Identity assignments                                                           | PL-CGPT-06 | —                                          |
| AT-R73  | Provide central SSO, MFA and authentication policies                | Retained    | AR-013                 | Auth baseline                                                                  | PL-CGPT-06 | Provider undecided                         |
| AT-R74  | Support delegated administrative responsibilities                   | Retained    | AR-016                 | Delegated admin                                                                | PL-CGPT-06 | —                                          |
| AT-R75  | Provide a customer application development framework (Future)       | Retained    | AR-069                 | Future application builder                                                     | PL-CGPT-06 | —                                          |
| AT-R76  | Support custom application forms, views and business logic (Future) | Merged      | AR-069                 | Subsumed by AR-069                                                             | PL-CGPT-06 | —                                          |
| AT-R77  | Provide reusable cross-application automation                       | Retained    | AR-041                 | Reusable actions                                                               | PL-CGPT-06 | —                                          |
| AT-R78  | Support platform-wide event and integration triggers                | Split       | AR-040, AR-062         | Internal triggers vs external webhooks                                         | PL-CGPT-06 | Webhooks deferred                          |
| AT-R79  | Provide central workflow execution monitoring                       | Retained    | AR-045                 | Execution history                                                              | PL-CGPT-06 | —                                          |
| AT-R80  | Provide reusable prebuilt and customer-created agents               | Retained    | AR-058                 | Advanced agent inventory                                                       | PL-CGPT-06 | Deferred to P2; minimal registry in AR-049 |
| AT-R81  | Support external AI clients through controlled MCP interfaces       | Retained    | AR-064                 | MCP design constraint                                                          | PL-CGPT-06 | Deferred to P2                             |
| AT-R82  | Support multiple regional data deployment options                   | Merged      | AR-083                 | Same as AT-R69                                                                 | PL-CGPT-06 | —                                          |
| AT-R83  | Support configurable subscription and application entitlements      | Retained    | AR-089                 | Future commercial capability                                                   | PL-CGPT-06 | Pricing undecided                          |
| AT-R84  | Provide organisation-wide usage and consumption monitoring          | Retained    | AR-094                 | Usage reporting design                                                         | PL-CGPT-06 | Deferred to P2                             |
| AT-R85  | Configurable workspaces, boards and business views                  | Merged      | AR-021, AR-033         | No separate board module introduced                                            | PL-CGPT-07 | —                                          |
| AT-R86  | Multiple views over the same underlying records                     | Retained    | AR-033                 | View model                                                                     | PL-CGPT-07 | —                                          |
| AT-R87  | Typed, configurable fields and nested work items                    | Retained    | AR-020                 | Core typed fields; custom objects in AR-099                                    | PL-CGPT-07 | —                                          |
| AT-R88  | Cross-board relationships and reusable dashboards                   | Merged      | AR-019, AR-034         | Relationships + dashboards                                                     | PL-CGPT-07 | —                                          |
| AT-R89  | Visual workflow builder with reusable actions                       | Retained    | AR-041                 | Reusable actions; visual builder UI not first release                          | PL-CGPT-07 | Builder UI timing undecided                |
| AT-R90  | Separate automation and agent execution models                      | Retained    | AR-051                 | Deterministic-first orchestration                                              | PL-CGPT-07 | —                                          |
| AT-R91  | Multi-agent workflow execution                                      | Merged      | AR-057                 | Same as AT-R30                                                                 | PL-CGPT-07 | —                                          |
| AT-R92  | Hierarchical account, workspace, record and field permissions       | Retained    | AR-008                 | Layered authorization                                                          | PL-CGPT-07 | —                                          |
| AT-R93  | Explainable permission decisions                                    | Retained    | AR-015                 | Decision explanations                                                          | PL-CGPT-07 | —                                          |
| AT-R94  | Usage-aware API and automation governance                           | Retained    | AR-066                 | Budget transparency                                                            | PL-CGPT-07 | —                                          |
| AT-R95  | Versioned, backward-compatible public APIs                          | Retained    | AR-061                 | API contract                                                                   | PL-CGPT-07 | —                                          |
| AT-R96  | Extensible views, widgets and application components                | Retained    | AR-070                 | Future extension SDK                                                           | PL-CGPT-07 | —                                          |
| AT-R97  | Secure external agent access through governed interfaces            | Retained    | AR-064                 | Governed external agent access                                                 | PL-CGPT-07 | Deferred to P2                             |
| AT-R98  | SSO, MFA, provisioning and enterprise access controls               | Merged      | AR-013                 | Auth baseline                                                                  | PL-CGPT-07 | —                                          |
| AT-R99  | Portable SaaS and self-hosted deployment capabilities               | Merged      | AR-003, AR-095         | Design constraint + future capability                                          | PL-CGPT-07 | —                                          |
| AT-R100 | Configurable dashboards and cross-module reporting                  | Merged      | AR-034                 | Composable dashboards                                                          | PL-CGPT-07 | —                                          |

---

## Coverage verification

- AT-R25–AT-R100: **76 IDs**, all with one disposition (Retained 56, Merged 12, Split 7, Superseded 1).
- AT-R01–AT-R24: **24 IDs**, all "Source unavailable".
- Total: **100 IDs accounted for**.
- Every AR-001–AR-099 has either an AT-R source reference, a Phase 0 source, a research source, or is explicitly labelled "newly introduced during remediation" (AR-095–AR-099).
