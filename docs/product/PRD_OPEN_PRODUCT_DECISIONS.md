# ATLAS — PRD Open Product Decisions

**Purpose:** Source-backed list of unresolved product and product-adjacent decisions for PRD authoring. No answers are supplied, no providers are selected and no numeric targets are invented.  
**Date:** 02 Dec 2026  
**Status:** Source consolidation only. Await product-lead review.

## Source-reference convention

- `REQ:Lx-Ly` → `docs/product/PHASE_1_REQUIREMENTS.md`
- `PD-xx:Lx-Ly` → `docs/product/PRODUCT_DECISIONS.md`
- `OPEN:Lx` → `docs/architecture/PHASE_3_OPEN_DECISIONS.md` (Revision 5)
- `T3-xx:Lx` / `PHASE_3_5:Lx-Ly` → `docs/architecture/PHASE_3_5_TECHNOLOGY_DECISIONS.md`
- `AD-REG:Lx` → `docs/architecture/ARCHITECTURE_DECISIONS_REGISTER.md`

---

## 1. Dashboard metrics — RESOLVED by PD-10

| Field        | Source-backed statement                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decision     | Exact product-level dashboard metrics for the P0 business dashboard.                                                                                                       |
| Status       | **CLOSED — resolved by PD-10.** No longer an open product decision.                                                                                                        |
| Resolution   | PD-10: open opportunities by pipeline stage; open and overdue task counts; latest chronological activities; recent agent/workflow executions with status.                  |
| Requirement  | Original wording preserved in `REQ:L227-L230` and in the PRD traceability appendix. AR-032 remains P0.                                                                     |
| Capability   | First-release capability 9, Dashboard. `REQ:L28`.                                                                                                                          |
| Shared rules | Live persisted values; organisation/workspace/record-level permissions; no placeholders; accurate empty states; no inaccessible records; no arbitrary performance targets. |
| Still open   | Performance, freshness and latency guarantees remain separate technical decisions; no target is invented here.                                                             |

## 2. AI model provider

| Field                             | Source-backed statement                                                                                                                                                                             |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decision                          | Concrete initial model provider and version.                                                                                                                                                        |
| Status                            | **OPEN — adapter architecture approved; provider deferred.** `OPEN:L20`; `T3-13:L38`; `PHASE_3_5:L179-L188`.                                                                                        |
| Requirements                      | AR-049–AR-056 functional agents, trust gateway, deterministic-first execution, tools, approvals, traces, budgets and untrusted input. `REQ:L318-L356`.                                              |
| Capability                        | First-release capability 10, Functional AI agent. `REQ:L29`.                                                                                                                                        |
| Historical source                 | Phase 1 unresolved decisions list model provider and runtime. `REQ:L583-L591`.                                                                                                                      |
| Required verification before lock | Current pricing and metering; data retention and training terms; data residency; tool-calling capabilities; rate limits; operational availability; contractual implications. `PHASE_3_5:L179-L188`. |
| Historic evidence caution         | Phase 3 recorded OpenAI/Anthropic pricing as unverified and Gemini pricing as volatile; no current verification was performed for PRD preparation. `PHASE_3_TECHNOLOGY_EVALUATION.md:L44-L49`.      |
| Do not infer                      | Do not select OpenAI, Anthropic, Gemini, a self-hosted model or any other provider from popularity or older figures.                                                                                |

## 3. Identity provider product

| Field                 | Source-backed statement                                                                                                                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decision              | Concrete OIDC provider/product and operation model.                                                                                                                                                                                                                                               |
| Status                | **OPEN — OIDC boundary approved; product deferred.** `OPEN:L19`; `T3-12:L37`; `PHASE_3_5:L160-L178`.                                                                                                                                                                                              |
| Requirement           | "SSO, MFA, session policy and per-user API tokens; no credentials in source or config; rotation without redeploy." `REQ:L120-L123`.                                                                                                                                                               |
| Source note           | The AC explicitly says "Provider choice is an unresolved decision." `REQ:L122`.                                                                                                                                                                                                                   |
| Capability            | First-release capability 2, Authentication; foundational identity for capability 4, Teams and permissions. `REQ:L20-L23`.                                                                                                                                                                         |
| Approved boundary     | External OIDC IdP for authentication; ATLAS-owned authorization, explicit deny, tenant-aware mapping, service/agent identities and execution-time revalidation. `PHASE_3_5:L160-L178`.                                                                                                            |
| Alternatives recorded | Keycloak-class self-hostable; managed OIDC. No custom IAM. `IDENTITY_PROVIDER_EVALUATION.md:L9-L27`.                                                                                                                                                                                              |
| Required verification | OIDC/JWKS/issuer/audience validation, PKCE where applicable, MFA, account recovery, organisation membership mapping, service identities, SaaS and future customer-controlled parity, licensing, deployment/operational burden, revocation propagation and security review. `PHASE_3_5:L166-L178`. |
| Do not infer          | Do not select Keycloak, a managed IdP or a custom IAM as a result of this inventory.                                                                                                                                                                                                              |

## 4. AD-15 numeric targets

| Field                         | Source-backed statement                                                                                                                                                                                                                                                                                   |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decision                      | Numeric budgets, timeouts, retry limits, approval expiry, agent budgets, quotas, retention, RPO/RTO, coverage thresholds and related values.                                                                                                                                                              |
| Status                        | **OPEN product decisions.** `OPEN:L12`; `AD-REG:L90-L91`; `T3-20:L45`; `PHASE_3_5:L240-L259`.                                                                                                                                                                                                             |
| Requirements with open values | AR-005 budgets `REQ:L76-L79`; AR-043 failure handling `REQ:L284-L287`; AR-046 recursion cap `REQ:L299-L302`; AR-055 agent budgets/kill switch `REQ:L348-L351`; AR-076 RPO/RTO `REQ:L451-L454`; AR-077 alert threshold `REQ:L456-L459`; NFR-01 coverage `REQ:L557`; general unresolved targets `REQ:L566`. |
| Replay-specific numeric gap   | Secure replay defaults are approved, but numeric approval expiry and quotas remain AD-15. `OPEN:L13`; `PHASE_3_5:L221-L239`.                                                                                                                                                                              |
| Decision register             | Metric, why it matters, affected requirement/subsystem, deadline and consequence are recorded in `PHASE_3_5_TECHNOLOGY_DECISIONS.md:L242-L259`.                                                                                                                                                           |
| Do not invent                 | No RPO/RTO, latency, throughput, retry count, approval expiry, agent budget, usage quota, retention period or coverage threshold is supplied here.                                                                                                                                                        |

## 5. Search freshness

| Field             | Source-backed statement                                                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decision          | Documented freshness contract for permission-aware structured and full-text search.                                                                                              |
| Status            | **Freshness OPEN; search implementation approach selected for P1.** `OPEN:L18`; `T3-16:L41`.                                                                                     |
| Requirement       | "Permission-aware structured and full-text search with a documented freshness contract." `REQ:L189-L192`.                                                                        |
| Source note       | The AC explicitly says "Freshness SLA is an unresolved decision." `REQ:L191`.                                                                                                    |
| Priority          | P1 Near-term; not first release. `REQ:L189`.                                                                                                                                     |
| Approved approach | PostgreSQL indexed lookup for first-release filtering and PostgreSQL full-text/trigram indexing for AR-026; no dedicated search infrastructure initially. `PHASE_3_5:L189-L219`. |
| Do not infer      | Do not invent seconds/minutes, synchronous vs asynchronous indexing guarantees or a dedicated search product.                                                                    |

## 6. Post-first-release self-hosting scope

| Field                  | Source-backed statement                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Decision               | Which customer-controlled/self-hosting facets are delivered after first release.                                               |
| Status                 | **Future scope; full enterprise self-hosting excluded from first release.** `PD-05:L30-L33`; `REQ:L12-L14`; `REQ:L518-L521`.   |
| Approved direction     | Both managed SaaS and customer-controlled/self-hosted deployment are strategic directions on one shared core. `PD-04:L25-L28`. |
| First-release boundary | Full enterprise self-hosting is excluded; operational self-hosting is AR-095 Future. `PD-05:L30-L33`; `REQ:L518-L521`.         |
| Historical source      | Phase 1 unresolved decisions list "which self-hosting facets appear post-first-release". `REQ:L590`.                           |
| Do not infer           | Do not turn design-for-later constraints AR-003/081/082/083/084/096/097 into first-release deliverables.                       |

## 7. Other open items recorded in the active register

These are not all product-direction decisions; they are included because they affect PRD assumptions or implementation readiness.

| ID / source            | Open item                                    | Status / consequence                                                                                                              |
| ---------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `OPEN:L11` / P3-POOL   | PgBouncer configuration policy               | Production pooling policy required; transaction-local context safe, session `SET` unsafe, forced privileged backend bypasses RLS. |
| `OPEN:L14` / P3-EXT    | External-side-effect exactly-once guarantees | Open limitation; stable keys and reconciliation required; no atomic guarantee claimed.                                            |
| `OPEN:L17` / P3-26     | Application migration runner product         | SQL-first approach approved; runner product/licence/security review open.                                                         |
| `OPEN:L21` / P3-FE     | Frontend support-library products            | Patterns approved; router/server-cache/validation/form/testing products open.                                                     |
| `OPEN:L22` / P3-BE     | Express version and supporting packages      | Express selected; package details open.                                                                                           |
| `OPEN:L23` / P3-TEST   | Detailed test plan and NFR-01 threshold      | AR-080 categories defined; CI test design and coverage threshold open.                                                            |
| `OPEN:L24` / P3-BACKUP | RPO/RTO and retention                        | Restore integrity behaviour defined; no numeric objectives.                                                                       |

## 7A. Resolved after source consolidation

- **PD-09 — Minimum activities and tasks:** resolved the first-release minimum for capability 8 without promoting AR-024, AR-036 or other P1 requirements. See `PRODUCT_DECISIONS.md` PD-09 and PRD §E.8/L.10.
- **PD-10 — First-release dashboard metrics:** resolved the product-level metrics for AR-032 without inventing performance, freshness or latency guarantees. See `PRODUCT_DECISIONS.md` PD-10 and PRD §E.9/L.11.

These decisions are closed and must not be treated as open in future planning.

## 8. Source gaps not converted into decisions

- Original Phase 0 file is not present in the repository; §§14–15 were supplied in conversation and reproduced in `PRODUCT_DECISIONS.md:L6` and `REQ:L6`.
- AT-R01–AT-R24 original wording is unavailable; see `REQUIREMENT_TRACEABILITY_MATRIX.md:L18-L47`.
- AR-035, AR-036, AR-086 and AR-091 have no standalone original requirement statement in the Phase 1 source; AR-095–AR-099 include provenance notes rather than substantive statements. See `PRD_SOURCE_INVENTORY.md` entries.

No gap has been filled by assumption.
