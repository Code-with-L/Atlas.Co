# ATLAS Phase 3.5 — Technology Decisions (Closure Record)

**Status:** Decision-closure documentation. No application code, scaffold, schema, migration, package installation or infrastructure deployment.  
**Date:** 02 Dec 2026  
**Authority:** Product-lead decisions in the Phase 3.5 brief; earlier `PD-01–08`, `AD-01–08`, and Phase 3.2/3.3/3.4 validation evidence.  
**Scope:** Close technology decisions with sufficient evidence, keep unresolved items explicit, and prepare implementation planning. No Phase 4 implementation starts.

## 1. Evidence inspected

Directly inspected: `PRODUCT_DECISIONS.md`, `PHASE_1_REQUIREMENTS.md`, `REQUIREMENT_TRACEABILITY_MATRIX.md`, `PHASE_1_READINESS_REPORT.md`, architecture blueprint Revision 2, `ARCHITECTURE_DECISIONS_REGISTER.md`, `DOMAIN_BOUNDARIES.md`, `ARCHITECTURE_TRACEABILITY_MATRIX.md`, `TECHNOLOGY_DECISION_MATRIX.md`, `PHASE_3_TECHNOLOGY_EVALUATION.md`, `PHASE_3_RECOMMENDATIONS_AND_OPEN_DECISIONS.md`, five Phase 3 evaluations, AD-09–13 dossiers, Phase 3.2 AD-23/AD-24 reports, Phase 3.3 reliability/comparison reports, Phase 3.4 T5 reports and raw results, and the Phase 3.5 repository tree.

Verified directly from the Phase 1 source:

- **98 active AR identifiers:** 45 P0, 21 P1, 20 P2, 12 Future.
- **99 AR identifiers total** including superseded AR-087.
- **8 NFRs** (NFR-01–08).
- AT-R01–24 original wording remains **source unavailable**; no wording has been reconstructed.
- Original Phase 0 file is not in the repository; the product-lead-supplied §§14–15 reproduction remains authoritative.

Primary external documentation inspected previously in Phase 3 is recorded in `PHASE_3_TECHNOLOGY_EVALUATION.md`. For Phase 3.5, Express official API/security docs, OpenTelemetry official docs, and Redgate Flyway official migration/versioned-migration/validate docs were read. Flyway/Liquibase **product/licence** selection is not closed because current licensing terms require specific review; the migration **approach** is closed below.

## 2. Decision summary

| ID    | Decision                                                                                 | Status                                                | Alternatives considered                                            | Main consequence                                                                                 | Outstanding risk                                                                                  |
| ----- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| T3-01 | PostgreSQL family as database                                                            | **APPROVED by product lead**                          | MySQL-compatible, proprietary RDBMS, distributed SQL               | One engine for typed core, bounded JSONB, tenant constraints, basic search and pg-boss           | Runtime role/pooling/RLS bypass discipline; no HA target                                          |
| T3-02 | **pg-boss 12.40.0** as initial workflow transport                                        | **SELECTED by product lead**                          | BullMQ PG, Temporal-class, custom queue/state machine              | PostgreSQL-native transport with DLQ/redrive, retry/backoff, transactional enqueue and OTel      | Transport only; ATLAS owns workflow semantics; single-maintainer signal; error handling mandatory |
| T3-03 | BullMQ 6.7.10 PostgreSQL backend                                                         | **EVALUATED ALTERNATIVE — NOT SELECTED**              | pg-boss; Redis BullMQ (rejected: second system)                    | Retained for re-evaluation; explicit lock/stall controls                                         | PG backend optional/newer; not ATLAS's initial runtime dependency                                 |
| T3-04 | ATLAS-owned durable workflow abstraction over pg-boss                                    | **APPROVED**                                          | Full durable-execution engine; queue as workflow engine            | ATLAS owns versions, state, approvals, idempotency, history, cancellation, replay policy         | Correctness burden stays in ATLAS; transport never authoritative                                  |
| T3-05 | TypeScript backend in modular monolith                                                   | **APPROVED**                                          | Go/hybrid (credible but secondary)                                 | Shared types with web/API/worker; one release, two roles                                         | Runtime footprint/perf not benchmarked                                                            |
| T3-06 | Express as HTTP framework                                                                | **SELECTED for initial implementation**               | Minimal Node HTTP, heavier framework (NestJS-class), Fastify-class | Small, well-supported middleware/routing/error-handling surface                                  | Validation/errors/security must be added deliberately; dependency hygiene                         |
| T3-07 | REST `/v1` + OpenAPI                                                                     | **APPROVED**                                          | GraphQL primary API (deferred)                                     | Stable versioned contract; maps to one operation layer and later agent tools                     | Contract upkeep; version/deprecation policy needed                                                |
| T3-08 | React + Vite + TypeScript web SPA                                                        | **APPROVED**                                          | Vue/Svelte, SSR framework, server templates                        | Static artefact, mature component ecosystem, desktop-later wrap                                  | Framework lock-in; no SSR by default; state discipline                                            |
| T3-09 | Shared design system with Phase 0 tokens                                                 | **APPROVED**                                          | Per-module UI libraries                                            | One shell and visual language; CI token snapshots                                                | Accessibility/design review still required                                                        |
| T3-10 | Frontend support patterns (routing/server state/client state/forms/testing)              | **APPROVED AS PATTERNS; exact library products OPEN** | Large global state, SSR routing, ad hoc forms                      | Small coherent dependency set; URL-driven routing; schema-first validation; layered tests        | Library product/licence/docs review in Phase 4 planning                                           |
| T3-11 | OpenTelemetry direction                                                                  | **APPROVED**                                          | Vendor-specific SDK only                                           | Vendor-neutral traces/metrics/logs with own data                                                 | Backend/collector/exporter not selected; no numeric coverage target                               |
| T3-12 | External OIDC IdP boundary + ATLAS-owned authorization                                   | **APPROVED; provider product OPEN**                   | Keycloak-class self-hosted, managed OIDC, custom IAM (rejected)    | Authentication delegated; authorization, explicit deny, tenant mapping and agents stay in ATLAS  | Provider product, ops capacity, licence, MFA/recovery/residency evidence                          |
| T3-13 | ATLAS-owned agent runtime + provider adapters                                            | **APPROVED; concrete provider OPEN**                  | Framework-owned loop, vendor agent platform                        | Provider-neutral tool schema; trust gateway and approval binding remain ATLAS                    | Current pricing/retention/residency/rate limits/contract terms not verified                       |
| T3-14 | SQL-first, versioned, checksummed application migrations                                 | **APPROVED APPROACH; runner product OPEN**            | ORM-generated schema as authority, tool-owned business schema      | Raw SQL supports composite constraints/RLS/JSONB indexes; dedicated non-privileged runtime role  | Tool licence/security review; rollback discipline; pg-boss schema separation                      |
| T3-15 | pg-boss owns its internal schema migrations                                              | **APPROVED**                                          | Application ledger owning pg-boss tables (rejected)                | Upgrade ownership follows library; app ledger covers only ATLAS schema                           | Must test pg-boss upgrade in disposable environment before deployment                             |
| T3-16 | PostgreSQL indexed lookup + FTS approach for AR-026; no dedicated search infra initially | **SELECTED; freshness target OPEN**                   | Dedicated search service now                                       | Smallest design respecting P1 search and P0 filtering                                            | AR-026 P1 not first release; permission-aware FTS + freshness contract not yet implemented        |
| T3-17 | No dedicated cache/Redis in first release                                                | **APPROVED**                                          | Redis/other cache now                                              | In-process/server-state caches and DB indexes only                                               | Revisit only on measured requirement; no numeric performance claim                                |
| T3-18 | Secure replay defaults                                                                   | **APPROVED AS SECURITY BASELINE**                     | Uncontrolled replay/reuse of approval (rejected)                   | Explicit authz, tenant revalidation, exact fingerprint binding, immutable history, durable audit | Numeric approval expiry and quotas stay product decisions                                         |
| T3-19 | Opportunity canonical; Deal commercial-stage label                                       | **CONFIRMED for implementation planning**             | Separate Deal entity (rejected)                                    | One first-release typed entity; no duplicate lifecycle                                           | UI/reporting terminology must stay consistent                                                     |
| T3-20 | AD-15 numeric targets                                                                    | **OPEN product decisions**                            | Invented defaults (rejected)                                       | Implementation must keep configurable boundaries without shipping invented values                | Several targets gate subsystem implementation/sign-off                                            |

## 3. Workstream A — pg-boss selection

### 3.1 Product-lead decision

**pg-boss 12.40.0 is ATLAS's initial workflow transport.** BullMQ 6.7.10 PostgreSQL backend is retained as an evaluated alternative, not the selected transport. This closes P3-WF; it does not select Temporal, a custom engine, or Redis.

### 3.2 Evidence supporting selection

- **Phase 3.2 AD-24:** pg-boss passed basic enqueue/work, duplicate-delivery idempotency, ATLAS inbox dedupe, expired approval rejection, definition version pinning; DLQ transition and several tests were unobserved/blocked. Evidence established feasibility, not a winner.
- **Phase 3.3:** equivalent T1–T4/T6/T7 passed for both; T5 database restart was `BLOCKED` for both by harness connection handling. pg-boss had a dedicated DLQ row and lower observed setup complexity; BullMQ had explicit lock/stall controls. No winner established.
- **Phase 3.4:** T5-A–F passed for both on PostgreSQL 18.6. pg-boss strict results: queued 5/5, active 2/2 with idempotent effects, original worker reconnected without app restart, committed/uncommitted transaction boundaries produced one effect and matching workflow state, outbox survived restart, two restart cycles passed. Recovery required proper `PgBoss.on('error')` handling and fresh connections; those are application/harness requirements, not transport data loss.
- **Phase 3 evaluations:** pg-boss is MIT, PostgreSQL-native, uses `SKIP LOCKED`, supports transactional job insertion, exponential backoff, DLQ redrive, optional LISTEN/NOTIFY with polling fallback, and OTel. BullMQ PG is MIT with a broader Queue/Worker API and explicit `lockDuration`/`stalledInterval`/`maxStalledCount`; its PostgreSQL backend is optional and less battle-tested than Redis.

### 3.3 Rationale, alternatives, consequences, risks

**Rationale:** both candidates passed all executable reliability evidence; pg-boss is selected on product-lead judgement with lower observed operational complexity, PostgreSQL-native operation, explicit DLQ/redrive, transactional job creation, and sufficient T5 recovery evidence. No numeric performance claim is made.

**Alternatives:** BullMQ PG remains credible and is retained for re-evaluation; Temporal-class remains a future option only if measured workflow requirements exceed the selected approach; custom state machine/queue from scratch is rejected due correctness risk; Redis-backed BullMQ is rejected because it adds a separate system without a demonstrated first-release need.

**Consequences:** the initial worker uses pg-boss APIs behind ATLAS's `WorkflowPort`; the application must implement operational handling that the transport cannot own. BullMQ must not leak into the core domain. A future transport change should be contained by the port and ATLAS-owned state.

**Risks:** pg-boss is a transport, not a workflow engine; its error events must be handled or workers can stop unexpectedly; single-maintainer maintenance signal remains; no production throughput/HA/scale evidence; PostgreSQL and worker contention needs operational testing; no numeric retry/recovery targets selected.

### 3.4 ATLAS ownership boundary

pg-boss must **not** become authoritative owner of:

| ATLAS-owned concern                                        | Where it belongs                                                  |
| ---------------------------------------------------------- | ----------------------------------------------------------------- |
| Business workflow state and validated transitions          | Workflow module, durable ATLAS tables                             |
| Workflow definition versions and in-flight version pinning | Workflow module immutable versions                                |
| Approval records and approval fingerprints                 | Workflow/Intelligence modules, trust gateway                      |
| Authorization decisions                                    | Central trust gateway with explicit deny                          |
| Execution history                                          | ATLAS append-only workflow/agent execution records                |
| Business idempotency                                       | ATLAS stable keys, inbox/outbox, effect tables                    |
| Inbox/outbox semantics                                     | ATLAS transactional patterns, not transport features              |
| Cancellation semantics                                     | ATLAS instance state and cancellation boundary checks             |
| External-side-effect reconciliation                        | ATLAS ledger, stable external keys, outcome queries, human review |

A transport event may **request** a transition; only ATLAS validates and persists it. Queue job state is never business truth. This preserves AD-04, blueprint §8 and Phase 3.3/3.4 conclusions.

### 3.5 Initial pg-boss operational requirements

1. **Worker lifecycle and graceful shutdown:** one versioned release; application role and worker role; stop accepting work, finish or abandon by policy, flush telemetry, close DB pools deterministically; no orphan handler treated as success.
2. **Database disconnection and reconnection:** handle PostgreSQL `57P01`/reset/`ECONNRESET`; do not reuse killed pg connections; no manual application restart required for reconnection observed in T5; verify durable state after restart.
3. **Error event handling:** register `PgBoss.on('error', ...)`; never allow unhandled EventEmitter errors to kill a worker silently; record errors as operational telemetry.
4. **Retry and backoff configuration:** use explicit `retryLimit`, `retryBackoff`, `retryDelaySeconds` and `expireInSeconds` per queue policy; values are AD-15 product decisions and must not be invented.
5. **Failed-job and dead-letter handling:** classify permanent failures; move to DLQ; preserve inspection and operator workflow; no automatic unsafe replay.
6. **Controlled replay:** explicit authorization, tenant revalidation, exact operation fingerprint, stable idempotency keys, immutable original history, reconciliation of `UNKNOWN` external outcomes.
7. **Observability:** OTel traces/metrics for enqueue, claim, attempt, failure, DLQ, reconnect and replay; correlate with tenant/execution IDs; no secrets in telemetry.
8. **Schema migration and upgrade:** pg-boss owns its internal schema migration via its CLI/library; run and verify in disposable environment before deployment; ATLAS migration ledger never owns internal pg-boss tables.
9. **Connection/pooling:** non-privileged runtime DB role; transaction-local tenant context; no session `SET`; no privileged backend user in a pooler; production pooler policy remains P3-POOL.
10. **Transactional enqueue:** use pg-boss's ability to enqueue in an existing transaction where appropriate, while keeping ATLAS outbox/inbox as durable source of pending publication and dedupe.

No numeric retry count, timeout, RPO/RTO, throughput or approval-expiry value is set here.

## 4. Workstream B — Frontend, backend and migrations

### 4.1 Frontend selected stack

No React version is locked; the approved selection is **React + Vite + TypeScript SPA** based on `FRONTEND_EVALUATION.md` and AD-12 evidence. Do not scaffold now.

| Area             | Selection                                                                                                                       | Alternatives                                     | Consequence / risk                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Framework        | React SPA                                                                                                                       | Vue, Svelte (credible), SSR (no requirement)     | Mature component ecosystem; framework-level lock-in; future desktop wraps the same API           |
| Build            | Vite-class static build                                                                                                         | SSR framework/server templates                   | One versioned static artefact; no second server role; build tooling product version open         |
| Language         | TypeScript                                                                                                                      | JavaScript                                       | Shared types with backend/contract; build discipline required                                    |
| Design system    | Local shared component layer using Phase 0 tokens (`#F6F7F0`, `#FFFFFF`, `#1F1F1F`, `#202020`, `#777777`, `#E5E5E5`, `#EEEEEE`) | Per-module libraries                             | Consistent shell/NFR-08 snapshots; accessibility and token governance still required             |
| Routing          | URL-driven declarative client routing; module route contracts; authorization-derived route visibility                           | Ad hoc routes/SSR routing                        | Shareable URLs and saved views; exact router product open                                        |
| Server state     | Generated typed OpenAPI client + one in-memory server-cache layer for invalidation/retries                                      | Global mutable store; ad hoc fetch per component | Coherent server data; cache is client-side, **not** dedicated infrastructure; exact library open |
| Client state     | React local state/context; URL for shareable filter/view state                                                                  | Global state library by default                  | Smaller dependency set; add state library only on measured need                                  |
| Forms/validation | Schema-first validation shared with backend; form-state helper only for complex forms                                           | Per-form ad hoc validation                       | One rule source; exact validation/form products open                                             |
| Testing          | Unit + component + contract + browser E2E; responsive 1440px/390px checks and accessibility audit from AR-037/NFR-08            | Manual-only testing                              | Test strategy must be written in Phase 4 planning; coverage threshold is AD-15                   |

**Small coherent dependency rule:** one router, one server-cache/data-fetching layer, one validation schema approach, one form helper where needed, one browser test runner; no library added merely because it is popular.

### 4.2 Backend selected stack

- **TypeScript on Node** in a modular monolith (AD-01), one versioned release with application and worker roles (blueprint §10).
- **Express** as initial HTTP framework. Official Express docs show routing, middleware and centralized error handling; security guidance requires TLS, input validation, Helmet-style headers, safe dependency management and custom error handlers. This is sufficient for a small API surface and avoids framework complexity.
- **REST `/v1` + OpenAPI** as contract (AD-08). Generated types feed the web client and validation boundary.
- **Request validation** at the HTTP boundary using a shared schema approach; unknown fields and malformed requests fail closed.
- **Centralized error handling** with consistent public errors, opaque denial correlation references (blueprint §6.5), no stack traces to clients.
- **Background worker execution** in the worker role using pg-boss workers, tenant context from job envelope, execution-time authorization revalidation.
- **Structured logging and OpenTelemetry** direction; correlation IDs across API/worker/agent/workflow; durable audit remains separate from telemetry.
- Alternatives: Fastify-class/minimal HTTP frameworks and heavier NestJS-class frameworks remain credible but are not needed for the first-release contract; Go/hybrid rejected for this phase due split types and no proven runtime need.

Consequences/risks: Express is minimal, so validation, error policy, security headers and async error propagation must be explicitly designed; dependency auditing is mandatory; no performance comparison is claimed.

### 4.3 Database and migration approach

**Selected approach:** application-owned, SQL-first, versioned, checksummed, forward-only migrations executed by a controlled deployment job under a dedicated migration role. ATLAS business schema and pg-boss internal schema have **separate ownership**.

Evidence and fit:

- Phase 3.2 AD-23 verified composite tenant-scoped FK/unique constraints, JSONB expression indexes, RLS behaviour, transaction-local context and backup/restore. These need explicit raw SQL control, not opaque generated DDL.
- Official Flyway docs: versioned migrations apply in order once, schema-history table stores checksums, `validate` detects name/type/checksum changes, and best practice is to roll forward rather than edit applied migrations. This supports the approach, not a product lock.
- Liquibase has similar checksum/rollback concepts, but current open-source/community licensing changed; product/licence review remains open. No product is selected here.
- The architecture requires controlled privileged operations: runtime role is non-privileged, does not own tables, has no `BYPASSRLS`; owner bypass and forced RLS were verified in Phase 3.2/3.3.

**Upgrade strategy:**

1. Backup before deployment; restore test in disposable environment.
2. Validate migration ledger/checksums; fail on drift.
3. Apply ATLAS migrations in order under migration role; transactional where PostgreSQL permits; record version, checksum, actor and correlation.
4. Use expand → migrate → contract for destructive changes; never rewrite an applied version.
5. Run pg-boss's own migration/upgrade procedure separately; verify in disposable environment; never add pg-boss internal tables to ATLAS's ledger.
6. Verify tenant-scoped constraints, RLS policies (if used), indexes and smoke tests after migration; restart worker role as required by release procedure.

**Rollback strategy:** prefer a new compensating forward migration; restore from verified backup for unrecoverable/destructive failure. No `DOWN` script silently destroys data. Product RPO/RTO and retention values remain AD-15.

Tool product is deliberately open pending licence/security review; this is a closed **approach**, not a closed vendor.

## 5. Workstream C — Identity provider

**Approved:** external standards-based OIDC IdP for authentication; ATLAS-owned authorization, explicit deny, central trust gateway, tenant-aware identity mapping, service and agent identities, no custom IAM. This closes the integration boundary, not the product.

**Why no concrete provider selected:** Keycloak-class self-hostable IdP has Apache-2.0 evidence, OIDC/SAML/SSO/MFA/brokering features and strong future deployment parity, but operational burden, security review and team capacity were not resolved. Managed OIDC reduces operations but pricing, lock-in, customer-controlled parity and residency were not verified. Phase 3.5 brief allows a concrete choice only with supporting evidence; that evidence is insufficient.

**Provider acceptance criteria for Phase 4 selection:**

1. OIDC discovery, JWKS/signature verification, issuer/audience validation, PKCE where applicable, token/session expiry and revocation.
2. MFA and account recovery with documented tenant policy; no credentials in ATLAS source/config.
3. Organisation membership and tenant/workspace mapping into ATLAS identity records; IdP never decides business policy.
4. Service identities and agent identities as ATLAS principals through the trust gateway; no shared broad service account.
5. SaaS operation and a documented future customer-controlled adapter path.
6. Licensing, deployment model, data residency, operational ownership, backup/patch responsibility and exit/migration path documented.
7. Revocation propagation into queued jobs, workflows and agent runs (AR-007/013).
8. Security review passed.

Alternatives/consequences: custom IAM rejected; a managed IdP may accelerate SaaS but increases lock-in; self-hosted IdP preserves parity but adds operational burden. No service is provisioned.

## 6. Workstream D — AI provider and runtime

**Approved:** ATLAS-owned thin orchestration runtime, agent registry, identities, authorization, tool definitions, tool execution gateway, context/execution records, approval lifecycle, audit and provider adapters with a normalized internal tool schema. No provider format leaks into core business logic.

**Minimum initial integration required:** exactly one provider adapter supporting declared tool schema, model-emitted calls executed by ATLAS, returned tool results, usage/token accounting, rate-limit/failure classification and a deterministic-first path that makes no model call when the workflow suffices (AR-051). A second adapter must be demonstrably swappable under AR-060, but multiple providers are not selected for marketing.

**Concrete provider deferred.** The brief requires verification of current pricing/metering, data retention and training terms, residency, tool-calling, rate limits, availability and contractual implications. Phase 3 recorded OpenAI/Anthropic pricing as not verified, Gemini pricing as volatile, and provider terms/residency as AD-26 gate. No current verification was performed in Phase 3.5; no provider is selected.

Acceptance criteria before provider lock: all six verification items above, plus normalized schema swap test, approval fingerprint-change rejection, untrusted-input adversarial test and cost accounting test. Framework-owned orchestration and vendor agent platforms remain rejected as foundations.

## 7. Workstream E — Search, caching and deferred infrastructure

### 7.1 Search requirement verification

AR-026 is **P1 Near-term**, not P0 first-release: "Permission-aware structured and full-text search with a documented freshness contract." Its acceptance criterion requires that unauthorized records never appear; freshness SLA is an explicit unresolved decision. P1 means first-release design must not preclude it; it does not require first-release implementation.

| Tier                            | Decision                                                                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0 filtering/indexed lookup     | Required for first-release lists, pipelines and dashboard; implement with PostgreSQL predicates, tenant scope and appropriate indexes                     |
| Full-text search                | AR-026 P1; use PostgreSQL native full-text/trigram indexing behind the shared query layer, with authorization filters applied before results are returned |
| Dedicated search infrastructure | Not selected; no evidence of first-release requirement; would add a second system and tenant-index security surface                                       |
| Advanced/federated search       | Deferred; no invented requirement                                                                                                                         |

Smallest satisfying design for AR-026 when scheduled: PostgreSQL FTS/indexes + permission-aware query service + documented freshness contract. No numeric freshness value is invented. AD-22/28 implementation approach is closed; freshness target remains product decision.

### 7.2 Caching

No first-release dedicated cache is required. Browser/server-state caching and PostgreSQL indexes are sufficient for the specified 12 capabilities; Redis or equivalent is not introduced without a measured requirement. This does not contradict the AR-026 P1 design constraint.

### 7.3 Deferred capabilities

| Requirement | Priority | Deferred item                                     | Reason                                                            |
| ----------- | -------- | ------------------------------------------------- | ----------------------------------------------------------------- |
| AR-026      | P1       | Full-text search implementation and freshness SLA | P1 by canonical baseline; design preserved, not casually dropped  |
| AR-034      | P2       | Composable dashboards                             | Design-for-later; AR-032 first-release dashboard remains required |
| AR-046      | P1       | Recursion numeric cap                             | Behaviour specified; numeric value product decision               |
| AR-057/058  | P2       | Multi-agent and advanced inventory                | Deferred by baseline                                              |
| AR-062/064  | P2       | Webhooks/MCP                                      | Design-for-later                                                  |
| AR-065/066  | P1       | Connector registry/rate transparency              | Near-term, not first release; design preserved                    |
| AR-076      | P1       | Backup/restore operational programme              | Behaviour/restore test defined; numeric RPO/RTO product decision  |
| AR-095      | Future   | Operational self-hosting                          | PD-05 excludes from first release                                 |

## 8. Workstream F — Replay and security defaults

The following are the secure default replay policy. They are implementation constraints, not numeric values.

1. Replay requires explicit authorization under **current** permissions; prior authorization is not reusable by itself.
2. Tenant/workspace scope and original principal chain are revalidated at replay time.
3. The operator and originating principal are recorded in durable audit evidence.
4. A replay reason is captured and stored.
5. Original execution history remains immutable; replay creates a new linked execution, never an edit.
6. Replay uses stable idempotency keys from the original operation or a derived replay key bound to it; duplicate effects fail closed.
7. Previously approved operations are revalidated against the **exact approved operation fingerprint** (principal, agent/version, tool/version, normalized parameters, target/resource version, tenant/workspace, authorization reference).
8. Expired or materially changed approvals cannot be reused; fresh authorization/approval is required.
9. `UNKNOWN` external outcomes must be reconciled before unsafe re-execution; non-idempotent external systems require human review.
10. Every replay action produces durable, tenant-tagged audit evidence with correlation to original and replay executions.

**Minimum authorization capabilities:** `workflow:replay` scoped to tenant/workspace and instance/class; `approval:revalidate` for sensitive operations; `external:reconcile` for unresolved side effects; and append-only audit write. Exact capability identifiers are implementation naming, but the scopes and decisions are mandatory.

This closes P3-REPLAY's policy shape; numeric expiry, retry and quota values remain AD-15.

## 9. Workstream G — AD-15 decision register

No numeric values are set. Deadlines are phase gates, not invented dates.

| Metric                                              | Why it matters                                        | Affected requirement/subsystem | Decision deadline                                             | Consequence if open                                    |
| --------------------------------------------------- | ----------------------------------------------------- | ------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------ |
| NFR-01 coverage threshold                           | Release sign-off needs a defined coverage gate        | Testing/CI                     | Before Phase 4 test-plan approval                             | Cannot declare release quality pass/fail               |
| Dashboard metric definitions                        | AR-032 requires live derived values, not placeholders | Dashboard, AR-032/034          | Before dashboard implementation task                          | First-release dashboard acceptance cannot be written   |
| API rate limits/429 reset contract                  | AR-005/066 require published limits and safe retry    | API/gateway                    | Before API contract freeze                                    | Rate-limit behaviour and retry contract undefined      |
| Workflow retry count/backoff/expire values          | AR-043/044 failure handling                           | pg-boss queue policy, Workflow | Before worker configuration design                            | Retries and DLQ thresholds cannot be configured safely |
| Recursion cap                                       | AR-046 indirect recursion stop behaviour              | Workflow orchestration         | Before workflow engine design                                 | Recursive workflows may run unbounded                  |
| Agent token/step budgets and kill-switch thresholds | AR-005/055 budget halt                                | Agent runtime                  | Before agent runtime implementation                           | Cannot enforce deterministic budget halt               |
| Approval expiry                                     | Replay and approval fingerprint reuse                 | Workflow/agent approvals       | Before approval component implementation                      | Stale approval reuse policy cannot be evaluated        |
| Data retention (audit, telemetry, execution traces) | NFR-05, AR-073/075, storage/cost/legal                | Audit/observability            | Before production storage design                              | Retention and deletion behaviour undefined             |
| RPO/RTO                                             | Backup/restore operational commitment                 | AR-076, deployment             | Before production backup design/sign-off                      | No restore acceptance target                           |
| Latency/throughput                                  | Performance trade-offs, no invented benchmark         | API, DB, Workflow              | Can defer until staging evidence; before performance sign-off | No performance acceptance threshold                    |
| Usage quotas/agent budgets published to tenants     | AR-005/090 commercial/behavioural transparency        | Governance/metering            | Before quota UI/API implementation                            | Published budget UX undefined                          |
| Search freshness                                    | AR-026 P1 acceptance                                  | Search/FTS                     | Before P1 search implementation                               | Cannot define acceptance for freshness                 |

Only rows that gate a first-release implementation task are requested before that task; performance/search freshness may wait for evidence and P1 scheduling.

## 10. Traceability

| Product decision | Architecture decision | Technology selection                                     | Requirements               | Evidence                                |
| ---------------- | --------------------- | -------------------------------------------------------- | -------------------------- | --------------------------------------- |
| PD-01/02/07      | AD-01/02              | Modular monolith, PostgreSQL, SQL-first migrations       | AR-017–023, AR-027         | Phase 3.2 AD-23; blueprint §§4–5        |
| PD-03            | AD-03/04/05           | pg-boss + ATLAS workflow/agent runtime; provider adapter | AR-011/012, AR-038–060     | Phase 3.2–3.4; blueprint §§6–8          |
| PD-04/05         | AD-07                 | One release/two roles; no full self-hosting              | AR-003/081/082/095         | Blueprint §10                           |
| PD-06            | AD-06/12              | React + Vite + TypeScript SPA                            | AR-028/032–037/088, NFR-08 | FRONTEND_EVALUATION; AD-12              |
| PD-08            | AD-15                 | Testing/security audit defaults                          | AR-073/078/080, NFR-01–08  | Phase 1 readiness; AD-15 register above |

This record does not alter PD-01–08, AD-01–08, or any Phase 3.3/3.4 report.

## 11. Stop

Selections and boundaries are recorded. Exact IdP/AI provider products, frontend support libraries, migration runner product and AD-15 numeric values remain explicit decisions for later gates. No Phase 4 implementation begins.
