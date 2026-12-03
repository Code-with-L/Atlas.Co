# ATLAS Phase 2.2.1 — Architecture Review Remediation Report

**Date:** 01 Dec 2026
**Status:** Remediation complete; awaiting product-lead review. **No implementation, technology selection or scope change.**

---

## 1. Review findings and corrections

| #   | Finding                                                                                         | Correction made                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Module boundaries not clean enough; Data Foundation could become universal business-data module | Split **mechanisms vs business truth**: Data Foundation owns metadata/persistence/associations/list substrate only; CRM & Sales owns CRM entities, lifecycle, validation, invariants; Work Management owns task/activity behaviour. Explicit "must not access" columns in blueprint §4, component catalog and domain boundaries.                                                                                                                  |
| 2   | No precise internal-call authorization model                                                    | Added §6.2–6.4: original principal propagation, human/agent/integration/service identities, **scoped decision** (principal, tenant, operation, resource scope, purpose, expiry, correlation ID), narrow delegation, system-initiated operations with explicit principal, gateway never calls modules (no circular dependency), revalidation at async execution, worker privilege limits, confused-deputy prevention.                              |
| 3   | Tenant isolation needed stronger integrity and pooling precision                                | Added integrity layer: **tenant-scoped foreign keys and composite uniqueness** including tenant ID; no cross-tenant references by construction; privileged backup/maintenance must not silently filter/expose. Replaced "session pooling or per-transaction context" with **transaction-scoped context, deterministic init/cleanup, no trust in session state across reused connections**; compatible with unresolved DB choice.                  |
| 4   | Agent approvals not bound to exact action                                                       | Added operation fingerprint (principal, agent/tool ID + version, exact normalized parameters, target resource + version, tenant, auth context, expiry, status); **material change invalidates approval**; one-time execution token; replay protection; idempotency keys; ledger coordination via durable intent/outbox with crash reconciliation; no claim of atomic external side effect.                                                        |
| 5   | Workflow crash consistency incomplete                                                           | Added failure-boundary table: outbox for state+event commit, inbox dedupe for duplicate delivery, step-intent reconciliation for crash after side effect, one-time approval token, cancel_requested state with boundary checks, pinned definition versions for in-flight instances, retry with same idempotency key, dead-letter/manual replay, recovery from persisted state, and explicit limit that external idempotency cannot be guaranteed. |
| 6   | Two deployment descriptions                                                                     | Reconciled: **one versioned release, two execution roles** (application role and worker role) from the same build; not separate products or independently versioned artefacts. Diagrams 07/08 relabelled.                                                                                                                                                                                                                                         |
| 7a  | Requirement count wrong                                                                         | Corrected to **99 identifiers = 98 active + 1 superseded (AR-087)** in blueprint §0 and traceability header.                                                                                                                                                                                                                                                                                                                                      |
| 7b  | Tickets/invoices in typed core list                                                             | Clarified as **future extensibility examples**, not additions to the 12 approved first-release capabilities.                                                                                                                                                                                                                                                                                                                                      |
| 7c  | 403 exposed policy structure                                                                    | Replaced with **opaque correlation/reference ID**; detailed reasoning stays in protected audit records. Blueprint §6.5, §9, diagram 04, flows §1.                                                                                                                                                                                                                                                                                                 |
| 7d  | Revocation at execution time                                                                    | Added revalidation for queued jobs, long-running workflows and agent runs; revoked principals are denied and audited. Flows §8, blueprint §6.4, diagram 04.                                                                                                                                                                                                                                                                                       |
| 7e  | Audit vs telemetry conflated                                                                    | Separated **durable, tamper-resistant security audit** from operational logs/metrics/traces with distinct retention, access and integrity responsibilities. Blueprint §11, component catalog, flows §9.                                                                                                                                                                                                                                           |

## 2. Documents and diagrams affected

- `ATLAS_ARCHITECTURE_BLUEPRINT.md` (Revision 2 — rewritten)
- `ARCHITECTURE_COMPONENT_CATALOG.md` (ownership corrections)
- `DOMAIN_BOUNDARIES.md` (mechanism/truth split, internal-call model)
- `ARCHITECTURE_FLOWS.md` (new internal-call, approval-binding, revocation, outbox flows)
- `ARCHITECTURE_TRACEABILITY_MATRIX.md` (corrected count + 7 new capability rows)
- `ARCHITECTURE_RISKS_AND_TRADEOFFS.md` (ARK-19 treatment corrected)
- `PHASE_2_2_ARCHITECTURE_BLUEPRINT_REPORT.md` (marked superseded in part)
- `README.md` (status + report link)
- Diagrams: `02-logical-components.mmd`, `04-tenant-authz-flow.mmd`, `05-agent-execution-sequence.mmd`, `06-workflow-execution-sequence.mmd`, `07-saas-deployment.mmd`, `08-customer-controlled-deployment.mmd`

## 3. Issues not fully resolved

- **AD-23/24/26 remain open**: exact RLS performance behaviour, workflow engine cost/failure profile, and provider terms/residency/metering require targeted research before product locks. The blueprint designs around them with technology-neutral interfaces but does not resolve them.
- **Numeric values** (decision expiry, budgets, RPO/RTO, latency, coverage, quota thresholds) remain product decisions under AD-15; no values invented.
- Original Phase 0 file and AT-R01–24 original wording remain unavailable in the repository; no fabrication.
- Independent monday.com study absent (AD-27) — confirmed not blocking architecture.

## 4. Remaining architectural risks

Carried risks: ARK-01 (RLS bypass roles), ARK-02 (covert channels/integrity), ARK-03 (JSONB locks), ARK-04/21 (durability vs queue), ARK-07/08 (agent bypass/injection), ARK-13/14 (scope creep/premature lock), ARK-19 (context leakage), ARK-20 (owner bypass), ARK-22/23 (provider format/token cost). Blockers remain ARK-01, 04, 07, 08, 13. New mitigations (scoped decisions, fingerprint approvals, outbox/inbox, transaction-scoped context) reduce but do not eliminate them until validated in implementation tests.

## 5. Confirmation of scope

No application code, physical schema, migration, project scaffold, package installation, infrastructure provisioning, service configuration, technology selection, first-release capability expansion, desktop implementation or self-hosting implementation was introduced. AD-01–AD-08 qualifications preserved; Phase 1 requirements and product decisions unchanged.

## 6. Recommendation

**The architecture is ready for final product-lead approval as an architecture baseline**, subject to the same standing condition: AD-09–AD-13 remain recommended directions, and AD-23/24/26 must be resolved before any database, workflow engine or model-provider product is locked. No Phase 3 work should begin until that approval is explicit.
