# ATLAS — Initial Technology Stack (Phase 3.5)

**Status:** Approved for implementation planning. **No scaffold, package installation, schema, migration, code or infrastructure is authorised by this document.**  
**Date:** 02 Dec 2026  
**Authority:** Product-lead approvals in Phase 3.5; `PHASE_3_5_TECHNOLOGY_DECISIONS.md`; `PHASE_3_OPEN_DECISIONS.md` Revision 5.

## 1. Selected stack

| Layer                  | Selection                                                                          | Status             | Rationale                                                                                               | Alternatives not selected                                       |
| ---------------------- | ---------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Database               | PostgreSQL family                                                                  | APPROVED           | Tenant integrity, bounded JSONB, RLS defence-in-depth, one engine for pg-boss and first-release search  | MySQL, proprietary RDBMS, distributed SQL                       |
| Workflow transport     | **pg-boss 12.40.0**                                                                | SELECTED           | PG-native, DLQ/redrive, transactional enqueue, retry/backoff, OTel, T5 recovery evidence                | BullMQ PG (evaluated alternative), Temporal-class, custom queue |
| Workflow semantics     | ATLAS-owned state machine, versions, approvals, history, inbox/outbox, idempotency | APPROVED           | Transport cannot own business correctness                                                               | Queue as workflow engine; external durable engine now           |
| Backend language       | TypeScript on Node                                                                 | APPROVED           | Shared types across API, worker and web client                                                          | Go/hybrid                                                       |
| HTTP framework         | Express                                                                            | SELECTED           | Minimal routing/middleware/error surface; official docs and security guidance; fits small REST contract | Heavyweight framework; custom raw HTTP                          |
| API                    | REST `/v1` + OpenAPI                                                               | APPROVED           | Versioned contract; one operation layer for UI/workflows/agents                                         | GraphQL primary API now                                         |
| Worker runtime         | Same versioned release, worker execution role                                      | APPROVED           | One artefact, two roles; pg-boss workers                                                                | Separate product/service                                        |
| Frontend               | React + Vite + TypeScript SPA                                                      | APPROVED           | Static build, mature component ecosystem, desktop-later reuse through APIs                              | Vue/Svelte, SSR, server templates                               |
| Design system          | Shared local component layer with Phase 0 tokens                                   | APPROVED           | Consistent shell and NFR-08 snapshots                                                                   | Per-module UI libraries                                         |
| API client             | Typed client generated from OpenAPI                                                | APPROVED pattern   | One contract source                                                                                     | Hand-maintained per-module clients                              |
| Server state           | One in-memory server-cache/data layer for query invalidation/retries               | APPROVED pattern   | Coherent fetch/caching without dedicated infrastructure                                                 | Global mutable store; unmanaged ad hoc fetch                    |
| Client state           | React local state/context; URL for shareable filters/views                         | APPROVED pattern   | Small dependency set                                                                                    | Global state library by default                                 |
| Forms/validation       | Schema-first validation shared with backend; form-state helper only where needed   | APPROVED pattern   | One rule source; typed boundaries                                                                       | Per-form ad hoc validation                                      |
| Routing                | Declarative URL routing with module route contracts and gateway-derived visibility | APPROVED pattern   | Shareable URLs and permission-aware navigation                                                          | Ad hoc route handling; SSR routing now                          |
| Observability          | OpenTelemetry direction + structured JSON logs                                     | APPROVED direction | Vendor-neutral, own data, correlation across roles                                                      | Vendor-specific instrumentation only                            |
| Authentication         | External OIDC IdP                                                                  | APPROVED boundary  | Standards-based auth/MFA/recovery; no custom IAM                                                        | Custom IAM; IdP-owned business authz                            |
| Authorization          | ATLAS trust gateway with explicit deny                                             | APPROVED           | Tenant/object/field/action/tool policy and agent identity stay in ATLAS                                 | Delegating business policy to IdP                               |
| Agent runtime          | ATLAS-owned orchestration + provider adapters                                      | APPROVED           | Governance, approvals, budget, tools and audit stay in core                                             | Framework/vendor-owned loop                                     |
| Search                 | PostgreSQL indexed lookup now; PostgreSQL FTS for AR-026 P1                        | APPROVED approach  | Smallest design satisfying P0/P1 without a second system                                                | Dedicated search service now                                    |
| Caching                | No dedicated cache in first release                                                | APPROVED           | In-memory/client state and DB indexes only                                                              | Redis/other service without evidence                            |
| Application migrations | SQL-first versioned, checksummed, forward-only ledger                              | APPROVED approach  | Raw SQL supports composite keys/RLS/JSONB indexes                                                       | ORM-generated schema as authority                               |
| pg-boss migrations     | Owned by pg-boss CLI/library, tested separately                                    | APPROVED           | Do not let app ledger own transport internals                                                           | App-owned pg-boss schema tables                                 |

## 2. Explicitly open implementation-time choices

These are **not** product decisions yet; they must be resolved in Phase 4 planning with documentation/licence/security review. Do not silently add products.

- Concrete OIDC product (Keycloak-class self-hosted vs managed OIDC) and its operation model.
- Concrete AI model provider and version, after current pricing/metering, retention/training, residency, tool calling, rate limits, availability and contract verification.
- Frontend support libraries: router, server-cache/data client, validation schema library, form helper, browser test runner. Choose one per role; no redundant libraries.
- Backend supporting packages: validation schema implementation, structured logger, OTel SDK/exporter/sampler, OpenAPI generator, security-header middleware.
- Application migration runner product, after licence/security review.
- Express major/version and dependency versions at scaffolding time; use maintained releases only.
- Telemetry backend/collector/exporter and log sink.
- Secrets adapter product for managed secret storage.

## 3. Deployment roles

One versioned application artefact, two execution roles:

1. **Application role:** serves built web assets and versioned REST API; hosts trust gateway; handles user requests.
2. **Worker role:** executes pg-boss jobs, workflow steps, scheduled jobs and agent runs from the same code/version; revalidates tenant context and authorization per job.

No independently versioned client/server products; no desktop client or full self-hosting in first release.

## 4. Backend design constraints

- Modular monolith with enforced internal boundaries; no module accesses another module's repository (AR-027).
- One operation layer shared by UI, API, workflow actions and agent tools (AR-063).
- All requests/jobs pass through trust gateway; external denials are opaque correlation references.
- Request validation at boundary with shared schema; unknown/malformed input fails closed.
- Centralized error handling; no stack traces or internal policy structure to clients.
- Structured logs with tenant/execution/correlation IDs; durable audit separate from telemetry.
- Database access via repository contracts; transaction-local tenant context; non-privileged runtime role; no session `SET`.
- pg-boss worker: explicit `error` listener, graceful shutdown, retry/backoff policy from AD-15, DLQ/inspection, controlled replay, OTel instrumentation.
- No numeric retry, quota, latency, retention or RPO/RTO value is set here.

## 5. Frontend design constraints

- Web SPA only; desktop later reuses APIs and business logic.
- Shared design system and Phase 0 tokens enforced by snapshot/test.
- Responsive behaviour at desktop and mobile browser widths (AR-037); exact numeric target not invented beyond the requirement's stated widths.
- URL-driven routing; permission-derived visibility from gateway decisions; no client-side authorization as authority.
- Typed OpenAPI client; server state handled by one cache/data layer; client state kept local/context/URL.
- Schema-first validation shared with backend where practical.
- Unit, component, contract and browser E2E tests; accessibility audit and responsive snapshots.
- No SSR, no second client, no large global state store without evidence.

## 6. Migration rules

- ATLAS migration ledger: application-owned SQL files with unique version, checksum and applied record.
- Apply in order once; never edit applied files; roll forward with compensating migration.
- Expand → migrate → contract for destructive changes; validate checksum and drift; backup before deployment.
- Raw SQL for composite tenant keys, RLS policies, JSONB/expression indexes and PostgreSQL-specific features; ORM-generated DDL is not the authority.
- Runtime role is non-privileged, not table owner, no `BYPASSRLS`; migration/backup roles are controlled and audited.
- pg-boss internal schema migrations are owned and executed by pg-boss's own tooling, verified in disposable environment before deployment.
- Product selection and rollback/RPO details remain pending as recorded.

## 7. Identity and agent boundaries

- IdP authenticates humans; ATLAS maps IdP identity to organisation/workspace/membership and owns all business authorization.
- Explicit deny overrides grants; decisions explainable internally, opaque externally.
- Agents, services and integrations are ATLAS principals with least privilege; no shared admin credentials.
- Agent models are called only through adapters; model output is untrusted; tools execute through gateway; approvals bind exact fingerprints.
- Deterministic-first orchestration: no model call where a workflow suffices.
- No provider-specific format, pricing unit, token format or tool schema leaks into core domain types.

## 8. Traceability

| Selection                    | Product decision | AD              | Requirements                   | Evidence                              |
| ---------------------------- | ---------------- | --------------- | ------------------------------ | ------------------------------------- |
| PostgreSQL                   | PD-02/04/07/08   | AD-02/10        | AR-001/002/017–020/023/076/082 | Phase 3.2 AD-23; Phase 3.3            |
| pg-boss + ATLAS workflow     | PD-03/07         | AD-04/09        | AR-038–048                     | Phase 3.2–3.4; Phase 3.4 T5           |
| TypeScript/Express/REST/OTel | PD-02/07         | AD-01/08        | AR-061/063/075/080/086; NFR-06 | Phase 3 evaluation; Express/OTel docs |
| React/Vite/TS SPA            | PD-06            | AD-06/12        | AR-028/032–037/088; NFR-08     | FRONTEND_EVALUATION; AD-12            |
| OIDC boundary                | PD-03/04         | AD-03/11        | AR-007–016; NFR-04             | IDENTITY_PROVIDER_EVALUATION          |
| Agent runtime/adapters       | PD-03            | AD-05/13        | AR-011/012/049–060/063         | AI evaluation; AD-13                  |
| Search/cache/migrations      | PD-02/08         | AD-22/28; AD-15 | AR-023/026/085; NFR-01         | Phase 1 baseline; Phase 3 evaluations |

## 9. Stop

This stack is the implementation-planning input. It does not authorise Phase 4 implementation, application code, schemas, migrations, package manifests or infrastructure.
