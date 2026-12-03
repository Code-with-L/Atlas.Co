# ATLAS — Architecture Risks and Trade-offs

**Date:** 01 Dec 2026
**Status:** Discovery output. No risk treatment authorises implementation.
**Evidence:** `[F]` verified fact, `[I]` inference, `[R]` recommended treatment (approval required where stated).

---

## 1. Risk register

| ID     | Risk                                                                    | Evidence                                                                                   | Likelihood / impact                      | Treatment                                                                                                                                                         |
| ------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ARK-01 | Tenant leakage through DB superuser/`BYPASSRLS` or table-owner bypass   | [F] PostgreSQL docs: superusers and `BYPASSRLS` always bypass RLS; owners normally bypass  | Medium / Critical                        | [R] Application DB role without bypass attributes; `FORCE ROW LEVEL SECURITY`; application-level tenant context still mandatory (AR-002); security test in NFR-02 |
| ARK-02 | Covert-channel leak through FK/unique checks or policy sub-SELECT races | [F] PostgreSQL docs warn of both                                                           | Medium / High                            | [R] Avoid cross-tenant integrity references; prefer row-local policy expressions; reviewed policy design; security tests                                          |
| ARK-03 | JSONB hot-row lock contention and unbounded custom fields               | [F] JSONB update locks whole row; docs recommend small atomic documents                    | Medium / Medium                          | [R] Bound custom-field count/size; generated indexes; typed core fields; AR-020/099 scope discipline                                                              |
| ARK-04 | Workflow durability implemented as in-memory jobs                       | [I] AR-038 requires restart survival                                                       | Medium / Critical if first release fails | [R] Engine-neutral durable abstraction (AD-04); forced-restart integration test                                                                                   |
| ARK-05 | At-least-once delivery causes duplicate business actions                | [F] BullMQ requires idempotent processors                                                  | High / High                              | [R] Idempotency keys on all retried operations (AR-044); replay test                                                                                              |
| ARK-06 | Workflow engine operational burden delays startup delivery              | [I] Temporal-class service adds deployment/ops                                             | Medium / Medium                          | [R] Compare against Postgres-backed queue; keep abstraction so engine can change; product decision AD-09                                                          |
| ARK-07 | Agent bypasses authorization via MCP or tool call                       | [F] MCP explicitly does not dictate LLM/context/authorization                              | Medium / Critical                        | [R] All tools through trust gateway + operation layer (AR-050/063); per-tool authz (AR-012); adversarial tests (AR-056)                                           |
| ARK-08 | Prompt injection via triggers/retrieved documents                       | [F] Copilot Studio guidance; external review                                               | High / High                              | [R] Treat inputs as untrusted; constrain tool params at gateway; no prompt-only controls                                                                          |
| ARK-09 | Agent loops or runaway cost                                             | [I] Phase 0 §7.2 budgets required                                                          | Medium / High                            | [R] Per-agent budgets, kill switch (AR-055); numeric targets pending AD-15                                                                                        |
| ARK-10 | Provider lock-in in AI layer                                            | [I] AR-060 requires swappable providers                                                    | Medium / Medium                          | [R] Provider adapters; no vendor model in core; reject vendor SDK as core                                                                                         |
| ARK-11 | Premature microservices multiply tenancy/auth failures                  | [I] AR-001/002/008 across services                                                         | Medium / High                            | [R] Modular monolith (AD-01); CI boundary checks; revisit only with evidence                                                                                      |
| ARK-12 | Desktop client built early, splitting business logic                    | [I] PD-06 explicitly rejected desktop-first                                                | Medium / Medium                          | [R] Web-only first release; desktop later over APIs (AR-088)                                                                                                      |
| ARK-13 | Self-hosting scope creep into first release                             | [I] Phase 0 §15 excludes full self-hosting                                                 | Medium / High                            | [R] Design constraints only (AR-003/081/082); operational self-hosting Future (AR-095)                                                                            |
| ARK-14 | Premature stack selection without comparison                            | [I] Phase 1/2 rules                                                                        | Medium / Medium                          | [R] All technology decisions in ADR register with status; none locked                                                                                             |
| ARK-15 | Backups silently filtered by RLS                                        | [F] PostgreSQL docs: `row_security=off` throws error specifically to avoid silent omission | Low / Critical                           | [R] Backup procedure sets `row_security=off` in controlled context; restore test (AR-076)                                                                         |
| ARK-16 | Definition drift in MCP tool schemas                                    | [F] MCP tool lists dynamic; notifications best-effort, clients should poll                 | Medium / Medium                          | [R] Version tools; gateway-mediated schemas; later MCP implementation polls (AR-064)                                                                              |
| ARK-17 | Unresolved numeric targets become arbitrary implementation defaults     | [I] P2 research found no basis for latency/RPO/RTO/budgets                                 | High / Medium                            | [R] Keep AD-15 open; implementation agent must not invent targets                                                                                                 |
| ARK-18 | External research claims treated as verified vendor architecture        | [I] Reconciliation recorded RaptorDB/Vitess/etc. as unverified                             | Medium / Medium                          | [R] Keep in external digest; architecture evidence uses primary docs only                                                                                         |

---

## 2. Major trade-offs

| Trade-off           | Option A                                           | Option B                                      | ATLAS position                         |
| ------------------- | -------------------------------------------------- | --------------------------------------------- | -------------------------------------- |
| Isolation cost      | Shared schema + RLS (cheap, needs strict controls) | Instance per tenant (strong, expensive)       | Shared now; dedicated later (PD-04/05) |
| Workflow durability | Durable engine (strong semantics, ops cost)        | Queue + state machine (simple ops, more code) | Open — AD-09                           |
| Data flexibility    | Typed core + JSONB custom (queryable, bounded)     | Full metadata/EAV (flexible, complex)         | Typed core + bounded JSONB             |
| Agent control       | Custom thin runtime (control, effort)              | Framework runtime (speed, lock-in)            | Thin runtime; framework maybe later    |
| API surface         | REST contract (stable, simple)                     | GraphQL (flexible, complex)                   | REST first                             |
| Frontend            | SPA (simple, web-first)                            | SSR (rich, ops cost)                          | SPA; framework approval pending        |
| Deployment          | Single artefact (startup-friendly)                 | Orchestrated microservices (scale-ready)      | Single artefact first                  |

---

## 3. Consequences of deferral

- **Deferring self-hosting (AR-095):** first release cannot be sold as customer-controlled; design must avoid proprietary dependencies (AR-082) or later retrofit will be expensive.
- **Deferring MCP (AR-064):** external AI clients cannot natively interoperate in first release; the operation layer (AR-063) must still be uniform.
- **Deferring multi-agent orchestration (AR-057):** one functional agent must still be demonstrable (Phase 0 §14(10)); AR-049–056 cover it.
- **Deferring promotion gates (AR-096):** workspace (AR-004) still must work; no dev/prod pipeline in first release.
- **Deferring numeric targets (AD-15):** acceptance criteria for budgets/limits are behavioural, not numeric; implementation must not invent thresholds.

---

## 4. Risk acceptance rule

No risk in this register is "accepted" by default. Each requires either a treatment above or an explicit product-lead decision recorded in `ARCHITECTURE_DECISIONS_REGISTER.md`. Risks ARK-01, ARK-04, ARK-07, ARK-08 and ARK-13 are **release blockers** if untreated because they map directly to P0 requirements (AR-001/002, AR-038, AR-050, AR-056, PD-05).

---

## 5. Phase 2.1 risk additions

| ID     | New/updated risk                                                                                             | Evidence                                                               | Treatment                                                                                                                                       |
| ------ | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| ARK-19 | Transaction pooling breaks `SET`/`RESET`; session-scoped tenant variables can leak across reused connections | [F] PgBouncer feature map                                              | [R] Transaction-scoped tenant context with guaranteed init/cleanup; never trust session-level state across requests; pooling mode remains AD-10 |
| ARK-20 | Application DB role as table owner bypasses RLS by default                                                   | [F] PostgreSQL RLS docs                                                | [R] Non-owner app role; evaluate `FORCE ROW LEVEL SECURITY`; security test                                                                      |
| ARK-21 | Queue-only implementation mistaken for a workflow engine                                                     | [I] BullMQ/pg-boss are queues                                          | [R] ATLAS durable state machine above transport; AD-09 dossier; forced-restart test                                                             |
| ARK-22 | Vendor tool definitions/turn formats leak into business logic                                                | [F] OpenAI `parameters`, Anthropic `input_schema`, Gemini `parameters` | [R] Normalised internal tool schema + provider adapters (AR-060)                                                                                |
| ARK-23 | Tool definitions consume tokens and large tool sets reduce reliability                                       | [F] OpenAI/Anthropic docs; ~20 function guidance                       | [R] Purpose-specific tools (AR-052), scoped tool sets, deferred discovery later                                                                 |

No new risk is automatically accepted; blockers remain as listed above.
