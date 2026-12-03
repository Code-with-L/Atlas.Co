# ATLAS — Architecture Options Comparison

**Date:** 01 Dec 2026
**Status:** Evaluation input. **No option is locked by this document.**
**Evidence legend:** `[F]` verified fact from official docs · `[I]` technical inference · `[R]` ATLAS recommendation (status stated per item)
**Requirements:** AR-001–AR-099 (98 active); see `PHASE_1_REQUIREMENTS.md`.

---

## 1. Platform architecture

| Alternative                                                   | Verified / inferred facts                                                                                                                                        | Trade-offs & lock-in                                                                                              | Requirement effect             | Assessment                                                                 |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------- |
| **Modular monolith** (in-process modules, explicit contracts) | [I] One deployable unit; shared transaction boundary; module boundaries enforced by code review/CI. Competitor pattern: Salesforce one kernel + tenant metadata. | Simple deployment and debugging; weaker physical isolation; requires discipline to prevent coupling. Low lock-in. | AR-027, AR-028, AR-063, AR-030 | **Recommended for first release** — status: requires product-lead approval |
| **Microservices from day one**                                | [I] Independent deployability and scaling; distributed transactions, auth propagation and observability required.                                                | High operational complexity for a startup; tenancy/auth bugs multiply; strong infra lock-in risk.                 | AR-002, AR-027, AR-063, AR-075 | Not recommended now; keep as later evolution path                          |
| **Core + satellites hybrid**                                  | [I] Core platform plus separately deployed business apps.                                                                                                        | Middle ground but still multi-deployment complexity before stable boundaries exist.                               | AR-027, AR-030                 | Defer; revisit after boundaries proven                                     |

**Recommendation reasoning:** Phase 0 approves 12 capabilities and a startup market. AR-027 requires one deployable unit. Microservices would make AR-001/002 (tenant isolation) and AR-008 (authz) harder to guarantee, not easier. `[R]`

---

## 2. Data architecture

| Alternative                                     | Facts                                                                                                                                                                                                                                                                           | Trade-offs & lock-in                                                                                                                                        | Requirement effect                         | Assessment                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------- |
| **Shared relational schema + tenant key + RLS** | [F] PostgreSQL RLS: per-user policies, permissive OR/restrictive AND, default-deny when enabled without policy; superusers/`BYPASSRLS` and table owners bypass; FK/unique checks bypass; sub-SELECT policies can race ([P2 research]); [F] JSONB indexable, row lock on update. | Simple upgrades/backups; RLS bypass roles require strict role design; JSONB documents must stay small; covert-channel care. Portable if using standard SQL. | AR-001, AR-002, AR-017–020, AR-073, AR-082 | **Leading candidate** — product selection research-dependent   |
| **Schema-per-tenant**                           | [I] Stronger logical separation; migration runs per schema.                                                                                                                                                                                                                     | Operational cost grows with tenants; harder upgrades; still one DB engine.                                                                                  | AR-001, AR-085                             | Defer; possible dedicated-tier option                          |
| **Database-per-tenant**                         | [I] ServiceNow-style strong isolation.                                                                                                                                                                                                                                          | Highest operational cost; conflicts with startup SaaS economics.                                                                                            | AR-003, AR-095                             | Future enterprise tier only                                    |
| **Document store / generic EAV**                | [I] Salesforce UDD shows flexibility but requires reimplemented typing/indexing/uniqueness; Attio rejects string-only storage.                                                                                                                                                  | Schema flexibility at cost of query complexity and reporting difficulty.                                                                                    | AR-017, AR-020, AR-026                     | Not recommended for core; bounded JSONB for custom fields only |

**Important control:** RLS is defence-in-depth, not the sole tenant boundary; application tenant context (AR-002) must still be propagated, and the application DB role must not have `BYPASSRLS` or table-ownership bypass. `[I]`

**Recommendation reasoning:** typed core + metadata-defined custom fields in JSONB with generated indexes satisfies AR-017–020 while avoiding Salesforce's UDD complexity; PostgreSQL family is the leading candidate because RLS, JSONB and portability appear together — but no product is approved. `[R]`

---

## 3. Identity and security

| Alternative                                    | Facts                                                                                                                                                               | Trade-offs & lock-in                                                                                   | Requirement effect                 | Assessment                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------- | -------------------------------------------- |
| **External OIDC IdP + internal authorization** | [F] Keycloak: OIDC/OAuth2/SAML, SSO/SLO, brokering, LDAP federation, fine-grained authorization ([P2 research §3]). [I] Business authz must be tenant/record aware. | Standards-based; operational service to run or vendor dependency; internal policy engine still needed. | AR-007, AR-013, AR-008/009, AR-011 | **Recommended direction** — IdP product open |
| **In-house IAM**                               | [I] Full control.                                                                                                                                                   | High security burden; MFA/session/recovery complexity; distracts from 12 capabilities.                 | AR-013                             | Not recommended                              |
| **Cloud-native IAM only**                      | [I] Easy in one cloud.                                                                                                                                              | Conflicts with AR-082 portability and PD-04 self-hosting.                                              | AR-003/082                         | Reject for core                              |

**Permission model options:** pure RBAC (simple, coarse), RBAC + ABAC with explicit deny (matches AR-008/009/015, explainable), capability tokens only (poor auditability). `[I]`
**Recommendation:** RBAC + ABAC with explicit deny and explainable decisions; agent principals (AR-011) with tool scopes (AR-012); secrets from managed store (NFR-04). `[R]`

---

## 4. Workflow architecture

| Alternative                                    | Facts                                                                                                                         | Trade-offs & lock-in                                                                                                          | Requirement effect | Assessment                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------- |
| **Durable execution engine (Temporal-class)**  | [F] Temporal guarantees resume after crashes/outages incl. long delays; self-host or cloud ([P2 research §2]).                | Strong AR-038/039/042/045 fit; new operational service, vendor/platform learning curve; self-hosting adds load.               | AR-038–045         | **Candidate; requires approval + research** |
| **Job queue (BullMQ-class, Postgres backend)** | [F] At-least-once, atomic transitions, retries, schedulers, flows, Postgres backend, idempotency required ([P2 research §2]). | Simpler operations, one fewer service; ATLAS must implement durable instance state, versioning and approval semantics itself. | AR-038–045, AR-044 | **Candidate; requires approval + research** |
| **DB job table + custom state machine**        | [I] Maximum control; no extra infra.                                                                                          | Highest implementation burden and risk of subtle durability bugs.                                                             | AR-038–043         | Fallback only if above fail constraints     |
| **Event bus only**                             | [I] Good decoupling.                                                                                                          | No durable instance/approval semantics; insufficient alone.                                                                   | AR-040, AR-045     | Use as component, not engine                |

**Recommendation reasoning:** AR-038 is non-negotiable; the choice is _how_ to achieve durability, not whether. Do not select by popularity. Keep a neutral workflow abstraction so the engine can change. `[R]`

---

## 5. AI agent architecture

| Alternative                                            | Facts                                                                                                                 | Trade-offs & lock-in                                                                                        | Requirement effect             | Assessment                                            |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------- |
| **Thin ATLAS runtime + provider adapters + MCP tools** | [F] MCP supplies tool/resource schemas and discovery but explicitly not LLM/context/authorization ([P2 research §3]). | Full control of permissions, approvals, budgets, traces; more platform code to build. Low provider lock-in. | AR-011/012, AR-049–056, AR-063 | **Recommended direction** — runtime product open      |
| **Graph orchestration framework (LangGraph-class)**    | [F] Docs relocated to docs.langchain.com; no detailed claim relied on.                                                | Faster orchestration features; framework owns loop, may conflict with trust gateway; lock-in.               | AR-050, AR-051                 | Candidate for later; evaluate against gateway control |
| **Vendor agent platform SDK**                          | [I] Fastest start.                                                                                                    | Provider lock-in; conflicts with AR-060 and PD-04 portability.                                              | AR-060                         | Reject for core                                       |

**Guardrail design (all options):** trigger payloads/retrieved docs/tool outputs untrusted (AR-056); writes confirmable (AR-053); budgets and kill switch (AR-055); execution trace (AR-054); deterministic-first (AR-051). `[R]`

---

## 6. Frontend architecture

| Alternative                       | Facts                                                                                                                                          | Trade-offs & lock-in                                                                        | Requirement effect         | Assessment                                              |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------- |
| **Web SPA + Vite-class build**    | [F] Vite: static assets, HMR, framework-agnostic, plugin API ([P2 research §4]). [F] Tauri is frontend-independent and wraps web stacks later. | Fast local dev, simple hosting; client-side state complexity; SEO not a first-release need. | AR-028, AR-032–037, NFR-08 | **Recommended direction** — framework approval required |
| **SSR framework (Next.js-class)** | [I] Better initial render/SEO.                                                                                                                 | Node server in deployment; more complexity than 12 capabilities need.                       | AR-037, AR-082             | Defer unless product need arises                        |
| **Server-rendered templates**     | [I] Simplest.                                                                                                                                  | Poor interactive UX for dashboards/kanban; conflicts with quality direction.                | AR-033, AR-034             | Reject                                                  |

**Design system:** Phase 0 tokens (ivory/white/ink/grey/hairline borders); no gradients or decorative clutter; responsive at 1440px/390px (AR-037). `[R]`

---

## 7. Deployment architecture

| Alternative                                            | Facts                                                                 | Trade-offs & lock-in                                                                  | Requirement effect             | Assessment                                            |
| ------------------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------- |
| **Single containerised artefact, externalised config** | [I] One build for SaaS now and future customer-controlled deployment. | Simplest ops; horizontal scaling via replicas; requires discipline on config/secrets. | AR-003, AR-081, AR-082, AR-086 | **Recommended for first release** — approval required |
| **Containers + orchestrator from day one**             | [I] Production-grade scaling.                                         | Premature for startup; operational overhead.                                          | AR-084                         | Defer                                                 |
| **Serverless/proprietary PaaS**                        | [I] Fast but couples to vendor primitives.                            | Directly conflicts with PD-04/AR-082.                                                 | AR-082                         | Reject for core                                       |

**Observability:** vendor-agnostic OTel-style instrumentation ([F] §4) to keep telemetry portable (AR-075, PD-04). Backend choice open. `[R]`

---

## 8. Integrations and extensibility

| Alternative                  | Facts                                                                                         | Trade-offs & lock-in                                                                        | Requirement effect     | Assessment                                |
| ---------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------- |
| **Versioned REST + OpenAPI** | [F] MCP tools use JSON Schema and dynamic discovery; industry pattern from all seven studies. | Clear external contract; maps to MCP tools; more endpoints to maintain.                     | AR-061, AR-063, NFR-06 | **Recommended first** — approval required |
| **GraphQL as primary API**   | [I] Flexible projections, reduces over-fetching.                                              | Complexity budget needed; harder to map to simple MCP tools; not required by first release. | AR-061, AR-034         | Consider later as read layer              |
| **Event/webhook-only**       | [F] Webhooks are baseline in competitors.                                                     | No synchronous contract; replay complexity.                                                 | AR-062                 | Component, not primary API                |

**MCP:** implement later as a governed tool surface over AR-063; MCP does not define authorization ([F] §3), so trust gateway remains mandatory. `[R]`

---

## 9. Summary of recommendations requiring decisions

| ID    | Recommendation                                                           | Status                                  |
| ----- | ------------------------------------------------------------------------ | --------------------------------------- |
| AD-01 | Modular monolith first                                                   | Requires product-lead approval          |
| AD-02 | Shared relational schema + tenant ID + RLS + bounded JSONB custom fields | Requires approval + DB product research |
| AD-03 | External OIDC IdP + internal policy engine                               | Requires approval; IdP product open     |
| AD-04 | Durable workflow abstraction; engine choice open                         | Requires approval + research            |
| AD-05 | Thin agent runtime + provider adapters + MCP later                       | Requires approval; runtime product open |
| AD-06 | Web SPA + design system; desktop later                                   | Requires approval; framework open       |
| AD-07 | Single containerised artefact; SaaS first                                | Requires approval                       |
| AD-08 | Versioned REST first; GraphQL later                                      | Requires approval                       |

No recommendation here became binding without product-lead sign-off.

---

## 10. Phase 2.1 validation outcome

| Decision | Validated direction                                                                                       | Status                                    |
| -------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| AD-09    | Postgres-backed queue + ATLAS durable state machine behind abstraction; Temporal-class re-evaluated later | Recommended — approval required           |
| AD-10    | PostgreSQL family leading candidate; RLS bypass/pooling/backup risks documented                           | Candidate — AD-23 research required       |
| AD-11    | External OIDC IdP + ATLAS authorization; Keycloak-class self-hostable candidate                           | Recommended direction — product open      |
| AD-12    | Web SPA, React family leading candidate                                                                   | Recommended direction — approval required |
| AD-13    | Provider adapters + ATLAS-owned loop/gateway/registry                                                     | Recommended direction — providers open    |

Detailed evidence: `decisions/AD-09_WORKFLOW_ENGINE.md` … `AD-13_AI_PROVIDERS_RUNTIME.md`.
