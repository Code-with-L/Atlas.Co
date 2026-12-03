# ATLAS Architecture Library

**Current phase:** Phase 3.5 - Technology decision closure complete. PostgreSQL family approved; **pg-boss selected** as initial workflow transport; BullMQ PG evaluated alternative. READY WITH EXPLICIT CONDITIONS for Phase 4 preparation only. No implementation authorised.

## Authoritative documents

- Product decisions: [`../product/PRODUCT_DECISIONS.md`](../product/PRODUCT_DECISIONS.md)
- Requirements baseline: [`../product/PHASE_1_REQUIREMENTS.md`](../product/PHASE_1_REQUIREMENTS.md)
- Requirement traceability: [`../product/REQUIREMENT_TRACEABILITY_MATRIX.md`](../product/REQUIREMENT_TRACEABILITY_MATRIX.md)

## Phase 2 / 2.1 — discovery and validation

- [Phase 2 Architecture Discovery](PHASE_2_ARCHITECTURE_DISCOVERY.md)
- [Architecture Options Comparison](ARCHITECTURE_OPTIONS_COMPARISON.md)
- [Architecture Decisions Register (AD-01–28)](ARCHITECTURE_DECISIONS_REGISTER.md) — authoritative decision status
- [Architecture Risks and Trade-offs](ARCHITECTURE_RISKS_AND_TRADEOFFS.md)
- [Phase 2.1 Decision Validation Report](PHASE_2_1_DECISION_VALIDATION_REPORT.md)
- [Phase 2 Technology Research](../research/PHASE_2_TECHNOLOGY_RESEARCH.md)
- Decision dossiers: [AD-09](decisions/AD-09_WORKFLOW_ENGINE.md) · [AD-10](decisions/AD-10_DATABASE_PRODUCT.md) · [AD-11](decisions/AD-11_IDENTITY_PROVIDER.md) · [AD-12](decisions/AD-12_FRONTEND_FRAMEWORK.md) · [AD-13](decisions/AD-13_AI_PROVIDERS_RUNTIME.md)

## Phase 2.2 — architecture blueprint

- [ATLAS Architecture Blueprint](ATLAS_ARCHITECTURE_BLUEPRINT.md)
- [Architecture Component Catalog](ARCHITECTURE_COMPONENT_CATALOG.md)
- [Domain Boundaries](DOMAIN_BOUNDARIES.md)
- [Architecture Flows](ARCHITECTURE_FLOWS.md)
- [Architecture Traceability Matrix](ARCHITECTURE_TRACEABILITY_MATRIX.md)
- [Phase 2.2 Blueprint Report](PHASE_2_2_ARCHITECTURE_BLUEPRINT_REPORT.md)
- [Phase 2.2.1 Review Remediation Report](PHASE_2_2_1_REVIEW_REMEDIATION_REPORT.md)

## Phase 3 — technology evaluation

- [Phase 3 Technology Evaluation](PHASE_3_TECHNOLOGY_EVALUATION.md)
- [Database Evaluation](DATABASE_EVALUATION.md)
- [Workflow Engine Evaluation](WORKFLOW_ENGINE_EVALUATION.md)
- [Identity Provider Evaluation](IDENTITY_PROVIDER_EVALUATION.md)
- [Frontend Evaluation](FRONTEND_EVALUATION.md)
- [AI Provider and Runtime Evaluation](AI_PROVIDER_AND_RUNTIME_EVALUATION.md)
- [Technology Decision Matrix](TECHNOLOGY_DECISION_MATRIX.md)
- [Phase 3 Recommendations and Open Decisions](PHASE_3_RECOMMENDATIONS_AND_OPEN_DECISIONS.md)
- [Phase 3.1 Evidence Remediation Report](PHASE_3_1_EVIDENCE_REMEDIATION_REPORT.md)

## Phase 3.3 — reliability completion

- [Validation Plan](validation/phase3_3/PHASE_3_3_VALIDATION_PLAN.md)
- [RLS 501-Row Finding](validation/phase3_3/RLS_501_ROW_FINDING.md)
- [pg-boss Reliability Results](validation/phase3_3/PGBOSS_RELIABILITY_RESULTS.md)
- [BullMQ PostgreSQL Reliability Results](validation/phase3_3/BULLMQ_POSTGRES_RELIABILITY_RESULTS.md)
- [Workflow Transport Comparison](validation/phase3_3/WORKFLOW_TRANSPORT_COMPARISON.md)
- [Phase 3.3 Final Report](validation/phase3_3/PHASE_3_3_FINAL_REPORT.md)
- [Phase 3 Open Decisions](PHASE_3_OPEN_DECISIONS.md)

## Phase 3.4 - database restart recovery

- [Validation Plan](validation/phase3_4/PHASE_3_4_VALIDATION_PLAN.md)
- [pg-boss T5 Restart Recovery](validation/phase3_4/T5_PGBOSS_RESTART_RECOVERY.md)
- [BullMQ PostgreSQL T5 Restart Recovery](validation/phase3_4/T5_BULLMQ_POSTGRES_RESTART_RECOVERY.md)
- [T5 Workflow Transport Comparison](validation/phase3_4/T5_WORKFLOW_TRANSPORT_COMPARISON.md)
- [Phase 3.4 Final Report](validation/phase3_4/PHASE_3_4_FINAL_REPORT.md)
- [Phase 3 Open Decisions](PHASE_3_OPEN_DECISIONS.md)
- Raw validation evidence: `validation/phase3_4/`

## Phase 3.5 — technology decision closure

- [Technology Decisions](PHASE_3_5_TECHNOLOGY_DECISIONS.md)
- [Initial Technology Stack](INITIAL_TECHNOLOGY_STACK.md)
- [Implementation Readiness Assessment](IMPLEMENTATION_READINESS_ASSESSMENT.md)
- [Phase 3.5 Final Report](PHASE_3_5_FINAL_REPORT.md)
- [Technology Decision Matrix](TECHNOLOGY_DECISION_MATRIX.md)
- [Phase 3 Open Decisions (Revision 5)](PHASE_3_OPEN_DECISIONS.md)
- [Architecture Traceability Matrix](ARCHITECTURE_TRACEABILITY_MATRIX.md)

## Diagrams

| #   | Diagram                               | File                                                                                             |
| --- | ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1   | System context                        | [diagrams/01-system-context.mmd](diagrams/01-system-context.mmd)                                 |
| 2   | Logical components                    | [diagrams/02-logical-components.mmd](diagrams/02-logical-components.mmd)                         |
| 3   | Domain boundaries                     | [diagrams/03-domain-boundaries.mmd](diagrams/03-domain-boundaries.mmd)                           |
| 4   | Tenant and authorization flow         | [diagrams/04-tenant-authz-flow.mmd](diagrams/04-tenant-authz-flow.mmd)                           |
| 5   | Agent execution sequence              | [diagrams/05-agent-execution-sequence.mmd](diagrams/05-agent-execution-sequence.mmd)             |
| 6   | Workflow execution sequence           | [diagrams/06-workflow-execution-sequence.mmd](diagrams/06-workflow-execution-sequence.mmd)       |
| 7   | SaaS deployment                       | [diagrams/07-saas-deployment.mmd](diagrams/07-saas-deployment.mmd)                               |
| 8   | Future customer-controlled deployment | [diagrams/08-customer-controlled-deployment.mmd](diagrams/08-customer-controlled-deployment.mmd) |

## Status rule

Approved architectural principles (AD-01–08) are not technology selections. Phase 3.5 closes database (PostgreSQL), workflow transport (pg-boss), backend/frontend/API/observability and ATLAS-owned workflow/agent boundaries. Concrete IdP/model-provider products, support libraries, migration runner product and AD-15 numeric values remain explicit open decisions. No application code, schema, scaffold, package or infrastructure work is authorised.
