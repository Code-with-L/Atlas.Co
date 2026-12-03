# ATLAS Phase 2 — Architecture Discovery

**Date:** 01 Dec 2026
**Status:** Discovery complete. **No stack locked. No implementation authorised.**
**Authority:** [`docs/product/PRODUCT_DECISIONS.md`](../product/PRODUCT_DECISIONS.md) and the corrected [`docs/product/PHASE_1_REQUIREMENTS.md`](../product/PHASE_1_REQUIREMENTS.md). Architecture discovery never overrides approved product decisions.
**Evidence:** `docs/research/PHASE_2_TECHNOLOGY_RESEARCH.md` and verified competitor dossiers.

---

## 1. Objective and method

Develop an architecture that supports the approved ATLAS product direction and the 98 active requirements, without prematurely selecting technologies.

Method applied to every domain:

1. State the product decision/requirement constraint.
2. Identify credible alternatives.
3. Verify facts from official documentation.
4. Separate verified fact → technical inference → ATLAS recommendation.
5. Record lock-in, operational complexity and requirement effects.
6. Mark the decision status (recommended / approval required / open / research-dependent).

Nothing in this document overrides Phase 0 or Phase 1. Where a technology appears, it is a candidate under evaluation, not a selection.

---

## 2. Target architecture shape (stack-agnostic)

```
Web client (first release) ── versioned API ──► Operation Layer
                                              (one authorization/business-rule boundary)
                                                   │
        ┌──────────────┬──────────────┬─────────────┼──────────────┬─────────────┐
        ▼              ▼              ▼             ▼              ▼             ▼
   Platform Core   Business Data   Workflow     Trust/Agent    Integration   Governance
   (org, identity, (typed records, (durable      Gateway       (API, events, (audit, logs,
    memberships)   associations,   execution,    (identity,     webhooks,     quotas,
                    lists/views)   approvals)    tools, budget, connectors)   backups)
                                                 traces)
        └──────────────┴──────────────┴─────────────┴──────────────┴─────────────┘
                                    │
                    Portable storage/adapter boundary
          (relational store, job/queue store, object store, secrets)
                                    │
             SaaS deployment now ── same core ── customer-controlled later
```

**Defining properties:**

- **One deployable unit initially** with strict internal module boundaries (AR-027). Microservices are a later evolution, not a starting point.
- **One operation layer** so UI, API, workflow actions and future MCP tools share validation and authorization (AR-063).
- **Tenant context resolved once** and propagated everywhere (AR-001/002); authorization at every layer (AR-008–012).
- **Durable workflow state** and **managed agent resources** from the start (AR-038–056).
- **Portable primitives only** in core (AR-003/081/082).

---

## 3. Domains investigated

### 3.1 Platform architecture

**Constraints:** AR-027 (modular monolith), AR-028 (shared shell), AR-030/069–072 (extension later), PD-02 (modular platform, not CRM clone).

**Alternatives:** (a) modular monolith with in-process modules and explicit internal contracts; (b) microservices from day one; (c) service-oriented "core + satellites" hybrid.

**Verified facts:** Modular-monolith and microservice trade-offs are architectural knowledge, not vendor facts; competitor evidence: Salesforce uses one shared kernel with tenant metadata; Zoho demonstrates that a portfolio without a common operating layer creates inconsistent UX; ServiceNow uses scoped applications with explicit cross-app access.

**[INFERENCE]** For 12 first-release capabilities and a startup team, microservices would multiply deployment, transaction, auth and observability problems before product value is proven. A modular monolith with enforced boundaries preserves future extraction.

**[REC]** Modular monolith first; bounded contexts: Identity/Tenancy, Business Data, Workflow, Intelligence, Integration, Governance; internal module APIs only; public versioned API outside them. Status: **recommended — requires product-lead approval**.

### 3.2 Data architecture

**Constraints:** AR-017–023 (typed core, shared foundation, labeled associations, lists, schema evolution), AR-073/076 (audit, backup), AR-082 (portable primitives).

**Alternatives:** shared relational schema with tenant key + RLS; schema-per-tenant; database-per-tenant; document store; generic EAV/UDD.

**Verified facts:** PostgreSQL RLS supports per-user row policies, permissive/restrictive combination, but superusers/`BYPASSRLS` and table owners bypass it; FK/unique checks bypass RLS; sub-SELECT policies carry race-condition warnings ([FACT] P2 research §1). JSONB supports indexing but row-level locks on update ([FACT] §1). Salesforce's UDD demonstrates metadata flexibility at the cost of reimplemented indexing/uniqueness; Attio and HubSpot demonstrate typed attributes and labeled associations.

**[INFERENCE]** Shared schema + tenant key + RLS as defence-in-depth, with typed core tables and a bounded JSONB custom-attribute layer, is the closest fit to AR-017–020 and portability. RLS must not be the _only_ tenant control because of bypass roles; application-level tenant context (AR-002) remains mandatory.

**[REC]** Relational store with tenant identifier on every row, RLS as a second boundary, typed core entities, metadata-defined custom fields in a constrained JSONB structure with generated indexes, append-only audit, versioned migrations. Database product selection: **research-dependent** — PostgreSQL family is the leading candidate but not approved.

### 3.3 Identity and security

**Constraints:** AR-007–016, AR-050/056, AR-073/074/078, NFR-02/03/04.

**Alternatives:** external IdP (OIDC/SAML) + internal authorization service; build full IAM in-house; platform-native cloud IAM only.

**Verified facts:** Keycloak provides SSO/SLO, OIDC/OAuth2/SAML, brokering, LDAP federation, fine-grained authorization ([FACT] §3); PostgreSQL restrictive policies provide a deny-style primitive ([FACT] §1); Salesforce/Microsoft core models are additive-only — an ATLAS gap we chose to close with AR-009.

**[INFERENCE]** Authentication is best delegated to a standards-based identity provider; business authorization must remain in ATLAS because it is tenant- and record-aware. Agent identities (AR-011) should be first-class principals in the same authorization system, not shared service accounts.

**[REC]** External OIDC IdP for human auth/session; internal policy engine for org/app/object/record/field/action/agent-tool layers with explicit deny and explainable decisions; dedicated agent principals; managed secrets. IdP product: **open / research-dependent** (Keycloak and managed OIDC providers are candidates).

### 3.4 Workflow architecture

**Constraints:** AR-038–048 (durable execution, versioning, approvals, idempotency, history), AR-005 budgets.

**Alternatives:** Temporal-style durable execution engine; BullMQ-style job queue (Redis or Postgres backend); DB-backed job table with custom state machine; pure event bus without durable state.

**Verified facts:** Temporal promises crash-proof resume after outages ([FACT] §2). BullMQ provides at-least-once delivery, atomic transitions, retries, schedulers, flows, and a PostgreSQL backend; processors must be idempotent ([FACT] §2). ServiceNow's documented context records/quiescing show the product-level behaviour ATLAS needs.

**[INFERENCE]** "Basic workflow" in Phase 0 §14 still requires real persistence, approval pause/resume, versioning and history (AR-038/039/042/045). An in-memory job runner cannot satisfy that. A queue alone is insufficient; an orchestration layer is needed above it.

**[REC]** Define a durable workflow abstraction with persisted instance state; evaluate a durable-execution engine versus a Postgres-backed queue plus ATLAS state machine. Keep the abstraction engine-neutral. Engine choice: **requires product-lead approval + further research**.

### 3.5 AI agent architecture

**Constraints:** PD-03, AR-011/012/049–060; Phase 0 §7 (explicit tool permissions, logging, approval tiers, budgets, failure recovery).

**Alternatives:** custom thin runtime over provider APIs + MCP tools; graph/orchestration framework (e.g. LangGraph); vendor agent platform SDK.

**Verified facts:** MCP is a JSON-RPC context protocol with tools/resources/prompts, stateless requests, Streamable HTTP + OAuth recommendation, and explicitly does not govern LLM use or context management ([FACT] §3). LangGraph documentation exists but was not relied on for detailed claims. Copilot Studio guidance warns trigger payloads can be jailbreak vectors — supports AR-056.

**[INFERENCE]** Because Phase 0 requires full control of permissions, approvals, budgets and audit, a framework that owns the orchestration loop risks conflicting with the trust gateway. A thin ATLAS-owned runtime with provider adapters and governed tools preserves control; MCP is an interoperability surface, not an authorization layer.

**[REC]** Agent = managed record + identity + scoped tools + autonomy tier + budget; all calls through the trust gateway; deterministic-first; provider-agnostic adapters; MCP later behind the same operation layer. Runtime product: **open / research-dependent**.

### 3.6 Frontend architecture

**Constraints:** PD-06 web-first; AR-028/032–037; NFR-08 design tokens.

**Alternatives:** React SPA with Vite; Next.js/SSR framework; Vue/Svelte SPA; server-rendered templates.

**Verified facts:** Vite is a framework-agnostic build tool producing static assets, with plugin API and multi-page support ([FACT] §4). Tauri is frontend-independent and can wrap web stacks for desktop later ([FACT] §4).

**[INFERENCE]** A static SPA with a shared component library is the simplest web-first client compatible with a later desktop shell; SSR adds operational complexity not required by the 12 capabilities.

**[REC]** Web SPA, shared design system, typed API client, view abstraction for table/Kanban/dashboard, responsive from first release. Framework choice: **requires product-lead approval**; Tauri is a later candidate, not a current build.

### 3.7 Deployment architecture

**Constraints:** PD-04/PD-05, AR-003/081–086/095, AR-082.

**Alternatives:** single containerised monolith (SaaS now, same artefact self-hosted later); containers + orchestrator from day one; serverless/proprietary PaaS.

**Verified facts:** OTel is vendor-agnostic instrumentation with own-your-data principle ([FACT] §4); Temporal can be self-hosted or cloud; BullMQ can run on Postgres.

**[INFERENCE]** A single deployable artefact with externalised configuration and adapters is the only shape tested by first-release constraints; orchestration and full self-hosted packaging are later capabilities.

**[REC]** Containerised single artefact, externalised config/secrets, OTel-style instrumentation, documented upgrade/migration path; SaaS first, customer-controlled deployment as a future adapter. Orchestration platform: **open**.

### 3.8 Integrations and extensibility

**Constraints:** AR-061–068, AR-069–072, NFR-06, AT-R95 (versioned APIs).

**Alternatives:** versioned REST + OpenAPI; GraphQL; SOAP-style RPC; event-only integration.

**Verified facts:** MCP tool definitions use JSON Schema input schemas and dynamic `tools/list` discovery ([FACT] §3); HubSpot/Attio/Zoho/Salesforce research shows versioned APIs + webhooks + app/extension surfaces are industry patterns.

**[INFERENCE]** REST with a published contract is the safest external boundary for first release and maps cleanly to MCP tools; GraphQL can be added later for complex UI projections without changing the core operation layer.

**[REC]** Versioned REST contract, webhooks with signatures/replay later, OAuth connections, registry of integrations, MCP as governed surface later. Rate limits published. API style detail: **requires approval** for GraphQL addition later.

---

## 4. Requirement coverage by domain

| Domain            | Primary AR coverage                            |
| ----------------- | ---------------------------------------------- |
| Platform          | AR-027–031, AR-063, AR-069–072                 |
| Data              | AR-001–006, AR-017–026, AR-073, AR-076, AR-085 |
| Identity/security | AR-007–016, AR-049–056, AR-074, AR-077–080     |
| Workflow          | AR-005, AR-038–048, AR-045                     |
| AI agents         | AR-011, AR-012, AR-025, AR-049–060             |
| Frontend          | AR-028, AR-032–037, NFR-08                     |
| Deployment        | AR-003, AR-081–088, AR-095                     |
| Integrations      | AR-061–068, AR-089–094                         |

All 98 active requirements are covered by at least one domain; none is orphaned.

---

## 5. Status of discovery

Complete for architecture _shape_ and _alternatives_. Not complete for: benchmark performance, cost modelling, operational sizing, final product selection, or implementation design. These belong to the ADR process after product-lead approval.

Continue to `ARCHITECTURE_OPTIONS_COMPARISON.md` for trade-off detail, `ARCHITECTURE_DECISIONS_REGISTER.md` for decision status, and `ARCHITECTURE_RISKS_AND_TRADEOFFS.md` for risk treatment.

---

## 6. Phase 2.1 update — approved principles and validated choices

The product lead approved **AD-01–AD-08** as architectural principles: modular monolith (AD-01), typed core + tenant ownership + bounded JSONB (AD-02, database product open), central trust gateway (AD-03), durable workflow abstraction (AD-04, engine open), first-class managed agents (AD-05), web-first SPA (AD-06, framework open), portable artefact (AD-07, full self-hosting not in first release), and versioned REST first (AD-08). These are **principles, not technology locks** — AD-02 does not select PostgreSQL and AD-04 does not select Temporal.

AD-09–AD-13 were validated with targeted primary-source research in `docs/research/PHASE_2_TECHNOLOGY_RESEARCH.md` and separate dossiers in `docs/architecture/decisions/`. AD-14/AD-15 were classified; AD-23–AD-28 were assessed for blocking power. The current register (`ARCHITECTURE_DECISIONS_REGISTER.md`) is authoritative for status.
