# ATLAS Phase 3 — Recommendations and Open Decisions

**Status:** Historical research/recommendation document. Phase 3.5 decision closure supersedes its open status; see `PHASE_3_5_TECHNOLOGY_DECISIONS.md` and `PHASE_3_OPEN_DECISIONS.md` Revision 5.
**Revision 3 (Phase 3.2):** AD-23 executed — PostgreSQL direction supported with mandatory application controls; owner/BYPASSRLS/superuser bypass confirmed; PgBouncer not tested. AD-24 partially executed — both transports passed basic work and application-level idempotency; several failure tests BLOCKED by WSL shutdown; no final transport selection. See `validation/phase3_2/`.
**Phase 3.5 closure:** PostgreSQL family approved; pg-boss 12.40.0 selected; BullMQ PG evaluated alternative; TypeScript/Express, React/Vite/TypeScript, REST/OpenAPI, OTel, external OIDC boundary, ATLAS agent runtime/adapters and SQL-first migration approach closed. Provider products, IdP product, frontend support libraries, migration runner product and AD-15 numbers remain open.

**Revision 2 note (historical, superseded by Phase 3.5):** PostgreSQL family was RECOMMENDED with mandatory application-level isolation. Workflow transport was narrowed to pg-boss and BullMQ PostgreSQL, then selected in Phase 3.5. AD-23/AD-24 test plans were defined and later executed in Phases 3.2–3.4.

## 1. Recommended stack direction (all require product-lead approval)

| Layer         | Direction                                                          | Classification      | Gate                                |
| ------------- | ------------------------------------------------------------------ | ------------------- | ----------------------------------- |
| Database      | PostgreSQL family                                                  | RECOMMENDED         | AD-23 benchmark                     |
| Workflow      | ATLAS state machine + Postgres-compatible transport                | RECOMMENDED         | AD-24 evaluation                    |
| Identity      | External OIDC IdP (Keycloak-class candidate) + ATLAS authorization | RECOMMENDED         | security review, product approval   |
| Frontend      | React-family SPA + Vite-class build                                | RECOMMENDED         | product approval                    |
| AI runtime    | ATLAS thin runtime + provider adapters                             | RECOMMENDED         | challenge + AD-26                   |
| Backend       | TypeScript/Node-class runtime                                      | RECOMMENDED         | portability review                  |
| API           | Versioned REST + OpenAPI                                           | RECOMMENDED         | AD-08 already approved as principle |
| Observability | OpenTelemetry-style instrumentation                                | RECOMMENDED         | backend choice later                |
| Secrets       | Managed store, no hardcoded credentials                            | RECOMMENDED         | adapter design                      |
| Migrations    | Versioned SQL migrations                                           | RECOMMENDED pattern | tool UNRESOLVED                     |
| Search        | Defer                                                              | UNRESOLVED          | AR-026 is P1                        |

## 2. Decisions explicitly NOT recommended

- Full self-hosted deployment in first release (PD-05).
- Microservices extraction (AD-01).
- SSR frontend without a concrete requirement.
- Custom IAM.
- Vendor-specific agent platform as foundation.
- Temporal-class engine for first release (re-evaluate later).
- Separate Deal entity (see P3-16).

## 3. Open decisions

- AD-23 database benchmark and covert-channel review.
- AD-24 workflow engine failure-mode/cost evaluation.
- AD-26 provider terms, residency and metering.
- Specific provider selection (pricing re-verification required).
- Specific IdP product and operation model.
- Frontend framework final choice and state/forms tooling.
- Validation/forms library, caching, search implementation, migration tool.
- AD-14 dashboard metrics and AD-15 numeric limits — product decisions, not stack blockers.

## 4. Deal vs Opportunity (P3-16)

Recommendation: **Opportunity is the canonical typed first-release entity; "Deal" is the commercial-stage label used in pipeline UI/reporting, not a separate entity.** Presented as three options in `PHASE_3_TECHNOLOGY_EVALUATION.md` §4. Product-lead confirmation required before any schema work.

## 5. Evidence gaps

- No benchmarks run; no performance figures claimed.
- OpenAI and Anthropic pricing not verified in this phase — must be checked at selection time.
- Gemini pricing verified but volatile (access date 01 Dec 2026).
- LangGraph detailed capabilities not verified (documentation location only).
- Licensing for MySQL/commercial options and managed IdP terms not verified.
- Original Phase 0 file and AT-R01–24 wording remain unavailable; no fabrication.

## 6. Contradictions with approved architecture

None found. All recommendations respect AD-01–AD-08 and the blueprint Revision 2. AD-23/24/26 were treated as gates, not resolved by preference. No numeric targets or dashboard metrics invented.

## 7. Readiness (historical; superseded by Phase 3.5)

This document originally described readiness for product-lead selection. Phase 3.5 now records that selection/closure and the remaining conditions; see `IMPLEMENTATION_READINESS_ASSESSMENT.md`. No scaffolding, packages, schemas, migrations, provisioning or implementation authorised.
