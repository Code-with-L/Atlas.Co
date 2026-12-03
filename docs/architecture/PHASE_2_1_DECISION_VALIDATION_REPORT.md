# ATLAS Phase 2.1 — Decision Validation Report

**Date:** 01 Dec 2026
**Status:** Validation complete. **No implementation authorised. No technology lock without product-lead approval.**

---

## 1. Decisions validated

**Approved as architectural principles (product-lead ruling):** AD-01 modular monolith; AD-02 typed core + tenant ownership + bounded JSONB (database open); AD-03 central trust gateway; AD-04 durable workflow abstraction (engine open); AD-05 first-class managed agents; AD-06 web-first SPA (framework open); AD-07 portable artefact (no first-release self-hosting); AD-08 versioned REST first. These were recorded in `ARCHITECTURE_DECISIONS_REGISTER.md` as APPROVED / APPROVED IN PRINCIPLE, with explicit notes that AD-02 ≠ PostgreSQL and AD-04 ≠ Temporal.

**Validated with evidence:** AD-09 workflow engine, AD-10 database product, AD-11 identity provider, AD-12 frontend framework, AD-13 AI providers/runtime. Each has a separate dossier in `docs/architecture/decisions/`.

**Classified:** AD-14 dashboard metrics (four areas specified in AR-032; exact metrics are a product decision), AD-15 numeric limits (behavioural requirements specified; numeric values remain product decisions). **Kept open:** AD-16–AD-22. **Research-gap resolutions:** AD-23 and AD-24 block product locks; AD-26 blocks provider lock; AD-25, AD-27 and AD-28 do not block architecture choices.

## 2. Alternatives and evidence

| Decision | Alternatives compared                                                                           | Primary evidence                                                                  |
| -------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| AD-09    | Temporal-class durable engine; BullMQ/pg-boss queue + ATLAS state machine; custom state machine | Temporal docs + llms.txt; BullMQ docs; pg-boss README; ServiceNow context records |
| AD-10    | PostgreSQL family; MySQL-compatible; proprietary RDBMS; distributed SQL                         | PostgreSQL RLS + JSONB docs; PgBouncer feature map                                |
| AD-11    | Keycloak-class self-hosted IdP; managed OIDC; hybrid minimal layer; custom IAM                  | Keycloak docs; MCP OAuth guidance; competitor identity research                   |
| AD-12    | React SPA; Vue/Svelte SPA; SSR framework; templates                                             | Vite docs; Tauri docs; Phase 0 design tokens                                      |
| AD-13    | OpenAI / Gemini / Anthropic providers; thin runtime vs graph framework vs vendor platform       | Provider function/tool docs; MCP architecture                                     |

Verified facts are separated from inferences and recommendations in every dossier. Provider tool APIs share the shape "declared schema → model-emitted call → application-side execution → result returned", but differ in field names and turn formats — the basis for provider adapters.

## 3. Recommendations

- **AD-09:** Postgres-backed queue + ATLAS-owned durable state machine behind an engine-neutral abstraction; re-evaluate Temporal-class engine at AD-24. A queue alone is not a workflow engine.
- **AD-10:** PostgreSQL family remains the leading candidate; **not locked**. No superuser/BYPASSRLS app role, owner-bypass addressed, pooling strategy must account for `SET`/`RESET` limits, backup/restore tested.
- **AD-11:** External standards-based IdP for authentication; ATLAS-owned business authorization with explicit deny; Keycloak-class self-hostable candidate; no custom IAM.
- **AD-12:** Web SPA with shared design system and typed API client; React family leading candidate; framework approval required.
- **AD-13:** Provider adapters + normalised tool schema; ATLAS owns orchestration loop, trust gateway, agent registry, identity, permissions and execution records. No single provider as foundation.

## 4. Decisions requiring product-lead approval

AD-09 (engine direction), AD-10 (final database product after AD-23), AD-11 (IdP product), AD-12 (frontend framework), AD-13 (provider/runtime products after AD-26), plus numeric targets in AD-15 where a requirement needs one. AD-01–AD-08 are already approved as principles.

## 5. Decisions that can remain open

AD-16 GraphQL, AD-17 MCP server, AD-18 marketplace/app SDK, AD-19 self-hosted packaging, AD-20 multi-agent orchestration, AD-21 desktop shell, AD-22 search implementation, AD-25 RPO/RTO tooling, AD-27 monday.com study (does not block any architecture choice), AD-28 search freshness contract.

## 6. Risks and trade-offs

Major trade-offs documented: shared schema + RLS vs isolated instances; durable engine vs queue + state machine; typed core + bounded JSONB vs EAV; thin runtime vs framework; REST vs GraphQL; SPA vs SSR; single artefact vs orchestrated deployment. New risks recorded: pooling breaking tenant session variables (ARK-19), table-owner RLS bypass (ARK-20), queue mistaken for workflow engine (ARK-21), provider format leakage (ARK-22), tool-definition token cost (ARK-23). Blockers unchanged: ARK-01, ARK-04, ARK-07, ARK-08, ARK-13.

## 7. Ready for the architecture blueprint?

**Yes — with explicit conditions.** The approved principles and validated directions are coherent and evidence-backed, so the product lead can now write the architecture blueprint. The blueprint must:

1. Preserve AD-01–AD-08 qualifications (no stack locks).
2. Treat AD-09–AD-13 recommendations as directions, not selections, until explicitly approved.
3. Resolve AD-23/AD-24/AD-26 before locking database, engine and provider products.
4. Leave AD-14/AD-15 numeric/metric decisions as product decisions; do not invent targets.
5. Keep AD-16–AD-22 open unless implementation requires otherwise.

Implementation, schema creation, project scaffolding, package installation, desktop and self-hosting remain unauthorised. Validation stops here.
