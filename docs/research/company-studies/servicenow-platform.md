# ServiceNow — Workflow Engine, Automation and Agent Governance

**Study 3 of 7 · ATLAS Research Library**
**Date:** 01 December 2026
**Purpose:** Understand how enterprise orchestration and governed AI agents execute real work.
**Evidence legend:** `[DOC]` vendor documentation · `[SRC]` credible third-party engineering source · `[INF]` our inference · `[ATLAS]` our recommendation (not yet approved)

> Research note: ServiceNow's documentation site is a JavaScript application that returns no readable content to fetchers. This study uses ServiceNow's **official markdown documentation repository** (published for LLM consumption) as the primary source, plus the official site where readable.

---

## 0. Executive summary

ServiceNow is the strongest benchmark for **workflow execution and agent governance**.

Three findings matter most:

1. **Isolation is physical by default.** Each customer normally gets a dedicated instance — its own application nodes, database and configuration — rather than one shared schema with a tenant column. Within a service-provider instance, logical multitenancy is provided by **domain separation**, but some global properties and the table schema cannot be separated per tenant. `[DOC]` + `[SRC]`

2. **The workflow engine is a real execution system.** A trigger creates an **event queue entry**; a scheduler starts the flow in the background; the engine builds a **process plan** with just-in-time compilation and caching; execution state is persisted in a **context record** with explicit outcome states (Complete, In Progress, Waiting, Canceled, Error). Recursion is actively prevented, and quotas cap runtime. `[DOC]`

3. **Agent governance is a product, not a checklist.** Control Tower inventories managed and unmanaged AI assets, tracks lifecycle, approvals, risk/compliance, value and adoption, and can govern agents across multiple instances. AI Agent Studio uses ACLs, user identities and role filtering, with **Deny-Unless** ACLs available at the platform level. `[DOC]`

For ATLAS: copy the **execution semantics** (durable contexts, JIT plans, quiescing, quotas, recursion guards), the **tool-level authorization model**, and the **AI asset inventory**. Avoid the instance-proliferation burden and the "flow designer is effectively admin" trap. `[INF]` + `[ATLAS]`

---

## 1. Platform shape and isolation model

### 1.1 Multi-instance by default

ServiceNow's normal delivery model is a **multi-instance cloud**: each customer has a dedicated instance with its own application logic, database process and configuration, reachable at a unique URL. Production, development and test are separate instances. `[SRC]` — ServiceNow's own advanced-availability material is cited by practitioners for "separate application nodes and database processes for each customer".

Consequences documented by practitioners: true data separation, independent upgrade schedules, independent restores, and containment of noisy-neighbour effects within the customer's own instance. `[SRC]`

> **[INF]** This is the opposite end of the spectrum from Salesforce's shared-schema multitenancy. It trades operational efficiency and upgrade uniformity for isolation and deep customisability.

### 1.2 Domain separation: logical multitenancy inside one instance

ServiceNow's own documentation calls domain separation the **"ServiceNow multitenant platform architecture"**: within a single instance you can segregate application **data, UI and business logic** into logical domains. `[DOC]`

What it provides: `[DOC]`

- **Data separation** — tenants see only data they have permission to see; integration accounts see only their permitted domains.
- **UI separation** — tenant-specific views, lists, labels, menus, forms and dashboards.
- **Business logic separation** — tenant-specific notifications, business rules, client scripts and UI policies.
- **Hierarchical modelling** — parent tenants can access child resources; business logic flows down and can be overridden; data rises up.
- **Cross-tenant intelligence** — data, metadata, logic and processing context are handled automatically for tenants with access to additional tenant data.

Critical limitations stated in the docs: `[DOC]`

- Some global standards and properties — **system properties and table schema** — cannot be separated per tenant.
- Domain separation "adds considerable overhead to the management of an instance."
- Users have no access to parent, peer or other-branch domains by default.

Single-tenant vs multi-tenant instance trade-off, per ServiceNow: a single-tenant instance has higher upfront and administrative cost but more freedom to remodel; a multiple-tenant instance centralises administration and lowers cost, with the instance owner controlling upgrades. `[DOC]`

> **[INF]** This is a useful middle ground for ATLAS's hybrid deployment commitment: one deployment can serve multiple logical organisations, but global schema/configuration must be explicitly identified as shared. `[ATLAS]`

---

## 2. Everything is a record

ServiceNow stores configuration as rows in its own database: tables, fields, business rules, flows, roles, users and even table definitions are records. Changes take effect without a separate deployment step in the running instance. `[SRC]`

Configuration moves between instances through **update sets**; application development uses **application scopes** with explicit access controls on what one application may expose to another; **ReleaseOps** provides scheduled and on-demand releases containing deployment requests to target instances. `[DOC]`

**Collision avoidance** in Workflow Studio prevents two developers in different update sets from editing the same object; the second user is warned and opens read-only. It requires both users to be in the same non-global application scope and the application to be linked to source control. `[DOC]`

> **[ATLAS]** Configuration-as-data is powerful, but it needs the same discipline as code: scopes, ownership, collision detection, source-control linkage and promotion gates. This reinforces the Microsoft finding. `[ATLAS]`

---

## 3. The workflow engine — the most valuable primary source

ServiceNow's Workflow Studio architecture documentation gives a precise execution model. `[DOC]`

### 3.1 Flow processing sequence

1. When trigger conditions occur **or an API directly calls the flow**, the system creates an **event queue entry**.
2. A **scheduler** processes the event and starts the flow **in the background**.
3. The system builds a **process plan** from the flow.
4. The system runs the plan using the triggering record.
5. Execution details are stored in a **context record**.

Triggers are **record-based** (after create/update/delete), **schedule-based**, or **application-based** (added when the associated application is activated). Synchronous business rules typically run **before** a triggered flow. `[DOC]`

**The queue matters:** the scheduler works through events in order, and depending on queue load a flow may not start immediately — designers should expect lag. `[DOC]`

### 3.2 Process plans

A process plan contains the sequence of published actions/subflows, input values for each, the action steps, and data from the trigger or subflow output. Workflow Studio uses **just-in-time compilation**: it checks for changes to flows, subflows and actions; if nothing changed it uses a cached plan, otherwise it builds a new one. `[DOC]`

This has a deliberate consequence: moving a published action to a target instance means every flow using it picks up the new version automatically on next execution. But changing the **inputs or outputs** of a subflow/action used by an activated flow can break the next trigger; running flows are unaffected because they use the compiled plan. `[DOC]`

### 3.3 Context records and states

Each run creates a context record containing outcome state, runtime duration, log messages, and configuration/runtime values. Outcome states: `[DOC]`

| State       | Meaning                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| Complete    | Successful                                                                                                       |
| In Progress | Running; a transaction quota rule prevents flows exceeding one hour by default                                   |
| Waiting     | Waiting for an event, approval or record state — the flow is **quiesced and serialized into the context record** |
| Canceled    | Cancelled by a user                                                                                              |
| Error       | Stopped due to an error or quota                                                                                 |

A flow execution context runs in a **single thread**; separate contexts are possible via dynamic flows at higher resource cost. `[DOC]`

### 3.4 Lifecycle and safety

- Flows/subflows move **Modified → Draft → Published**, with a separate **Active** flag. Activating a flow enables its trigger and produces the process plan. Deactivating stops new runs; running flows continue. `[DOC]`
- Actions are **Draft** or **Published**; only published actions run in active flows. Any change to an active flow or published action returns it to draft. `[DOC]`
- **Default limit: 50 actions per flow** (configurable, with a performance warning). `[DOC]`
- **Direct recursion is ignored** (an action calling its own flow, or producing a result matching its own trigger). **Indirect recursion** is capped at **3 runs** by default. `[DOC]`
- Flows run **as the user specified in flow properties** and within the flow's application scope. `[DOC]`

### 3.5 The security trap

ServiceNow warns that directly granting the `flow_designer` role is **equivalent to granting admin**, because Workflow Studio can run flows as the **System user**, which has access to all tables and all database operations. The recommended alternative is delegated development through an application with controlled permissions. `[DOC]`

> **[ATLAS]** This is a direct warning for Phase 5. The workflow engine must never offer a hidden superuser execution path. Automations should run under an explicit principal with scoped permissions, and that principal must be visible in the audit trail. `[ATLAS]`

---

## 4. AI: Studio, Orchestrator and Control Tower

### 4.1 AI assets

ServiceNow defines three cooperating AI asset types: `[DOC]`

- **Generative AI skills** — predefined capabilities (summaries, resolution notes, etc.).
- **AI agents** — software that understands goals, makes decisions and takes actions without approving every step.
- **Agentic workflows** — a structured sequence of tasks executed by one or more agents with minimal human intervention.

Licensing tiers are **Foundation** (insights), **Advanced** (productivity), **Prime** (autonomous operation and authoring). Some skills, agents and workflows are **on by default**. `[DOC]`

### 4.2 AI Agent Studio and tools

AI Agent Studio is the central place to create, configure and test agents and agentic workflows. Tools available to an agent include: `[DOC]`

- **Flow actions** — reusable no-code operations.
- **Subflows** — reusable multi-step sequences.
- **Knowledge graph** — structured and unstructured record data.
- **Catalog items** and **Virtual Agent topics** for conversational input.
- **File retrieval** for specialised knowledge.
- **MCP Client** — connect to externally hosted MCP tools; MCP Server Console governs ingress traffic; servers can authenticate with **OAuth 2.1** or API key.
- **External AI agents** via A2A-style integration, so third-party agents can act as primary agents.

An **agentic workflow** uses the **AI Agent Orchestrator** to coordinate multiple specialised agents, delegate subtasks and manage inter-agent communication. During creation an LLM suggests the general prompt and candidate agents based on the description; duplicate-solution detection can point to an existing asset. `[DOC]`

### 4.3 Agent security

Access control in AI Agent Studio comprises **ACLs, user identities and role filtering** at the agentic-workflow, agent and tool levels. `[DOC]`

- ACLs determine **which users may invoke** an agent/workflow; they do **not** determine what the agent can access once invoked — that depends on the invoking user's or configured identity's permissions. `[DOC]`
- Studio ACLs are role-based **Allow-If**: any matching role grants access, and one Allow-If ACL cannot override another. `[DOC]`
- **Deny-Unless** ACLs grant access only when all conditions are met and **cannot be overridden** by other ACLs — but these are configured in the platform `sys_security_acl` table, **not in AI Agent Studio**. `[DOC]`
- ACL options: any authenticated user, users with specified roles (default), or public/guest (use sparingly). `[DOC]`
- Each agent ships with default user/data roles; if an agent misbehaves it may be a missing user or data role. `[DOC]`
- Updates/comments made by an agent appear as the **AI agent**, not the initiating user. `[DOC]`
- An **Access Analyzer** helps diagnose tool failures caused by access denial. `[DOC]`

> **[INF]** ServiceNow does have a real deny primitive at the platform level, unlike Salesforce and Microsoft's cumulative core models — but it is outside the agent authoring UI, which recreates the governance gap in practice.

### 4.4 Control Tower

The current product is branded **Super Intelligence Control Tower** (the older Control Tower workspace is documented as legacy). Its purpose: visibility into the AI footprint, lifecycle management, risk/compliance governance, and measurement of business impact. `[DOC]`

Documented areas include: `[DOC]`

- **Discover / inventory** — managed and unmanaged AI assets: models, prompts, datasets, agents, systems; asset lifecycle and offboarding requests.
- **Observe / analyse** — health, analytics and interdependency views.
- **Govern** — approvals, automation rules, controls, risk/compliance tasks, security/privacy tab, AI steward and product-owner personas with different visibility.
- **Secure** — configuration of third-party LLMs and data routing; data privacy can mask sensitive fields and control what is shared with third-party models.
- **Measure** — value, adoption and engagement.

**Multi-instance management:** a prod "manager" instance can manage other prod and sub-prod instances, with **centralised** (one manager for all) or **distributed** (groups of instances) configuration; asset states, rules and policies are controlled by the manager. `[DOC]`

**Data handling caveat:** ServiceNow documents that AI features transfer inputs, outputs and edits to a centralised ServiceNow environment, potentially in another region and potentially to a third-party cloud provider; customers can opt out of future data collection. `[DOC]`

> **[ATLAS]** Build an **AI asset inventory** from day one: every agent, tool, prompt, model, dataset and external connection as a first-class governed record with owner, lifecycle state, permission scope and cost/usage metrics. Include managed _and_ unmanaged assets. Make deny-capable policy configuration part of the authoring experience, not a hidden admin table. `[ATLAS]`

---

## 5. Cross-study comparison (three subjects)

| Dimension           | Salesforce                              | Microsoft                                        | ServiceNow                                                                       |
| ------------------- | --------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------- |
| Isolation model     | Shared schema, OrgID partitioning       | Environment + typed Dataverse                    | Instance per customer; domain separation inside an instance                      |
| Configuration       | Metadata kernel (UDD)                   | Solutions (managed/unmanaged)                    | Records in DB, update sets, application scopes                                   |
| Workflow execution  | Flow + Platform Events, governor limits | Power Automate, async service, connectors        | Event queue → scheduler → JIT process plan → durable context                     |
| Execution identity  | User context / system context risks     | End-user vs maker credentials                    | Flow runs as configured user; System-user privilege trap                         |
| Agent runtime       | Atlas Reasoning Engine + Trust Layer    | Copilot Studio + Agent 365                       | AI Agent Orchestrator + agentic workflows                                        |
| Agent authorization | Inherits platform permissions           | Entra identities, DLP, maker-credential controls | ACLs + identities + role filtering; Deny-Unless in platform table                |
| Governance          | Deployment checks, limits               | DLP, managed environments, pipelines             | Control Tower, lifecycle, approvals, multi-instance manager                      |
| Signature weakness  | Universal storage complexity, lock-in   | Sprawl and admin burden                          | Instance overhead, global properties can't be per-tenant, hidden privilege paths |

`[INF]` — synthesis.

---

## 6. Opportunities for ATLAS

| ServiceNow characteristic                                 | ATLAS opportunity                                                                     |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Instance-per-customer isolation                           | Offer isolation tiers: logical tenant by default, dedicated deployment for enterprise |
| Global properties/schema cannot be domain-separated       | Explicitly classify shared vs tenant-scoped configuration in the metadata model       |
| Durable context records with quiescing                    | First-class workflow instance state; pause/resume without losing execution history    |
| JIT process plans with caching and automatic republishing | Versioned workflow definitions with atomicactivation and automatic dependency refresh |
| Recursion guards and quotas                               | Built-in loop detection, per-workflow budgets and visible consumption                 |
| `flow_designer` ≈ admin                                   | No hidden superuser execution path; explicit scoped execution principal               |
| Deny-Unless hidden outside agent studio                   | Deny-capable policies available in the normal authoring experience                    |
| AI asset inventory and Control Tower                      | Governed AI asset registry built into the platform, not a separate product            |
| External agents via MCP/A2A                               | Open tool/agent interoperability with explicit ingress governance                     |
| AI data processed centrally by vendor                     | Self-hosted parity and explicit data-routing controls                                 |

---

## 7. Requirements carried into Phase 1

New or reinforced from this study:

1. **Isolation tiers** — logical tenants by default, with a supported path to dedicated deployment; classify every configuration item as shared or tenant-scoped.
2. **Durable workflow execution** — event queue, background scheduler, versioned compiled plan, persisted context with explicit states, quiesce/resume, and complete run history.
3. **Activation model** — draft/published/active states, atomic activation, dependency-aware refresh, collision detection and source-control linkage.
4. **Built-in safety** — action limits, runtime quotas, direct-recursion rejection and indirect-recursion caps, with visible budgets.
5. **Explicit execution identity** — workflows and agents run under a named, scoped principal; no implicit System-user path; privileged automation requires elevated approval.
6. **Deny-capable authorization** in the normal policy/authoring surface, with explainable evaluation.
7. **AI asset registry** covering agents, tools, prompts, models, datasets and external connections, including owned/unowned assets, lifecycle, approvals, risk and usage.
8. **Open interoperability** — tool/agent protocols with governed ingress, authenticated connections and scoped credentials.
9. **Data-routing transparency** — customers control where AI data is processed, with parity in self-hosted deployments.

---

## Sources

**Primary — ServiceNow official documentation mirror** (`ServiceNow/ServiceNowDocs`, australia release; raw markdown)

- Workflow Studio Architecture Overview — `markdown/build-workflows/workflow-studio/flow-designer-arch-overview.md`
- Domain separation explained — `markdown/platform-security/bp-what-is-domain-separation.md`
- Cross tenant intelligence — `markdown/platform-security/bp-dom-sep-how-it-works.md`
- AI governance on the ServiceNow AI Platform — `markdown/intelligent-experiences/sn-ai-impl-governance.md`
- AI assets — `markdown/intelligent-experiences/platform-ai-assets-section.md`
- AI agents library — `markdown/intelligent-experiences/ai-agent-landing-page.md`
- Implement access control in AI Agent Studio — `markdown/intelligent-experiences/implement-aias-security-new.md`
- Configure access controls across AI Agent Studio — `markdown/intelligent-experiences/configure-aias-acls.md`
- Create an agentic workflow — `markdown/intelligent-experiences/create-aw-new.md`
- Super Intelligence Control Tower — `markdown/intelligent-experiences/aict-landing.md`
- Control Tower multi-instance management — `markdown/intelligent-experiences/ai-control-tower/multi-instance-management.md`
- Repository index (`llms.txt`) — https://raw.githubusercontent.com/ServiceNow/ServiceNowDocs/australia/llms.txt

**Secondary (`[SRC]`)** — practitioner architecture write-ups on multi-instance topology, domain separation and Control Tower positioning. Exact instance internals and HA topology should be verified against ServiceNow's official white papers before being treated as approved fact.

---

**Next study:** HubSpot — unified CRM, usability, customer data, Breeze agents, onboarding and packaging.
