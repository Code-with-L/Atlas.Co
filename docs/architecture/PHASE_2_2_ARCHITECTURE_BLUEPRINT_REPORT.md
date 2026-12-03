# ATLAS Phase 2.2 — Architecture Blueprint Report

**Date:** 01 Dec 2026
**Status:** Superseded in part by `PHASE_2_2_1_REVIEW_REMEDIATION_REPORT.md` and blueprint Revision 2. **No implementation, stack selection or provisioning authorised.**

---

## 1. What architecture was designed

A technology-neutral blueprint for a modular monolith with nine bounded modules (Platform Core, Data Foundation, CRM & Sales, Work Management, Workflow, Intelligence, Integration, Governance, Experience), a single trust gateway through which every user, agent, integration and internal service action passes, typed core data with bounded flexible fields and multi-layer tenant isolation, an agent platform with managed identities/tools/execution ledger, a durable workflow abstraction, a versioned REST boundary, and one portable artefact for SaaS now and customer-controlled deployment later.

Deliverables: `ATLAS_ARCHITECTURE_BLUEPRINT.md`, `ARCHITECTURE_COMPONENT_CATALOG.md`, `DOMAIN_BOUNDARIES.md`, `ARCHITECTURE_FLOWS.md`, `ARCHITECTURE_TRACEABILITY_MATRIX.md`, eight Mermaid diagrams in `diagrams/`, and this report.

## 2. Satisfaction of requirements and decisions

- All 12 Phase 0 §14 capabilities are mapped in the blueprint §0 and traceability matrix.
- All 98 active AR requirements and 8 NFRs map to at least one architectural capability and a verification method.
- AD-01–AD-08 qualifications are preserved: no technology was converted into a lock. AD-02 does not select PostgreSQL; AD-04 does not select Temporal; AD-06 does not select React; AD-07 does not implement self-hosting in first release.
- Web-first is explicit; desktop is a future client reusing APIs (AR-037/088).
- Agent actions cannot bypass the gateway; workflow durability is not attributed to a queue alone; tenant isolation is addressed across UI, API, jobs, agents, integrations and events.

## 3. Architectural dependencies resolved

AD-23 (RLS performance/covert channels) blocks AD-10 database lock but not architecture shape — designed with RLS as optional second boundary. AD-24 (workflow engine cost/failure modes) blocks engine lock but not durable semantics — designed behind `WorkflowPort`. AD-26 (provider terms/residency/metering) blocks provider lock but not adapter architecture — designed with normalized tool schemas and ATLAS-owned orchestration. None was guessed; register definitions were used verbatim.

## 4. Remains unresolved

Technology products (AD-09/10/11/12/13); numeric budgets, RPO/RTO, latency and coverage targets (AD-15); exact dashboard metrics (AD-14); deferred interfaces (AD-16–22); RPO/RTO tooling (AD-25); independent monday.com study (AD-27); search freshness contract (AD-28). Original Phase 0 file and AT-R01–24 wording remain unavailable from the repository; no fabrication attempted.

## 5. Recommendations needing product-lead approval

AD-09 engine direction (queue + ATLAS state machine behind abstraction), AD-10 final database after AD-23, AD-11 IdP product, AD-12 frontend framework, AD-13 provider/runtime after AD-26, and any numeric values chosen under AD-15. AD-01–08 are already approved as principles.

## 6. Technology decisions for a later phase

Database product, workflow engine product, identity provider product, frontend framework and state-management approach, model provider(s), search implementation, orchestration platform, desktop shell technology, and self-hosted packaging/licensing. None is selected here.

## 7. Contradictions and risks discovered

No contradiction between approved PD decisions and AD-01–08 rulings. Missing historical source material recorded rather than fabricated. Risks carried forward: ARK-01 (RLS bypass roles), ARK-02 (covert channels), ARK-03 (JSONB locks), ARK-04/21 (durability/queue conflation), ARK-07/08 (agent bypass/injection), ARK-13/14 (scope creep/premature lock), ARK-19 (pooling breaks session context), ARK-20 (owner bypass), ARK-22/23 (provider format/token cost). Blockers remain ARK-01, 04, 07, 08, 13.

## 8. Ready for product-lead review?

**Yes.** The blueprint is coherent, evidence-backed, requirement-traced and consistent with all approved product and architecture decisions. It is **not** ready for implementation: technology decisions require product-lead approval and the AD-23/24/26 research must be completed before product locks. Stopping here as instructed.
