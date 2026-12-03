# ATLAS — Architecture-to-Requirement Traceability Matrix

**Status:** Blueprint companion (Revision 2). Identifier accuracy checked against `PHASE_1_REQUIREMENTS.md` (**99 identifiers = 98 active + AR-087 superseded**, 8 NFRs), `PRODUCT_DECISIONS.md` (PD-01–08), `ARCHITECTURE_DECISIONS_REGISTER.md` (AD-01–28).

## Legend

- **Status:** APPROVED principle / RECOMMENDED direction / OPEN decision / CANDIDATE technology.
- **Verification:** how the architecture claim is tested.

---

## Architecture capabilities

| Capability                        | AR / NFR                      | PD       | AD                                         | Risk         | Status                       | Verification                                          |
| --------------------------------- | ----------------------------- | -------- | ------------------------------------------ | ------------ | ---------------------------- | ----------------------------------------------------- |
| Tenant root + context propagation | AR-001/002, NFR-02            | PD-02    | AD-02/03                                   | ARK-01/02/19 | APPROVED principle           | Cross-tenant integration test across UI/API/job/agent |
| Workspace model                   | AR-004                        | PD-07    | AD-01                                      | —            | APPROVED                     | Workspace isolation test                              |
| Central trust gateway             | AR-008–012, AR-050, NFR-02/03 | PD-03    | AD-03                                      | ARK-07/08/20 | APPROVED                     | Instrumentation test: no call without gateway record  |
| Explicit deny + explainability    | AR-009/015                    | PD-03    | AD-03                                      | ARK-07       | APPROVED                     | Policy test with grant + deny                         |
| Identity / IdP separation         | AR-007/013/014/016            | PD-03    | AD-11 (boundary approved; product open)    | ARK-01       | APPROVED boundary            | Auth integration + revocation test                    |
| Agent & service principals        | AR-011/012                    | PD-03    | AD-05                                      | ARK-07       | APPROVED                     | Agent principal audit test                            |
| Typed core data                   | AR-017/018, AR-020            | PD-02    | AD-02                                      | ARK-03       | APPROVED principle           | Type validation tests                                 |
| Associations / lists              | AR-019/021/022                | PD-02    | AD-02                                      | ARK-03       | APPROVED                     | Association/list behaviour tests                      |
| Custom fields (bounded JSON)      | AR-020/099, AR-023            | PD-02    | AD-02                                      | ARK-03       | APPROVED principle           | Migration + index tests                               |
| Schema evolution / migrations     | AR-023/085/076                | PD-02    | AD-07                                      | ARK-15       | APPROVED                     | Restore + migration rollback test                     |
| Audit trail                       | AR-073/074, NFR-05            | PD-08    | AD-03                                      | ARK-15       | APPROVED                     | Append-only API test                                  |
| CRM & Sales modules               | §14(5–7), AR-017–022          | PD-02/07 | AD-01                                      | ARK-11       | APPROVED                     | Module boundary CI + feature tests                    |
| Activities & tasks                | §14(8), AR-024                | PD-07    | AD-01                                      | —            | APPROVED                     | Feature tests                                         |
| Dashboard                         | AR-032, AR-034 (P2)           | PD-07    | AD-06/14                                   | —            | APPROVED (metrics open)      | Live-value test; no static placeholders               |
| Durable workflow                  | AR-038–045                    | PD-07    | AD-04/09; pg-boss selected Phase 3.5       | ARK-04/21    | APPROVED; transport SELECTED | Forced-restart + replay test                          |
| Approval & human intervention     | AR-042/053                    | PD-03    | AD-04/05                                   | ARK-07       | APPROVED                     | Approval gate test                                    |
| Agent registry & lifecycle        | AR-049/058                    | PD-03    | AD-05                                      | ARK-22       | APPROVED                     | Authorised CRUD/execute/disable/audit test            |
| Agent context assembly            | AR-025/050/056                | PD-03    | AD-03/05/13                                | ARK-08       | APPROVED                     | Permission-filtered context test                      |
| Tool registry & authorization     | AR-012/052/063                | PD-03    | AD-05/13                                   | ARK-07/23    | APPROVED                     | Per-tool deny test                                    |
| Provider adapters                 | AR-060                        | PD-03    | AD-13 (runtime approved; provider open)    | ARK-22/23    | APPROVED architecture        | Adapter swap test                                     |
| Agent execution ledger            | AR-054/073                    | PD-03    | AD-05                                      | ARK-07       | APPROVED                     | Trace completeness test                               |
| Budgets / kill switch             | AR-005/055                    | PD-03    | AD-15 (values open)                        | ARK-09       | APPROVED behaviour           | Budget halt + cancellation test                       |
| Versioned REST API                | AR-061/063, NFR-06            | PD-02    | AD-08                                      | ARK-16       | APPROVED                     | Contract test                                         |
| Webhooks & integrations (P2)      | AR-062/065/068                | PD-02    | AD-16/17                                   | ARK-07       | OPEN                         | Design review                                         |
| Web SPA + design system           | AR-028/032–037, NFR-08        | PD-06    | AD-06/12; React/Vite/TS selected Phase 3.5 | ARK-11       | APPROVED stack               | Responsive + token snapshot tests                     |
| Modular monolith boundaries       | AR-027/030, NFR-01            | PD-02    | AD-01                                      | ARK-11       | APPROVED                     | CI boundary checks                                    |
| Portable artefact / deployment    | AR-003/081/082/095            | PD-04/05 | AD-07                                      | ARK-13/14    | APPROVED in principle        | Local portable boot test                              |
| Observability                     | AR-075/086/094                | PD-04    | AD-07                                      | —            | APPROVED                     | Correlation ID trace test                             |
| Backup & restore                  | AR-076                        | PD-04    | AD-25 (targets open)                       | ARK-15       | APPROVED behaviour           | Restore integrity test                                |
| Testing strategy                  | AR-080, NFR-01                | PD-08    | AD-15                                      | ARK-17       | APPROVED                     | CI gate across six categories                         |
| Security monitoring               | AR-077                        | PD-03    | AD-03                                      | ARK-01       | APPROVED                     | Alert test on denial threshold                        |
| Rate / quota governance           | AR-005/066                    | PD-02    | AD-15 (values open)                        | ARK-17       | APPROVED behaviour           | 429 + retry contract test                             |

---

| Internal scoped-decision model | AR-008/011/012/078, NFR-02 | PD-03 | AD-03/05 | ARK-07 | Approved correction | Decision integrity/expiry/scope test; no confused-deputy test |
| Transaction-scoped tenant context + safe pooling | AR-001/002, NFR-02 | PD-04 | AD-02/10 | ARK-19 | Approved correction | Context leak test across reused connections |
| Tenant-scoped integrity keys and composite uniqueness | AR-001/019/020 | PD-02 | AD-02/10 | ARK-02 | Approved correction | Cross-tenant FK/uniqueness negative test |
| Approval fingerprint + one-time token | AR-053/054/044 | PD-03 | AD-04/05 | ARK-07 | Approved correction | Fingerprint-change rejection + replay test |
| Outbox/inbox crash consistency | AR-038–045 | PD-07 | AD-04/09 | ARK-04/21 | Approved correction | Forced-crash reconciliation test |
| Durable audit vs operational telemetry separation | AR-073/075, NFR-05 | PD-04 | AD-03/07 | ARK-15 | Approved correction | Retention/access/integrity review |
| One release, two execution roles | AR-003/081/082 | PD-04/05 | AD-07 | ARK-13 | Approved correction | Version identity check across roles |

## Requirement coverage check

- All 12 Phase 0 §14 capabilities map to at least one capability row.
- All 8 NFRs map to verification rows: NFR-01 (testing), NFR-02 (gateway/tenant), NFR-03 (untrusted inputs), NFR-04 (secrets in deployment), NFR-05 (audit), NFR-06 (API contract), NFR-07 (budgets), NFR-08 (design tokens).
- Phase 3.5 final selections are recorded in `PHASE_3_5_TECHNOLOGY_DECISIONS.md`: PostgreSQL family, pg-boss transport, ATLAS workflow/agent runtime, React/Vite/TypeScript SPA, TypeScript/Express backend, REST/OpenAPI, OTel boundary, SQL-first migration approach. Temporal-class, Keycloak-class/managed IdP products and concrete model providers remain alternatives/deferred, not final selections.

---

## Phase 3.5 traceability closure

| Decision                                                | Phase 3.5 status      | Requirement/evidence trace                                            |
| ------------------------------------------------------- | --------------------- | --------------------------------------------------------------------- |
| PostgreSQL family                                       | APPROVED              | AD-10; AR-001/002/017–020/076/082; Phase 3.2 AD-23                    |
| pg-boss 12.40.0 initial transport                       | SELECTED              | AD-09; AR-038–045; Phase 3.2 AD-24, Phase 3.3 T1–T7, Phase 3.4 T5-A–F |
| BullMQ PG                                               | EVALUATED ALTERNATIVE | Same evidence; not selected                                           |
| ATLAS workflow/agent ownership                          | APPROVED              | AD-04/05/09/13; AR-038–060; blueprint §§7–8                           |
| React + Vite + TypeScript SPA                           | APPROVED              | AD-06/12; AR-028/032–037/088; NFR-08                                  |
| TypeScript/Express/REST/OpenAPI/OTel                    | APPROVED/SELECTED     | AD-01/08; AR-061/063/075/080; Express/OTel official docs              |
| SQL-first migration approach; pg-boss schema ownership  | APPROVED approach     | AR-023/085/076; AD-23; Flyway official docs; product open             |
| Search/FTS approach; no dedicated cache                 | SELECTED              | AR-026 P1; no dedicated-cache requirement                             |
| Secure replay defaults; Opportunity canonical           | APPROVED/CONFIRMED    | AD-04/05; AR-039/042/044/045/053; Phase 3.5 policy                    |
| AD-11 concrete IdP, AD-13 provider, AD-14/15/25 numbers | OPEN                  | Acceptance criteria/decision register in Phase 3.5 docs               |
