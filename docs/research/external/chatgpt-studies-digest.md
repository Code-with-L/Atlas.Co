# External research input — ChatGPT competitor studies 03–07 + synthesis

**Provenance:** supplied by the product owner on 01 Dec 2026 as "this part of research from ChatGPT".
**Status:** **EXTERNAL / UNVERIFIED INPUT.** Do not treat as equivalent to the verified dossiers in `docs/research/company-studies/`. Claims tagged here need source verification before entering architecture decisions.
**Relationship to our library:** our own studies 01–06 already exist in `company-studies/`; this document covers ChatGPT's versions of studies 03–07 and its cross-company synthesis.

---

## Coverage received

| Study | Subject                 | Present in paste |
| ----- | ----------------------- | ---------------- |
| 03    | ServiceNow              | Yes              |
| 04    | HubSpot                 | Yes              |
| 05    | Attio                   | Yes              |
| 06    | Zoho                    | Yes              |
| 07    | monday.com              | Yes              |
| —     | Cross-company synthesis | Yes              |

Studies 01–02 (Salesforce, Microsoft) from this source were **not** included; the pasted register therefore starts at AT-R25.

---

## Key claims by study (digest)

### 03 ServiceNow

- Multi-instance, logically single-tenant commercial cloud; dedicated application layer and database per customer; shared underlying infrastructure; dedicated hardware option.
- Domain separation enables multiple logical tenants inside one instance.
- CMDB + CSDM as shared service/application data definitions.
- Flow Designer for business processes; business rules for transaction-time logic; reusable actions; IntegrationHub spokes.
- AI Agent Studio, agentic workflows, Orchestrator, purpose-specific tools, testing and execution records.
- AI security: ACLs, user identities, role masking, supervised execution, Guardian runtime protection, monitoring.
- Application scopes, update sets, application repository, pipeline-based deployment with review/approval.

### 04 HubSpot

- Smart CRM as shared foundation; Marketing/Sales/Service/Content/Data/Revenue hubs.
- Objects, records, properties, associations; activities as interaction history.
- Custom objects gated to Enterprise (claimed 10 object definitions, 1,000,000 custom object records).
- Progressive complexity: layered everyday / application / administration workspaces.
- Agent Hub workflows: HubSpot actions, AI actions, app actions; AI-generated workflow drafts require review.
- Breeze agents; per-feature permissions; developer platform (UI extensions, serverless functions, app objects/events, agent tools, MCP).
- Permissions layers: org, app, object, record, field, action, agent, tool.
- Published starting prices: Starter $20, Professional $50, Enterprise $75 per Core Seat/month; credits 3,000 / 5,000.

### 05 Attio

- Objects, attributes, records, lists; **object attributes vs list attributes** as process-specific context.
- **Views vs lists**: filtered views vs explicitly managed process lists; table and Kanban views.
- Workflow versioning: drafts, published versions, in-progress executions keep their original version, prior versions restorable.
- Workflows require explicit write access grants.
- "Agentic revenue" architecture (claimed announced Oct 2026): Universal Context → Orchestration → Ecosystem.
- SQL Engine (beta), Postgres-compatible live data endpoint (beta) — see verification note.
- Agent execution identity, traceable steps, pause and rerun; idempotency called out.
- REST API, App SDK, MCP; redesigned permissions (Feb 2026) with object/team/additive hierarchy.
- Trust Center: GCP, EU hosting, TLS 1.2/1.3, AES-256 GCM + envelope encryption, Cloud KMS, ISO 27001, multi-AZ; no other residency options at time of study.

### 06 Zoho

- Portfolio of specialised apps connected by Zoho One common operating layer (central org, identity, admin, billing).
- Zoho Directory: users, groups, departments, app assignment, SSO, MFA, policies, provisioning, audits.
- Creator + Deluge for customer-built apps; custom APIs exposed via Deluge with user scope.
- CRM workflow rules + Zoho Flow cross-app automation; triggers include events, schedule, webhook, URL/RSS, email; execution history, Auto Rerun.
- Zia Chat / Skills / Agents; Agent Studio; Agent Store (100+ agents, 60+ apps); CRM MCP servers.
- Regional data centres; Creator cloud/hybrid/on-prem — explicitly _not_ proof the whole suite is self-hostable.
- Pricing: Essentials $9/user/mo, Standard flexible $90/user/mo, Standard all-employee $37/employee/mo; free up to 3 users.

### 07 monday.com

- Hierarchy: workspaces → boards → groups → items/subitems → typed columns; dashboards, connected boards, views, GraphQL API.
- Multiple views over the same records: table, Kanban, timeline, calendar, Gantt, dashboards.
- Visual automations metered by actions; usage limits by tier.
- AI agents with triggers, skills, knowledge, pause/resume, multi-agent AI workflows; explicit automation-vs-agent distinction; MCP access.
- Apps framework, custom views/widgets, marketplace.
- Permissions: account, workspace, board, column, item assignment; enterprise roles with strictest-applicable precedence; SAML SSO, 2FA, SCIM, IP restrictions.
- AWS multi-AZ, DR in another region, optional EU (Frankfurt) hosting, 99.9% enterprise SLA.
- GraphQL complexity budgets, quarterly API releases, multiple parallel versions.
- Work Management pricing: Free 2 seats, Basic $9, Standard $12, Pro $19 per seat/month annually; Enterprise custom.

---

## Register proposed by this source

The paste defines **AT-R25 through AT-R100** across studies 03–07. AT-R01–AT-R24 were not included. The register is grouped by the source into 12 domains: organisation/tenancy, identity/access, business data, application platform, workspace, workflow, AI agents, integration, extension, governance, deployment/operations, commercial.

This register is **not canonical** until reconciled with our library. See `docs/research/reconciliation.md`.

---

## Source's own proposed next stage

The paste recommends: **ATLAS Phase 1 — Product Requirements and System Definition** — consolidate 100 preliminary requirements into a proper specification with unique IDs, no duplication, functional/non-functional requirements, priority, rationale, acceptance criteria, dependencies, security/reliability requirements, explicit first-release scope vs future, and unresolved decisions. Only then design architecture and evaluate the stack.

It also states that the first-release application set is "not yet locked" and proposes resolving that in Phase 1 — see reconciliation note: Phase 0 §14 already defines initial product scope.
