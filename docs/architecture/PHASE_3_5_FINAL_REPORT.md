# ATLAS Phase 3.5 — Technology Decision Closure & Implementation Readiness — Final Report

**Verdict:** **READY WITH EXPLICIT CONDITIONS.**  
**Date:** 02 Dec 2026  
**Status:** Decision-closure and readiness documentation complete. No implementation, application code, scaffold, schema, migration, package installation, infrastructure deployment or Phase 4 start.  
**Next recommended phase:** **Phase 4 preparation — implementation planning only**, with the decision gates in `IMPLEMENTATION_READINESS_ASSESSMENT.md` §5.

## 1. Mission outcome

Phase 3.5 closes the technology decision process using Phase 3.2/3.3/3.4 evidence and the product-lead's selection of **pg-boss 12.40.0** as ATLAS's initial workflow transport. PostgreSQL family was reaffirmed. BullMQ 6.7.10 PostgreSQL is retained as an evaluated alternative, not selected.

Approved architectural decisions AD-01–08 were not reopened. No Phase 3.3/3.4 report was overwritten. No missing historical source was fabricated: the original Phase 0 file remains absent and AT-R01–24 wording remains unavailable.

Direct repository verification found **98 active AR requirements** (45 P0 / 21 P1 / 20 P2 / 12 Future), **99 AR identifiers including AR-087 superseded**, and **8 NFRs**. All active P0/P1 criteria are testable in the baseline.

## 2. Technology decisions formally selected

1. **PostgreSQL family** — approved database technology.
2. **pg-boss 12.40.0** — selected initial workflow transport.
3. **BullMQ 6.7.10 PostgreSQL** — evaluated alternative; not selected.
4. **ATLAS-owned durable workflow semantics** — state, versions, approvals/fingerprints, cancellation, history, idempotency, inbox/outbox, authorization revalidation, reconciliation, replay policy.
5. **TypeScript backend** in a modular monolith.
6. **Express** as initial HTTP framework.
7. **REST `/v1` + OpenAPI** as primary contract.
8. **React + Vite + TypeScript SPA** with shared Phase 0 design tokens.
9. **OpenTelemetry direction** plus structured JSON logging.
10. **External OIDC IdP boundary** with ATLAS-owned authorization, explicit deny, tenant-aware mapping, service/agent principals, no custom IAM.
11. **ATLAS-owned agent runtime + provider adapters** with normalized tool schema.
12. **SQL-first versioned migration approach** with checksum ledger, forward-only roll-forward, separate pg-boss schema ownership.
13. **PostgreSQL indexed lookup/FTS approach** for AR-026; no dedicated search infrastructure initially.
14. **No dedicated first-release cache** (no Redis without demonstrated requirement).
15. **Secure replay defaults** — current authorization, tenant revalidation, actor/reason, immutable history, exact fingerprint, no stale approval, UNKNOWN reconciliation, durable audit.
16. **Opportunity canonical; Deal commercial-stage terminology** — no separate first-release entity.

## 3. Decisions deliberately deferred

| Decision                                                                                         | Status                                   | Acceptance/deadline                                                                                                              |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Concrete OIDC product                                                                            | Boundary approved; product open          | OIDC/JWKS/MFA/recovery/membership/service identity/licensing/ops/security criteria; before auth implementation                   |
| Concrete AI model provider                                                                       | Runtime/adapters approved; provider open | Current pricing/metering, retention/training, residency, tool calling, rate limits, availability, contract; before provider lock |
| Frontend support libraries                                                                       | Patterns approved; products open         | One router/server-cache/validation/form/browser-test product; licence/docs review in Phase 4 planning                            |
| Express supporting packages/version                                                              | Express selected; details open           | Maintained versions; validation/logger/security/OpenAPI tooling in Phase 4 planning                                              |
| Application migration runner product                                                             | Approach approved; product open          | Licence/security review; raw SQL/composite constraints/RLS support; before migration implementation                              |
| Telemetry backend/exporter/sampler                                                               | OTel direction approved                  | Operational design in Phase 4 planning                                                                                           |
| NFR-01 coverage threshold and AD-15 numeric targets                                              | Product decisions                        | Short register in `PHASE_3_5_TECHNOLOGY_DECISIONS.md` §9                                                                         |
| Search freshness contract                                                                        | AR-026 P1                                | Before P1 search implementation; no first-release block                                                                          |
| Full self-hosting, desktop, MCP/webhooks, advanced search, marketplace, app builder, multi-agent | Baseline-deferred                        | Respect PD-05/first-release scope and priority classes                                                                           |

## 4. Requirements that block implementation

These must be resolved or explicitly accepted as open by product lead before implementation of the relevant subsystem:

1. **AR-032 dashboard metrics** — P0 dashboard requires live derived values; exact metric definitions undecided.
2. **AR-049–056 functional AI agent** — requires concrete provider verification before vendor lock.
3. **AR-007/013 authentication** — OIDC boundary is approved; concrete IdP affects MFA/recovery/session acceptance.
4. **AD-15 numeric values** — retry/backoff/expire, recursion cap, agent budgets, approval expiry, retention, RPO/RTO, coverage threshold and published quotas.
5. **AR-080/NFR-01 implementation test plan** — six categories are specified; CI plan and coverage threshold missing.
6. **PgBouncer production policy** — transaction-local context required; session `SET`/privileged backend prohibited.
7. **Migration runner product/licence** — approach is approved; product not chosen.
8. **AR-076 backup/RPO/RTO** — restore behaviour is specified; production objectives missing.

AR-026 full-text search is P1 and is not first-release blocking; the smallest PostgreSQL FTS approach and permission constraint are recorded.

## 5. Security and operational risks

- pg-boss is transport only; ATLAS retains all business workflow correctness.
- Application-level tenant scoping, explicit deny, tenant-scoped keys, transaction-local context and non-privileged DB roles are mandatory regardless of RLS.
- PgBouncer misconfiguration can bypass RLS; production policy remains open.
- pg-boss `error` events, killed connections, graceful shutdown, DLQ and controlled replay require explicit worker operations.
- External side effects cannot be atomic with PostgreSQL; stable keys, reconciliation and `UNKNOWN` handling required.
- Replay must bind exact approval fingerprints and revalidate current permissions; no stale approval reuse.
- Provider/IdP licensing, residency, retention, pricing and operational burden must be verified before lock.
- Final migration runner, telemetry backend, test thresholds and production backup objectives are not selected.
- Original Phase 0 file and AT-R01–24 wording remain unavailable; external unverified research is not authority.
- No implemented system has passed acceptance tests; design and validation evidence are not implementation proof.

## 6. Product decisions still required

1. Dashboard metric definitions (AR-032/AD-14).
2. Concrete AI provider after AD-26 verification.
3. Concrete OIDC IdP product and operation model.
4. AD-15 numbers: retry/backoff/expire, recursion cap, agent token/step budgets, approval expiry, NFR-01 coverage, published quotas, latency/throughput, retention, RPO/RTO.
5. Search freshness contract before AR-026 P1 implementation.
6. PgBouncer production policy and privileged-role boundary.
7. Post-first-release self-hosting facets remain future direction only (PD-05).

## 7. Evidence basis

Key evidence:

- Phase 3.2 AD-23: RLS/owner/bypass behaviour, FK/unique composite constraints, transaction context, JSONB plans, backup/restore.
- Phase 3.2 AD-24: basic work, idempotency, inbox, approval/version ATLAS ownership; several tests blocked.
- Phase 3.3: equivalent T1–T4/T6/T7 for both transports; T5 blocked by harness; PgBouncer session `SET` unsafe and transaction-local safe.
- Phase 3.4: T5-A–F passed for both; pg-boss original worker reconnect, queued/active recovery, commit-boundary cases, durable outbox, repeated restarts.
- Phase 3 evaluations and AD-09–13 dossiers: candidate rationale, alternatives, operational trade-offs.
- Express official API/security docs and OpenTelemetry official docs; Flyway official versioned-migration/validate docs used for the migration approach, not a product lock.

Traceability across product decisions, ADs, technology selections, requirements and evidence is recorded in `PHASE_3_5_TECHNOLOGY_DECISIONS.md` §10, `INITIAL_TECHNOLOGY_STACK.md` §8 and `ARCHITECTURE_TRACEABILITY_MATRIX.md` Phase 3.5 closure.

## 8. Files created or updated

### Created under `docs/architecture/`

- `PHASE_3_5_TECHNOLOGY_DECISIONS.md`
- `IMPLEMENTATION_READINESS_ASSESSMENT.md`
- `INITIAL_TECHNOLOGY_STACK.md`
- `PHASE_3_5_FINAL_REPORT.md`

### Updated under `docs/architecture/`

- `TECHNOLOGY_DECISION_MATRIX.md` — Phase 3.5 closure rows and statuses.
- `PHASE_3_OPEN_DECISIONS.md` — Revision 5.
- `README.md` — current phase, Phase 3.5 links, status rule.
- `ARCHITECTURE_DECISIONS_REGISTER.md` — AD-09/10/11/12/13 closure, AD-22 approach, AD-15/AD-28 and lock status.
- `ARCHITECTURE_TRACEABILITY_MATRIX.md` — Phase 3.5 closure table.
- `PHASE_3_RECOMMENDATIONS_AND_OPEN_DECISIONS.md` — historical status superseded.
- `decisions/AD-09_WORKFLOW_ENGINE.md`
- `decisions/AD-10_DATABASE_PRODUCT.md`
- `decisions/AD-11_IDENTITY_PROVIDER.md`
- `decisions/AD-12_FRONTEND_FRAMEWORK.md`
- `decisions/AD-13_AI_PROVIDERS_RUNTIME.md`

No product documents were rewritten to fabricate missing Phase 0/AT-R01–24 material. No raw Phase 3.2/3.3/3.4 evidence was overwritten.

## 9. Final verdict and exact next phase

**READY WITH EXPLICIT CONDITIONS.**

Technology decisions are sufficiently closed to begin **Phase 4 preparation: implementation planning only**. That planning must produce the implementation plan, test strategy, environment/runbook design and gated decision intake before any implementation task. Product-lead decisions in §6 must be resolved or explicitly accepted as open before the corresponding implementation begins.

**STOP. Do not begin Phase 4 implementation.**
