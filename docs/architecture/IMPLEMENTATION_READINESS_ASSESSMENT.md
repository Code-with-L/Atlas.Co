# ATLAS — Implementation Readiness Assessment (Phase 3.5)

**Verdict:** **READY WITH EXPLICIT CONDITIONS.**  
**Not authorised:** implementation, application code, scaffolding, application schema/migration, package installation, infrastructure deployment, Phase 4 start.  
**Method:** direct inspection of the repository documents and raw validation results, not acceptance of earlier reports' self-verdicts alone. This remains internal evidence review, not an independent third-party audit.

## 1. What was checked

Directly inspected: product decisions, Phase 1 requirements, remediation and traceability, Phase 1 readiness report, architecture blueprint Revision 2, architecture decisions register, domain boundaries, component catalog/flows/traceability, AD-09–13 dossiers, Phase 3 technology evaluations, Phase 3.2/3.3/3.4 validation reports and raw results, and the current repository tree. No application source, package manifest, schema or migration exists in the repository.

Identifier check against `PHASE_1_REQUIREMENTS.md`:

| Check                     | Result                                                                         |
| ------------------------- | ------------------------------------------------------------------------------ |
| Active AR identifiers     | **98** — 45 P0, 21 P1, 20 P2, 12 Future                                        |
| Total AR identifiers      | **99** including AR-087 superseded                                             |
| NFRs                      | **8** (NFR-01–08)                                                              |
| AT-R01–AT-R24             | Source wording unavailable; preserved as historical gap                        |
| Original Phase 0 file     | Not in repository; §§14–15 reproduced in product decision/requirements sources |
| P0/P1 acceptance criteria | All active P0/P1 entries have Given/When/Then-style AC in the baseline         |

No missing source was reconstructed. The historical gaps remain explicit.

## 2. Foundation readiness

| Foundation                       | Status                                           | Evidence actually present                                                                                                                   | Gap / condition                                                                          |
| -------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Product requirements and AC      | **READY**                                        | Canonical 98 active ARs, 8 NFRs, 12-capability map, testable AC                                                                             | Dashboard metric values (AR-032) and AD-15 numbers undecided                             |
| Domain boundaries                | **READY**                                        | Blueprint §§3–4 and `DOMAIN_BOUNDARIES.md`: nine modules, one unit, public contracts, no cross-module repositories                          | CI enforcement must be built in Phase 4 planning                                         |
| Business entity ownership        | **READY with confirmation**                      | Data Foundation owns mechanisms; CRM/Work own business truth; Opportunity canonical; Deal commercial-stage label                            | Naming must be enforced in schema/UI review; no second Deal entity                       |
| Authentication and authorization | **ARCHITECTURE READY; product open**             | External OIDC boundary, ATLAS trust gateway, explicit deny, scoped decisions, execution-time revalidation, opaque denials                   | Concrete IdP product and security/licence/ops review pending                             |
| Tenant isolation                 | **ARCHITECTURE READY; production controls open** | Eight-layer model, tenant-scoped FK/unique constraints, transaction-local context, non-privileged role, RLS as defence-in-depth             | PgBouncer config policy (P3-POOL) open; RLS optional but app-level controls mandatory    |
| API boundaries                   | **READY**                                        | Versioned REST `/v1`, OpenAPI, one operation layer, idempotency keys, documented errors                                                     | Contract/deprecation policy and generated client tooling to be produced in planning      |
| Workflow execution               | **READY**                                        | ATLAS-owned state machine, immutable versions, approvals, idempotency, inbox/outbox, DLQ/replay policy; pg-boss selected; Phase 3.4 T5 pass | Retry/expiry values (AD-15) and worker runbook pending                                   |
| Agent execution and approvals    | **ARCHITECTURE READY; provider open**            | Agent registry, identities, tools, gateway, deterministic-first orchestration, approval fingerprint, untrusted-input controls, traces       | Concrete model provider deferred; AD-26 verification and budgets required                |
| Audit and observability          | **READY in design; implementation plan open**    | Append-only audit separate from OTel telemetry, correlation IDs, tenant-tagged logs                                                         | Retention and exporter/backend decisions open                                            |
| Deployment roles                 | **READY**                                        | One versioned artefact, application role + worker role; SaaS first, future customer-controlled adapter                                      | No production topology or HA target selected                                             |
| Database migration strategy      | **APPROVED APPROACH; product open**              | SQL-first, versioned, checksummed, forward-only; pg-boss schema separately owned; rollback/upgrade rules in Phase 3.5 docs                  | Runner product/licence/security review; no migration code exists                         |
| Testing strategy                 | **PARTIAL**                                      | AR-080 six test categories, NFR-01 CI report, Phase 3 validation harnesses as evidence examples                                             | Implementation test plan, CI design, environment strategy and coverage threshold missing |
| Security validation              | **PARTIAL**                                      | Threat boundaries, RLS/FK/pooler tests in Phase 3.2/3.3; adversarial AC in AR-001/002/008/009/050/056                                       | No implemented application; no formal threat model, pentest or security test suite yet   |
| Backup and recovery              | **PARTIAL**                                      | Phase 3.2 `pg_dump`/`pg_restore` preserved 501 records/two tenants; AR-076 restore integrity AC                                             | No RPO/RTO, backup schedule, retention, production restore programme                     |
| Frontend architecture            | **READY**                                        | React/Vite/TypeScript, design tokens, typed API client, URL routing, server/client state patterns, layered tests                            | Support-library products open; no scaffold exists                                        |
| Responsive application behaviour | **SPECIFIED**                                    | AR-037 requires 1440px/390px checks; NFR-08 token snapshots                                                                                 | Tests must be implemented; no UI exists                                                  |

## 3. Deal / Opportunity verification

**Confirmed:** Opportunity is the canonical typed first-release entity; "Deal" is commercial-stage terminology used in pipeline UI/reporting, not a separate first-release entity. This was checked against Phase 0 §14(6), `PHASE_3_TECHNOLOGY_EVALUATION.md` §4, blueprint §0/§5 and the Phase 3.5 instruction. P3-16 is closed. No two-entity design may be introduced.

## 4. Technology closure status

Formally selected/approved in Phase 3.5:

1. PostgreSQL family.
2. pg-boss 12.40.0 initial workflow transport.
3. ATLAS-owned durable workflow semantics.
4. TypeScript backend, Express HTTP, REST/OpenAPI.
5. React + Vite + TypeScript SPA with shared design system.
6. OpenTelemetry direction and structured logging.
7. External OIDC boundary with ATLAS-owned authorization.
8. ATLAS-owned agent runtime and provider adapters.
9. SQL-first versioned migration approach and separate pg-boss schema ownership.
10. PostgreSQL indexed/FTS search approach with no dedicated search service; no dedicated cache.
11. Secure replay defaults.
12. Opportunity canonical / Deal as stage label.

Deliberately deferred with acceptance criteria:

- Concrete OIDC product (P3-IDP).
- Concrete AI model provider (P3-AI / AD-26).
- Frontend support library products (P3-FE).
- Application migration runner product (P3-26 product part).
- Express supporting package versions and telemetry backend (P3-BE).
- AD-15 numeric values and NFR-01 coverage threshold.
- Search freshness contract until AR-026 P1 implementation.
- Full self-hosting, desktop, MCP/webhooks, advanced search, marketplace, multi-agent and app builder per baseline priorities.

## 5. Requirements and decisions that gate implementation

These are not resolved by this assessment. They must be explicitly handled before implementation of the corresponding subsystem.

| Gate                               | Requirement/subsystem                  | Why it blocks implementation                                                                                                                  | Owner                       |
| ---------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| Dashboard metric definitions       | AR-032, P0 first release               | AC requires live derived values for pipeline, tasks, recent activity, agent/workflow outcomes; exact metrics undecided                        | Product lead                |
| AI provider selection/verification | AR-049–056, P0 functional agent        | Need current pricing/metering, retention/training, residency, tool calling, rate limits, availability and contract terms before provider lock | Product lead / architecture |
| IdP product selection              | AR-007/013, P0 authentication          | OIDC boundary is approved, but concrete provider affects session/MFA/recovery/ops acceptance                                                  | Product lead / security     |
| AD-15 numeric values               | AR-005/043/046/055/076/077/080, NFR-01 | Retry/expiry/budget/RPO/RTO/coverage values needed before configuration and sign-off                                                          | Product lead                |
| Replay numeric expiry/quota detail | AR-039/044/045/053                     | Secure defaults are fixed; numeric expiry and quota values remain product decisions                                                           | Product lead                |
| Test plan and coverage threshold   | AR-080, NFR-01                         | No implementation test plan or coverage number; cannot define CI release gate                                                                 | Architecture / product lead |
| PgBouncer production policy        | Tenant isolation, AR-002               | Session `SET` and privileged backend are unsafe; production pooler configuration must be specified before pooling deployment                  | Architecture / product lead |
| Migration runner product/licence   | AR-023/085                             | Approach approved; product not chosen; licence/security review required                                                                       | Architecture                |
| Backup/RPO/RTO                     | AR-076                                 | Restore integrity behaviour is defined, but no production objective or schedule                                                               | Product lead                |
| Search freshness                   | AR-026 P1                              | Not first-release blocking; must be decided before P1 search implementation                                                                   | Product lead                |

AR-026 full-text search is P1 and is **not** first-release blocking. It is not casually deferred: the PostgreSQL FTS approach and permission-aware design constraint are recorded; the freshness contract remains explicit.

## 6. Security and operational risks

1. **Application correctness stays in ATLAS:** pg-boss cannot own workflow state, versions, approvals, idempotency, inbox/outbox, cancellation, authorization or external reconciliation.
2. **Tenant isolation:** application scoping is mandatory; RLS is defence-in-depth only. Prohibit runtime superuser/`BYPASSRLS`/table owner; require transaction-local context and tenant-scoped integrity keys.
3. **Pooling:** PgBouncer transaction-local context was safe; session `SET` and forced privileged backend user were unsafe in Phase 3.3. Production config remains open.
4. **Worker lifecycle:** handle pg-boss `error` events, killed connections, graceful shutdown, stale decisions and DLQ/replay; no unhandled process errors.
5. **Replay:** exact fingerprint binding, current authorization, immutable history, UNKNOWN reconciliation and durable audit; no implicit reuse of stale approvals.
6. **External side effects:** no atomic commit with PostgreSQL; stable external keys and reconciliation; human review where provider lacks idempotency.
7. **Provider/IdP volatility:** licensing, residency, retention, pricing and operational burden must be verified before lock; no vendor invented.
8. **Observability:** OTel backend/exporter and log retention undecided; durable audit and telemetry must remain separate.
9. **Backup/recovery:** Phase 3.2 restore test is limited; no production RPO/RTO, schedule or retention.
10. **Historical evidence gaps:** Phase 0 file and AT-R01–24 wording unavailable; external unverified research and the absent independent monday.com study remain non-authoritative.
11. **No implementation evidence yet:** acceptance criteria, diagrams and validation reports do not prove an implemented system passes; implementation test execution remains required.

## 7. Conditions for moving forward

Before any implementation task begins, Phase 4 planning must:

1. Resolve P0-blocking gates in §5 or explicitly record a product-lead decision to proceed with a named gap.
2. Produce a Phase 4 implementation plan with module/workstream sequencing, test plan, environment strategy and CI quality gates; no numeric values invented without product decision.
3. Choose and document concrete support libraries, migration runner, IdP product and telemetry backend through the recorded acceptance criteria.
4. Verify the provider-neutral adapter contract before implementing the functional agent.
5. Define the worker runbook, graceful shutdown, DLQ/replay operations and controlled migration/upgrade procedure.
6. Keep ATLAS ownership boundaries and approved product/architecture decisions intact.

## 8. Exact next recommended phase

**Next phase: Phase 4 preparation — implementation planning only.**

Scope: convert approved decisions into an implementation plan, test strategy, environment/runbook design and a gated decision intake for the §5 items. Do not write application code, scaffold projects, create application schemas/migrations, install application dependencies, provision infrastructure, select a transport other than pg-boss, or start implementation automatically.

## 9. Verdict

**READY WITH EXPLICIT CONDITIONS.** The technology decision set is closed sufficiently to plan implementation. First-release implementation is not fully unblocked until product decisions in §5 are resolved, particularly dashboard metrics, AI provider verification, IdP product and AD-15 numeric values.
