# ATLAS — Architecture Decisions Register

**Date:** 01 Dec 2026 (Phase 2.1 updated; Phase 3.5 closure recorded 02 Dec 2026)
**Status:** AD-01–AD-08 approved by product lead as **architectural principles**. Phase 3.5 closes AD-09/10 product selections, AD-11/12/13 boundaries, AD-22 search approach and replay defaults. Concrete IdP/model provider products and AD-14/15/25 numeric or metric decisions remain open.
**Authority:** `docs/product/PRODUCT_DECISIONS.md`.

## Status vocabulary

| Status                    | Meaning                                                               |
| ------------------------- | --------------------------------------------------------------------- |
| **APPROVED**              | Product-lead ruling; architectural principle or selected direction    |
| **APPROVED IN PRINCIPLE** | Direction approved; implementation/product details explicitly open    |
| **RECOMMENDED**           | Dossier recommendation; requires product-lead approval before binding |
| **RESEARCH-DEPENDENT**    | Cannot be finalised without named research                            |
| **OPEN**                  | May remain unresolved through first release                           |
| **DEFERRED**              | Research exists but does not block an architecture decision           |

---

## A. Approved architectural principles (AD-01–AD-08)

### AD-01 — Modular monolith — **APPROVED**

One deployable unit with separated domains and enforced boundaries. No premature microservices; extract only on measurable operational/scaling need.
**Requirements:** AR-027, AR-028, AR-063, AR-030.

### AD-02 — Data architecture — **APPROVED IN PRINCIPLE**

Typed core data, explicit tenant ownership, strong isolation, bounded JSONB for flexible fields. RLS is a candidate enforcement layer, not permission to ignore application-level authorization. **Database product implementation remains open.**
**Requirements:** AR-001, AR-002, AR-017–020, AR-023, AR-073, AR-082.

### AD-03 — Central trust gateway — **APPROVED**

Centralize identity verification, authorization enforcement, tenant context and access policy. Users, agents, integrations and internal services must not bypass it.
**Requirements:** AR-008–012, AR-050, AR-053–056, AR-063.

### AD-04 — Durable workflow abstraction — **APPROVED IN PRINCIPLE**

Workflows support durable execution, retries, idempotency, failure recovery, versioning and execution history. **Engine remains undecided.**
**Requirements:** AR-038–045.

### AD-05 — First-class managed AI agents — **APPROVED**

Agents are platform resources with identities, permissions, tools, context, lifecycle, monitoring and audit history — not chat windows on an LLM.
**Requirements:** AR-011, AR-012, AR-049–058.

### AD-06 — Web SPA — **APPROVED IN PRINCIPLE**

Web is the first client. Desktop later reuses platform services. **Framework and rendering strategy remain open.**
**Requirements:** AR-037, AR-088.

### AD-07 — Portable deployment — **APPROVED IN PRINCIPLE**

One portable application artefact supporting SaaS and future customer-controlled deployment. Full self-hosting not in first release.
**Requirements:** AR-003, AR-081, AR-082, AR-095.

### AD-08 — Versioned REST first — **APPROVED**

Versioned API is the primary integration boundary; GraphQL or other interfaces only when a concrete use case justifies them.
**Requirements:** AR-061–064, NFR-06.

**Important:** these approvals establish direction, not technology locks. AD-02 ≠ PostgreSQL selected; AD-04 ≠ Temporal selected.

---

## B. AD-09–AD-13 — validated decisions

### AD-09 — Workflow engine — **APPROVED (Phase 3.5): ATLAS-owned state machine + pg-boss 12.40.0 transport**

**Direction:** ATLAS owns durable instance state, versions, approvals, cancellation, execution history, retry classification, idempotency, inbox/outbox, authorization revalidation and external reconciliation. pg-boss is the selected transport only; a full durable-execution engine (Temporal-class) remains future re-evaluation on measured evidence. A queue alone is not a workflow engine.
**Requirements:** AR-038–045, AR-046, AR-048. **Evidence:** AD-24 Phase 3.2; Phase 3.3 T1–T7; Phase 3.4 T5-A–F; product-lead selection in Phase 3.5.
**Dossier:** `decisions/AD-09_WORKFLOW_ENGINE.md`; closure: `PHASE_3_5_TECHNOLOGY_DECISIONS.md`.

### AD-10 — Database product — **APPROVED: PostgreSQL family (Phase 3.3; reaffirmed Phase 3.5)**

**Direction:** PostgreSQL family is the approved relational store for typed core entities, tenant-scoped integrity, bounded JSONB, basic search and pg-boss transport. Deployment product/version, pooling mode and HA topology remain operational decisions.
**Requirements:** AR-001, AR-002, AR-017–020, AR-073, AR-076, AR-082.
**Critical controls:** no superuser/`BYPASSRLS` application role; table-owner bypass addressed via `FORCE ROW LEVEL SECURITY`; transaction-local tenant context; transaction pooling breaks session `SET`/`RESET`; PgBouncer policy remains open.
**Dossier:** `decisions/AD-10_DATABASE_PRODUCT.md`; evidence: `validation/phase3_2/`, `docs/architecture/validation/phase3_3/`.

### AD-11 — Identity provider — **APPROVED IN PRINCIPLE (Phase 3.5): external OIDC; concrete product OPEN**

**Direction:** external standards-based IdP for authentication/session/OIDC; ATLAS-owned authorization (org/app/object/record/field/action/agent-tool with explicit deny), tenant-aware mapping, service/agent principals and execution-time revalidation. Keycloak-class self-hosted and managed OIDC remain alternatives; no custom IAM. Product selection requires acceptance criteria and security review.
**Requirements:** AR-007–016, AR-074. **Dossier:** `decisions/AD-11_IDENTITY_PROVIDER.md`; criteria: `PHASE_3_5_TECHNOLOGY_DECISIONS.md` §5.

### AD-12 — Frontend framework — **APPROVED (Phase 3.5): React + Vite + TypeScript SPA**

**Direction:** web SPA built with React, Vite and TypeScript; shared design system using Phase 0 tokens; typed OpenAPI client; no SSR or second client in first release. Routing/server-state/client-state/forms/testing patterns are approved; exact library products remain open pending documentation/licence review.
**Requirements:** AR-028, AR-032–037, AR-088, NFR-08. **Dossier:** `decisions/AD-12_FRONTEND_FRAMEWORK.md`; closure: `PHASE_3_5_TECHNOLOGY_DECISIONS.md` §4.1.

### AD-13 — AI providers and runtime — **APPROVED IN PRINCIPLE (Phase 3.5): ATLAS runtime + adapters; provider OPEN**

**Direction:** three-layer separation — (1) interchangeable model providers behind a provider adapter with a normalized tool schema; (2) agent orchestration owned by ATLAS (no framework owns the loop); (3) ATLAS-owned agent registry, identity, permissions, tools, approvals, execution records and audit. No single provider becomes the platform foundation; concrete vendor deferred pending AD-26 verification.
**Requirements:** AR-011/012, AR-049–060, AR-063. **Dossier:** `decisions/AD-13_AI_PROVIDERS_RUNTIME.md`; criteria: `PHASE_3_5_TECHNOLOGY_DECISIONS.md` §6.

---

## C. AD-14 / AD-15 classification

### AD-14 — Dashboard metrics — **PARTIALLY SPECIFIED / PRODUCT DECISION**

Phase 1 specifies four required areas in AR-032: pipeline, tasks, recent activity, agent/workflow outcomes, with a test that values are derived from live records. Exact metric definitions are a product decision, not a stack blocker; may be deferred until usage evidence exists. No arbitrary metrics invented.

### AD-15 — Numeric limits — **OPEN product decisions; short register recorded Phase 3.5**

Defined where requirements need behaviour: AR-005 budgets visible, AR-046 recursion cap behaviour, AR-055 budget halt/kill switch, AR-044 idempotency, AR-076 restore integrity. Numeric _values_ (latency, RPO/RTO, token/step caps, coverage threshold, dashboard metrics, approval expiry, retention) remain product decisions and must not be invented by implementers. See `PHASE_3_5_TECHNOLOGY_DECISIONS.md` §9 and `PHASE_3_5_FINAL_REPORT.md`.

---

## D. AD-16–AD-22 — remain open

| ID    | Item                                 | Status                                                                                                                              |
| ----- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| AD-16 | GraphQL read API                     | OPEN                                                                                                                                |
| AD-17 | MCP server implementation            | OPEN (P2 requirement AR-064)                                                                                                        |
| AD-18 | Marketplace / app SDK                | OPEN (Future)                                                                                                                       |
| AD-19 | Full self-hosted packaging/licensing | OPEN (Future)                                                                                                                       |
| AD-20 | Multi-agent orchestration product    | OPEN (P2)                                                                                                                           |
| AD-21 | Desktop shell technology             | OPEN (P2)                                                                                                                           |
| AD-22 | Search engine implementation         | **APPROACH CLOSED Phase 3.5**: PostgreSQL indexed/FTS for AR-026 P1; freshness target OPEN; no dedicated first-release search infra |

---

## E. AD-23–AD-28 — research gap resolution

| ID    | Unknown                                                         | Affects                   | Blocks?                                       | Resolution                                                                                      |
| ----- | --------------------------------------------------------------- | ------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| AD-23 | RLS performance + covert-channel behaviour under ATLAS workload | AD-10 final DB lock       | Yes — for DB lock, not for architecture shape | Resolve before AD-10 lock; targeted benchmark                                                   |
| AD-24 | Workflow engine operational cost/failure modes at ATLAS scale   | AD-09 engine choice       | Yes — for engine lock                         | Resolve before engine lock; targeted evaluation                                                 |
| AD-25 | Backup tooling and RPO/RTO targets                              | AD-15 numbers             | No                                            | DEFERRED to product definition                                                                  |
| AD-26 | LLM provider terms, residency, metering                         | AD-13 provider choice     | Yes — for provider lock, not architecture     | Resolve before provider lock                                                                    |
| AD-27 | Independent monday.com study                                    | Competitor synthesis only | **No**                                        | DEFERRED; does not block any architecture choice                                                |
| AD-28 | Search freshness contract                                       | AR-026 implementation     | No for first release                          | Approach closed in Phase 3.5; numeric/document freshness contract deferred to P1 implementation |

---

## F. Lock status (Phase 3.5)

Approved principles: AD-01–AD-08. Technology closure: AD-09 (ATLAS state machine + pg-boss), AD-10 (PostgreSQL family), AD-12 (React/Vite/TypeScript), AD-22 approach (PostgreSQL indexed/FTS). Approved in principle with product choice open: AD-11 (external OIDC boundary), AD-13 (ATLAS runtime/adapters). Open/deferred: AD-14–AD-18, AD-20, AD-21, AD-25, AD-27; AD-19 is future self-hosting (PD-05). Research gates AD-23/AD-24 are resolved for their decision purpose; AD-26 remains open for provider lock. AD-15 numeric values remain product decisions. Secure replay defaults were approved in Phase 3.5. No implementation, application schema, package installation, scaffold or infrastructure deployment is authorised.
