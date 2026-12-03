# ATLAS Phase 3 — Technology Evaluation

**Version:** 1.0
**Date:** 01 Dec 2026
**Status:** Historical Phase 3 research and recommendations. **Phase 3.5 closed the technology decisions**; see `PHASE_3_5_TECHNOLOGY_DECISIONS.md`. No implementation authorised.
**Revision 2 (Phase 3.1):** AD-23/AD-24 evidence strengthened — see `DATABASE_EVALUATION.md` and `WORKFLOW_ENGINE_EVALUATION.md`. MySQL JSON facts verified; MySQL commercial licensing terms NOT verified. BullMQ PostgreSQL backend verified as optional/less mature than Redis; pg-boss verified at v12.40.0 MIT. No benchmark results invented.
**Authority:** architecture baseline (blueprint Revision 2), AD-01–AD-08, PD-01–08, Phase 1 requirements.

---

## 1. Executive summary

ATLAS needs a stack that supports a multi-tenant modular monolith, a central trust gateway with explicit deny, managed agents with scoped tools, durable workflows with human approvals, versioned REST, web-first delivery, SaaS now and portable customer-controlled deployment later.

Recommendations (all require product-lead approval):

- **Database:** PostgreSQL family — RECOMMENDED, CONDITIONAL on AD-23 benchmark.
- **Workflow:** ATLAS-owned durable state machine over a PostgreSQL-compatible job transport — RECOMMENDED for first release, CONDITIONAL on AD-24.
- **Identity:** external OIDC IdP (Keycloak-class self-hostable candidate) + ATLAS-owned authorization — RECOMMENDED, product choice open.
- **Frontend:** React-family SPA with Vite-class build — RECOMMENDED; Vue/Svelte are credible alternatives; SSR NOT RECOMMENDED without a requirement.
- **AI:** ATLAS-owned thin runtime + provider adapters; no single provider foundation — RECOMMENDED; provider choice UNRESOLVED pending AD-26.
- **Backend:** TypeScript/Node-class runtime — RECOMMENDED for shared types with frontend and gateway; Go CONDITIONAL alternative.
- **Observability:** OpenTelemetry-style instrumentation — RECOMMENDED.

No numeric performance, availability, quota or recovery targets are defined here (AD-14/15 remain product decisions).

## 2. Methodology and evidence discipline

For each candidate: primary documentation checked; claims tagged `[F]` verified fact, `[A]` assumption, `[I]` inference, `[R]` recommendation. Evaluation criteria derived from requirements, not popularity: tenant isolation, authorization compatibility, durability semantics, portability, operational burden, licensing, migration risk, fit with modular monolith, and first-release scope. Pricing figures are cited only where verified from an official page on 01 Dec 2026; volatile values are marked as requiring re-verification at selection time.

**Primary sources used in Phase 3 (accessed 01 Dec 2026):**

- PostgreSQL licence: https://www.postgresql.org/about/licence/ — [F] PostgreSQL License, liberal BSD/MIT-like, committed to remaining free/open source.
- PostgreSQL RLS: https://www.postgresql.org/docs/current/ddl-rowsecurity.html — [F] permissive/restrictive policies, default-deny, superuser/BYPASSRLS and owner bypass, FK/unique bypass, sub-SELECT race warnings.
- PostgreSQL JSONB: https://www.postgresql.org/docs/current/datatype-json.html — [F] GIN/jsonb_path_ops indexing, row lock on update.
- PgBouncer: https://www.pgbouncer.org/features.html — [F] transaction pooling breaks SET/RESET, LISTEN, prepared statements.
- Temporal docs: https://docs.temporal.io/ — [F] durable execution; workflow versioning/patching/signals/event history/Continue-As-New in llms.txt index.
- Temporal licence: https://raw.githubusercontent.com/temporalio/temporal/main/LICENSE — [F] MIT licence.
- BullMQ: https://docs.bullmq.io/ — [F] at-least-once, idempotency requirement, Redis or PostgreSQL 13+ backend.
- pg-boss: https://github.com/timgit/pg-boss — [F] SKIP LOCKED, jobs in existing transaction, DLQ redrive, backoff, OTel, MIT.
- Keycloak licence: https://raw.githubusercontent.com/keycloak/keycloak/main/LICENSE.txt — [F] Apache 2.0.
- Keycloak features: https://www.keycloak.org/ — [F] OIDC/OAuth2/SAML, SSO/SLO, brokering, LDAP federation, fine-grained authorization.
- React docs: https://react.dev/learn — [F] component model, JSX, hooks, state lifting.
- Vite: https://vite.dev/guide/ — [F] static build, HMR, framework-agnostic, plugin API.
- Tauri: https://tauri.app/ — [F] frontend-independent, native web renderer, cross-platform.
- OpenAI data controls: https://platform.openai.com/docs/guides/your-data.md — [F] API data not used for training since 2023-03-01; abuse-monitoring logs up to 30 days by default; Zero Data Retention / Modified Abuse Monitoring available by approval; endpoint-specific eligibility; regional/data residency guide; EKM with customer KMS for supported endpoints.
- Gemini pricing: https://ai.google.dev/gemini-api/docs/pricing — [F] paid-tier token prices (e.g. Gemini 4 Hydrogen $1.50 input / $7.50 output per 1M tokens, standard); free tier content may be used to improve products, paid tier not; Batch/Flex cheaper. Volatile — re-verify at selection.
- Gemini function calling: https://ai.google.dev/gemini-api/docs/function-calling — [F] JSON Schema function declarations, application executes, stateless history requirement.
- Anthropic tool use: https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview — [F] `input_schema`, client vs server tools, strict mode, token accounting for tool definitions.
- OpenAI function calling: https://platform.openai.com/docs/guides/function-calling — [F] JSON Schema `parameters`, strict mode, tool_choice, <20 initial functions guidance.
- MCP architecture: https://modelcontextprotocol.io/docs/concepts/architecture — [F] tools/resources/prompts, OAuth recommendation, protocol does not govern authorization.
- OpenTelemetry: https://opentelemetry.io/docs/what-is-opentelemetry/ — [F] vendor-agnostic, own-your-data.

Phase 2 competitor dossiers and AD-09–13 dossiers remain supporting evidence, not authority.

## 3. Cross-cutting evaluation

| Area                 | Candidates                                  | Decision                                          | Status                                |
| -------------------- | ------------------------------------------- | ------------------------------------------------- | ------------------------------------- |
| Backend runtime      | TypeScript/Node, Go, hybrid                 | TypeScript for shared types with web/gateway      | RECOMMENDED (CONDITIONAL)             |
| API contract         | REST+OpenAPI, GraphQL, tRPC                 | REST `/v1` + OpenAPI                              | RECOMMENDED (AD-08 already approved)  |
| Validation           | Zod-class schema validation                 | Candidate; verify docs before lock                | UNRESOLVED                            |
| DB access/migrations | SQL-first + versioned migrations; ORM-heavy | SQL-first + versioned migration ledger; tool open | RECOMMENDED pattern / tool UNRESOLVED |
| Background execution | DB-backed queue; durable engine             | DB-backed first, abstraction boundary             | RECOMMENDED (CONDITIONAL)             |
| Event delivery       | In-process events + outbox/inbox            | Pattern approved in blueprint                     | RECOMMENDED pattern                   |
| Caching              | None initially; Redis-class later           | Defer until evidence                              | UNRESOLVED                            |
| Search               | PostgreSQL full-text; external search       | Defer; AR-026 is P1                               | UNRESOLVED                            |
| Secrets              | Managed store / envelope encryption         | Managed store; no hardcoding                      | RECOMMENDED                           |
| Observability        | OpenTelemetry                               | Vendor-agnostic instrumentation                   | RECOMMENDED                           |

## 4. Deal vs Opportunity terminology (required resolution)

Options:

1. **Deal = Opportunity (alias).** [I] Simplifies to one first-release entity; matches blueprint §0 where both are listed but CRM module describes opportunities as core object.
2. **Deal = a stage/commercial state within Opportunity.** [I] Keep Opportunity entity; Deal is a view/label of later stages; no separate lifecycle.
3. **Deal = genuinely separate entity** with distinct lifecycle and fields. [I] Adds duplication risk and conflicts with Phase 0 §14(6) "Leads and opportunities".

**Recommendation:** option 2 with option 1 as naming convention — Opportunity is the canonical typed entity; "Deal" is the commercial-stage label used in the pipeline UI and in reporting, **not** a separate first-release entity. This avoids silently creating two entities or removing one. Product-lead approval required before any schema work. Recorded as decision `P3-16` in the decision matrix.

## 5. Detailed evaluations

See `DATABASE_EVALUATION.md`, `WORKFLOW_ENGINE_EVALUATION.md`, `IDENTITY_PROVIDER_EVALUATION.md`, `FRONTEND_EVALUATION.md`, `AI_PROVIDER_AND_RUNTIME_EVALUATION.md`, and `TECHNOLOGY_DECISION_MATRIX.md`.

## 6. Risks and unresolved items

- AD-23/24/26 research gates database, engine and provider locks.
- Pricing figures are volatile; only Gemini pricing was verified from an official page here. OpenAI/Anthropic pricing must be verified at selection time — **no figures invented**.
- No benchmarks were run; no performance claims made.
- No technology marked APPROVED or SELECTED; final selection belongs to product lead.
