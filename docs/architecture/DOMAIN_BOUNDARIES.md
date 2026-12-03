# ATLAS — Domain Boundaries (Revision 2)

**Status:** Blueprint companion. AD-01 approved: one deployable unit, enforced boundaries, no premature microservices.
**Correction:** Data Foundation owns generic mechanisms; CRM/Work own business truth and behaviour.
**Diagram:** `diagrams/03-domain-boundaries.mmd`.

---

## 1. Boundary rules

1. **Business truth vs mechanism:** CRM & Sales own CRM entities, lifecycle and invariants; Work Management owns task/activity behaviour; Data Foundation owns only the generic substrate (metadata, persistence, associations, lists, repositories).
2. Data Foundation must not become a universal business-data module or generic EAV system owning all semantics.
3. No module accesses another module's repository; cross-module access uses public contracts guarded by the gateway.
4. Internal calls carry a propagated scoped decision or obtain a fresh one; in-process location grants no trust (§3).
5. Communication uses tenant-tagged events for reactions; consumers validate tenant and revalidate authorization at execution.
6. Storage is accessed only through Data Foundation contracts; agents and integrations have no raw access.

---

## 2. Module definitions

### Platform Core

- **Owns:** tenants, organisations, workspaces, users, teams, roles, memberships, principals; revocation.
- **May access:** governance events, configuration.
- **Must not access:** business records.
- **Interfaces:** `TenantContextResolver`, `MembershipService`, `PrincipalRegistry`, `InvitationService`.
- **Events:** `MembershipChanged`, `WorkspaceCreated`, `PrincipalRevoked`.
- **Requirements:** AR-001–016.

### Data Foundation — mechanisms only

- **Owns:** object/attribute metadata, record persistence mechanisms, associations, list/entry substrate, repository and query services, tenant-scoped integrity keys.
- **May access:** storage adapters, audit.
- **Must not access:** CRM lifecycle rules, task behaviour, business semantics of other modules.
- **Interfaces:** `RecordRepository`, `AssociationService`, `ListService`, `SchemaService`, `QueryService`.
- **Events:** `RecordCreated/Updated/Deleted`, `SchemaChanged` (mechanism events without business meaning).
- **Requirements:** AR-017–023, AR-073.

### CRM & Sales — business truth

- **Owns:** companies, contacts, leads, opportunities, pipelines; lifecycle, validation, invariants.
- **May access:** Data Foundation contracts, gateway, audit.
- **Must not access:** other modules' repositories or direct storage.
- **Interfaces:** `CompanyService`, `ContactService`, `LeadService`, `OpportunityService`, `PipelineService`.
- **Events:** `LeadQualified`, `OpportunityMoved`, `CompanyMerged`.
- **Requirements:** Phase 0 §14(5–7), AR-017–022.

### Work Management — business truth

- **Owns:** activities, tasks, assignment/completion behaviour.
- **May access:** Data Foundation contracts, gateway, notifications.
- **Must not access:** CRM internals or persistence mechanisms.
- **Interfaces:** `TaskService`, `ActivityService`.
- **Events:** `TaskCompleted`, `ActivityLogged`.
- **Requirements:** AR-024, §14(8).

### Workflow

- **Owns:** definitions, versions, instances, approvals, retries, durable state transitions, outbox/inbox coordination.
- **May access:** Data Foundation contracts, gateway, transport, audit.
- **Must not access:** agent internals or direct storage; transport must not mutate instance state directly.
- **Interfaces:** `WorkflowPort`, `ApprovalPort`, `WorkflowHistoryQuery`.
- **Events:** `WorkflowCompleted`, `WorkflowFailed`, `ApprovalRequested`, `ApprovalDecided`.
- **Requirements:** AR-038–048.

### Intelligence

- **Owns:** agent definitions/runs, orchestration, context, tools, provider adapters, approval fingerprints.
- **May access:** Data Foundation contracts, Workflow, gateway, audit, providers through adapters.
- **Must not access:** direct storage; ungoverned model calls; stale approvals.
- **Interfaces:** `AgentRegistry`, `AgentRunPort`, `ToolRegistry`, `ProviderAdapter`.
- **Events:** `AgentRunCompleted`, `AgentRunFailed`, `ApprovalRequired`.
- **Requirements:** AR-011/012, AR-049–060.

### Integration

- **Owns:** connectors, connection configs, future webhook subscriptions, notification delivery.
- **May access:** gateway, audit, Data Foundation contracts.
- **Must not access:** internal module state beyond contracts.
- **Interfaces:** `ConnectorRegistry`, `NotificationService`, `WebhookPort` (future).
- **Requirements:** AR-062/065/068.

### Governance

- **Owns:** audit, policy, quotas, security monitoring (not operational telemetry).
- **May access:** events from all modules via interfaces.
- **Must not access:** business repositories.
- **Interfaces:** `AuditSink`, `PolicyEngine`, `QuotaService`, `SecurityMonitor`.
- **Events:** `PolicyDenied`, `QuotaExceeded`.
- **Requirements:** AR-005, AR-073–080, NFR-01.

### Experience

- **Owns:** web SPA, design system, views, dashboards.
- **May access:** versioned REST API only.
- **Must not access:** server internals or business logic.
- **Requirements:** AR-028, AR-032–037, NFR-08.

---

## 3. Internal-call authorization (summary)

- A module is not trusted because it is in-process. Original principal is propagated via a **scoped decision** (principal ID, tenant/workspace, allowed operation, resource scope, purpose, expiry, correlation ID) or a fresh gateway decision is obtained.
- Gateway never calls business modules → no circular dependency. Delegation is narrow and attributed to the original principal → no confused deputy.
- Asynchronous work revalidates authorization at execution; revoked memberships invalidate queued/long-running operations.
- Workers receive only the permissions in the job's scoped decision; no ambient superuser (AR-078).

---

## 4. Future extraction triggers (evidence-based)

| Module          | Evidence for extraction                                                 | Requirement/risk      |
| --------------- | ----------------------------------------------------------------------- | --------------------- |
| Workflow        | Sustained worker contention; availability boundary; approval throughput | AR-038–045, ARK-04/06 |
| Intelligence    | Provider isolation/compliance; independent run scaling                  | AR-049–060, ARK-09/22 |
| Data Foundation | Measured analytics contention degrading writes                          | AR-020/026, ARK-03    |
| Integration     | Connector isolation/security; untrusted code                            | AR-065, ARK-07        |
| Experience      | Proven delivery-cadence coupling                                        | AR-028, ARK-11        |

No extraction without measured evidence and product-lead approval (AD-01).
