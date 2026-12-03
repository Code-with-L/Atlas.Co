# ATLAS — Architecture Component Catalog (Revision 2)

**Status:** Blueprint companion. Technology-neutral. No implementation authorised.
**Correction:** business truth and persistence mechanisms are separated; Data Foundation is not a universal business-data module.

---

## Presentation

### Web SPA (Experience module)

- **Responsibility:** render workspaces, records, pipelines, dashboards, admin surfaces, approval UI.
- **Owns:** UI state, view configuration, client formatting.
- **Requires:** versioned REST contract, design tokens, auth session.
- **Must not:** call internal module interfaces, hold business rules, persist authoritative data.
- **Requirements:** AR-028, AR-032–037, NFR-08. **AD:** AD-06.

## Boundary

### Versioned REST API

- **Responsibility:** external boundary; request context resolution; errors; pagination; idempotency keys.
- **Owns:** `/v1` contract, OpenAPI documentation.
- **Requires:** gateway decision for every request; returns only an opaque reference on denial.
- **Must not:** bypass gateway or expose internal module APIs or policy structure.
- **Requirements:** AR-061, AR-063, AR-015, NFR-06. **AD:** AD-08.

### Trust gateway

- **Responsibility:** identity verification, principal resolution, tenant/workspace context, authorization with explicit deny, **issuance and validation of scoped decisions for internal calls**, audit of decisions.
- **Owns:** policy decision records, deny semantics, scoped decision contract.
- **Requires:** IdP validation, policy data, audit sink. **Never calls business modules** (no circular dependency).
- **Must not:** be bypassed by users, agents, integrations, internal calls or workers.
- **Requirements:** AR-008–012, AR-050, AR-053–056, AR-063, NFR-02/03. **AD:** AD-03. **Risks:** ARK-01/07/08/20.

## Platform core

### Identity & access

- **Responsibility:** users, organisations, workspaces, teams, roles, invitations, service/agent/integration principals; revalidation at execution time.
- **Owns:** membership graph and role assignments.
- **Requires:** external IdP for human authentication; gateway for policy.
- **Must not:** become a custom IAM; own business records.
- **Requirements:** AR-007/013–016/011. **AD:** AD-11 (product open).

## Data foundation (mechanisms, not business semantics)

### Business data foundation

- **Responsibility:** object/attribute metadata, record persistence mechanisms, associations, list/entry substrate, repository and query services.
- **Owns:** schema metadata and persistence — **not** CRM lifecycle or task behaviour.
- **Requires:** storage adapters, audit sink, gateway authorization, tenant-scoped integrity keys.
- **Must not:** become a universal EAV business module; own business rules of CRM/Work; expose raw tables.
- **Requirements:** AR-017–023, AR-073. **AD:** AD-02. **Risks:** ARK-02/03/19.

## Business modules (business truth)

### CRM & Sales

- **Responsibility:** **business truth** for companies, contacts, leads, opportunities, pipelines — lifecycle rules, validations, invariants.
- **Owns:** CRM entity behaviour.
- **Requires:** Data Foundation contracts, gateway, audit.
- **Must not:** own persistence mechanisms or read other modules' repositories.
- **Requirements:** Phase 0 §14(5–7), AR-017–022. **AD:** AD-01.

### Work management

- **Responsibility:** **business truth** for activities and tasks — assignment, completion behaviour.
- **Owns:** task/activity behaviour.
- **Requires:** Data Foundation contracts, gateway, notifications.
- **Must not:** own persistence or CRM internals.
- **Requirements:** AR-024, §14(8).

### Dashboard & reporting

- **Responsibility:** views of pipeline, tasks, recent activity, agent/workflow outcomes. Exact metrics are a product decision (AD-14).
- **Owns:** view definitions, not source data.
- **Requires:** shared query layer, gateway.

## Intelligence

### Workflow engine

- **Responsibility:** definitions/versions, instances, approvals, retries, history, **durable state transitions and crash reconciliation**.
- **Owns:** durable instance state; outbox/inbox coordination as architectural patterns.
- **Requires:** transport abstraction, gateway, audit.
- **Must not:** be reduced to a job queue; let transport mutate instance state directly.
- **Requirements:** AR-038–048. **AD:** AD-04/09. **Risks:** ARK-04/21.

### Agent platform

- **Responsibility:** agent registry, lifecycle, orchestration, context assembly, budgets, **approval fingerprint binding**, traces.
- **Owns:** agent definitions and run records.
- **Requires:** gateway, Data Foundation contracts, Workflow, tool registry, adapters.
- **Must not:** let the model authorize actions; access storage directly; reuse stale approvals.
- **Requirements:** AR-049–058. **AD:** AD-05/13. **Risks:** ARK-07/08/09/22/23.

### Tool registry and execution gateway

- **Responsibility:** purpose-specific tools with risk tier, permission scope, input schema; execute via operation layer with idempotency keys and one-time approval tokens.
- **Owns:** tool contracts and versioning.
- **Requires:** gateway authorization per call; ledger coordination.
- **Requirements:** AR-012/052/063.

### Model provider adapters

- **Responsibility:** normalize provider tool schemas and turn formats; isolate provider behaviour; retry/fallback.
- **Owns:** adapter contract. **Must not:** embed a provider in core.
- **Requirements:** AR-060. **AD:** AD-13.

## Cross-cutting

### Integration layer

- **Responsibility:** connectors, future webhooks, notification delivery; scoped credentials.
- **Owns:** connection configs and execution records.
- **Requires:** gateway, audit. **Must not:** access internal module state beyond contracts.
- **Requirements:** AR-062/065/068.

### Audit & execution history

- **Responsibility:** **durable, tamper-resistant security audit** plus workflow/agent execution records; protected access and distinct retention.
- **Owns:** evidence. **Must not:** allow update/delete via API.
- **Requirements:** AR-073/045/054. **Risks:** ARK-15.

### Observability & operations

- **Responsibility:** **operational** logs, traces, metrics, health — diagnostic only; not a substitute for audit.
- **Owns:** telemetry pipeline (vendor-agnostic).
- **Requirements:** AR-075/086/094.

### Background execution & scheduling

- **Responsibility:** async jobs, scheduled workflows, agent triggers with tenant envelope and execution-time revalidation.
- **Owns:** schedules and job envelopes.
- **Requires:** gateway, transport, audit; no ambient elevated privilege.
- **Requirements:** AR-040/086.

### Storage adapters

- **Responsibility:** interfaces for relational store, durable transport, blob, secrets — no product selection.
- **Owns:** configuration adapters.
- **Requirements:** AR-003/082, AD-02/07. **Risks:** ARK-19/20.
