# Microsoft — Dynamics 365 / Power Platform Deep Architecture Study

**Study 2 of 7 · ATLAS Research Library**
**Date:** 01 December 2026
**Purpose:** Understand how a connected ecosystem of business applications is structured, governed and automated.
**Evidence legend:** `[DOC]` vendor documentation · `[SRC]` credible third-party engineering source · `[INF]` our inference · `[ATLAS]` our recommendation (not yet approved)

---

## 0. Executive summary

Where Salesforce's answer is **one metadata-driven kernel**, Microsoft's answer is **a shared data service plus a governed environment plane**:

- **Dataverse** is the common data platform: typed tables, relationships, business rules, search, auditing and a security model shared by Dynamics 365, Power Apps, Power Automate and Copilot Studio. `[DOC]`
- **Environments** are the unit of governance and lifecycle: identity boundary, data boundary, DLP boundary, deployment boundary. `[DOC]`
- **Solutions** are the unit of packaging and ALM; **managed solutions** are locked in production and promoted through pipelines. `[SRC]` + `[DOC]`
- **Power Automate** is the automation layer, using connectors and Dataverse events. `[DOC]`
- **Copilot Studio** is the agent layer, and **Agent 365** is emerging as the central agent control plane. `[DOC]`

The most important lesson for ATLAS is Microsoft's **governance model**: it does not rely on developers behaving well. It constrains _what makers can build, which connectors they may use, who may share, and how things reach production_ — at tenant/environment level. `[DOC]`

The most important warning is also Microsoft's: **privileges are cumulative (broadest wins), and maker-provided credentials break autonomous execution**. Both are structural identity/permission problems that ATLAS can design around from day one. `[DOC]`

---

## 1. The product shape

Microsoft's business applications are split across composable products rather than one monolith:

| Product                            | Role                                                                               |
| ---------------------------------- | ---------------------------------------------------------------------------------- |
| **Dynamics 365**                   | Domain applications (Sales, Service, Finance, HR, etc.) built on the same platform |
| **Dataverse**                      | Shared, secure data platform and data model                                        |
| **Power Apps**                     | Low-code app authoring (model-driven and canvas)                                   |
| **Power Automate**                 | Cloud flows, desktop flows/RPA, approvals                                          |
| **Power BI**                       | Analytics over Dataverse and external sources                                      |
| **Power Pages**                    | External-facing portals                                                            |
| **Copilot Studio**                 | Agent authoring, knowledge grounding, tools, channels                              |
| **Agent 365 / Purview / Sentinel** | Agent control plane, compliance, monitoring                                        |

Microsoft publishes a Power Platform and Copilot Studio Architecture Center with reference architectures, key concepts (Dataverse auditing, distributed tracing, ExpressRoute) and solution ideas. `[DOC]`

Its Power Platform Well-Architected framework defines five pillars: **Reliability, Security, Operational Excellence, Performance Efficiency, Experience Optimization**. `[DOC]`

> **[INF]** This is a different philosophy from Salesforce. Salesforce sells one coherent application platform with an ecosystem; Microsoft sells a **composition toolkit** with a very strong governance and identity substrate (Microsoft Entra ID, Purview, Sentinel, Azure). Each has a distinct failure mode: Salesforce tends toward platform-wide constraints; Microsoft tends toward sprawl that must be governed.

---

## 2. Dataverse: the shared data layer

### 2.1 Typed, managed data service

Dataverse provides tables, columns, relationships, formula and roll-up columns, views, business rules, search and auditing. All access goes through platform APIs that enforce security; there is no supported path to bypass controls with direct SQL. `[DOC]` + `[SRC]`

**Virtual tables** expose external data (e.g. a Fabric Lakehouse or central warehouse) as Dataverse tables **without replicating it**. A virtual connector provider mediates between Dataverse and the source and defines the behaviour of the virtual table. This lets apps and flows work with governed reference data alongside editable operational records. `[DOC]`

### 2.2 Comparison with Salesforce's UDD

| Dimension       | Salesforce                                                                             | Microsoft Dataverse                                                            |
| --------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Storage model   | Universal Data Dictionary; generic flex columns, custom query optimiser, pivot indexes | Typed tables/columns managed by the platform; provider model for external data |
| Customisation   | Metadata rows interpreted at runtime                                                   | Table/column metadata + solutions, with managed/unmanaged packaging            |
| External data   | Salesforce Connect                                                                     | Virtual tables / virtual connector providers                                   |
| Tenant boundary | OrgID on all rows, physical partitioning                                               | Environment + Dataverse database                                               |
| Authority model | Metadata kernel + governor limits                                                      | Platform APIs + role/security model, action-based metering                     |

`[DOC]` for both sides; comparison is `[INF]`.

> **[ATLAS]** Microsoft's typed-table approach is much closer to what Phase 0 needs. It gives configurability without reimplementing a database inside the application. Combined with the Salesforce finding, the ATLAS direction is clear: **typed core tables + metadata-driven configuration + provider-based external data**, with tenant context enforced centrally. `[ATLAS]`

---

## 3. Security: composable, cumulative and environment-scoped

### 3.1 Layered model

The documented layers are: **Microsoft Entra ID authentication → environment boundary → role-based security (privileges, business units, teams, sharing) → column-level security**, with Power Platform DLP policies governing connectors and data movement. `[DOC]` + `[SRC]`

**Security roles** group privileges. Privileges are assigned to users or to Dataverse teams; team members inherit them. `[DOC]`

**Critical property:** privileges are **cumulative** — a user receives the broadest access granted by any role or team membership. Microsoft explicitly notes that if one role grants organisation-level read on contacts, another role cannot hide a specific contact from that user. `[DOC]`

This is the same structural gap as Salesforce's additive core model: **no generalised deny**. `[INF]`

### 3.2 Access levels and ownership

Every Dataverse database has one **root business unit**; child business units create security boundaries. Every user belongs to a business unit. `[DOC]`

Standard table privileges: **Create, Read, Write, Delete, Append, Append To, Assign, Share**. `[DOC]`

Access levels for user/team-owned tables: **User** (own records), **Business Unit**, **Parent:Child Business Units**, **Organization**; plus **None**. `[DOC]`

Two ownership types: **organization-owned** (privilege applies to all records or none) and **user/team-owned** (supports the access levels above). Ownership type is chosen when the table is created and **cannot be changed later**. `[DOC]`

**Teams:** owner teams can own records; access teams grant access to shared records but do not own them and cannot have security roles. A default team exists per business unit. `[DOC]`

**Record sharing** is for exceptions — Microsoft warns it performs less efficiently and is harder to troubleshoot than role-based access, and that sharing with a team is more efficient than sharing with individuals. `[DOC]`

**Modernized business units** ("record ownership across business units") allow users to own records in any business unit, with a matrix-style model where a user can hold roles from multiple business units. Enabling it can trigger a recalculation that locks the system for up to five minutes. `[DOC]`

**Filtered record ownership (preview)** grants row access by column-value filters (e.g. `City = Redmond`); such tables do not support record ownership, sharing or assignment. `[DOC]` — preview, not production-ready.

**Column-level security** is enabled per column, with security profiles granting Create/Update/Read on secured columns, assigned to users or teams. It does **not** grant record access — the user must already have record access. Microsoft warns that excessive use reduces performance. `[DOC]`

> **[ATLAS]** Adopt Microsoft's _composability_ (roles + teams + scoping + field-level security) but reject cumulative "broadest wins" as the only semantics. ATLAS needs an **explicit, explainable policy layer with deny support and conflict resolution that is visible in the UI** — otherwise admins cannot express "everyone in Sales except interns may read this field". Also note the permanent ownership-type decision: ATLAS should allow ownership models to evolve via migration tooling rather than a one-way choice. `[ATLAS]`

---

## 4. Governance: the strongest Microsoft lesson

### 4.1 Environments as the control plane

Environments separate applications by purpose, audience and compliance domain. Recommended practice is a tiered model: a restricted default environment for personal productivity, dev/test/sandbox environments, and managed production environments. `[SRC]` (Microsoft documentation describes environment types, DLP scope and security roles respectively; the tiering pattern is widely documented by practitioners).

**Managed Environments** are a premium capability bundle that includes: environment groups, sharing limits, weekly usage insights, data policies, Power Platform Pipelines, solution checker, IP firewall, IP cookie binding, customer-managed key, Lockbox, extended backup, Application Insights export, default environment routing, conditional access per app, app allow-listing and masking rules. `[DOC]`

Managed Environments are included as an entitlement with standalone Power Apps, Power Automate, Copilot Studio, Power Pages and Dynamics 365 licences (with trial restrictions); the Developer Plan is excluded. `[DOC]` Unmanaged developer environments are deprecated — existing ones must be migrated by **15 December 2026**. `[DOC]`

### 4.2 DLP and maker controls

Data loss prevention policies classify connectors into business / non-business / blocked groups and can be applied at tenant or environment level. `[DOC]` + `[SRC]` For agents specifically, Microsoft documents blocking unauthenticated chat, blocking specific connectors, blocking Azure Bot Service skills and blocking publishing to specific channels. `[DOC]`

Copilot Studio authoring permissions are granted through Dataverse security roles (e.g. Environment Maker), and data policies can block authoring abilities and connectors per environment or tenant. `[DOC]`

The Center of Excellence Starter Kit is the community-maintained governance accelerator for inventory, usage and maker onboarding. `[SRC]`

### 4.3 ALM

- **Unmanaged solutions** are used during development and can be freely modified.
- **Managed solutions** are locked and deployed to test/production. `[SRC]`
- **Power Platform Pipelines** provide structured deployment with triggers such as `OnDeploymentRequested`, approval start/completion and pre-deployment events; pipelines can be extended with Power Automate, service principals, Azure DevOps or GitHub. `[DOC]`
- Solution checker and app checker validate before deployment. `[SRC]`

> **[ATLAS]** Governance must be a first-class platform capability, not an admin afterthought. Phase 1 should include: environment/workspace tiers, a **connector/integration allowlist model**, sharing limits, a solution/package model with dev→test→prod promotion, policy checks in CI, and an inventory/usage view. Because Phase 0 commits to self-hosting, these controls must work identically off-cloud. `[ATLAS]`

---

## 5. Automation: Power Automate

**Cloud flows** are automated workflows connecting apps and services; they can be triggered by events (e.g. an email arriving) or a schedule, and can act across multiple services. Types include **automated**, **instant** (button) and scheduled flows. `[DOC]`

- There are **260+ out-of-the-box connectors**; flows can be triggered by Dataverse events or external service events. `[DOC]` + `[SRC]`
- Dataverse triggers depend on the **Dataverse asynchronous service** — disabling background operations in admin mode stops such flows while scheduled flows continue. `[DOC]`
- Microsoft recommends replacing classic Dataverse workflows with cloud flows, using Dataverse triggers, switch actions instead of complex else-if chains, and approval actions. `[DOC]`
- **Business events** can be published from Dataverse and consumed by Power Automate or other subscribers, decoupling producers from consumers. `[DOC]`
- **Flow run history** is stored in Dataverse at scale; the Power Automate Management connector exposes flow, owner and connector metadata for administration. `[DOC]`
- Monitoring can export run/trigger/action telemetry to Application Insights. `[DOC]`
- Licensing counts **every trigger and action** toward daily action limits; even a simple compose action counts. `[DOC]`

**Desktop flows (RPA)** extend automation to UI-driven legacy systems, with dedicated data-loss policies. `[DOC]`

> **[ATLAS]** Design automation as an **event-driven engine with durable execution history**, not as a bag of webhooks. Require idempotent steps, replayable business events, approval primitives, per-run telemetry and a visible cost/usage meter. Do not meter individual trivial actions in a way that punishes good decomposition — expose a simpler, predictable budget. `[ATLAS]`

---

## 6. AI: Copilot Studio and the agent control plane

### 6.1 Agent anatomy

A Copilot Studio agent is defined by: **instructions**, **topics** (structured conversational paths), **knowledge sources** (SharePoint, files, Dataverse, connectors), **tools/actions** (built-in, custom connectors, Power Automate flows, APIs and MCP servers), **variables**, **triggers** and **channels**. `[DOC]` + `[SRC]`

Two orchestration styles are documented: structured (classic topics) and **generative orchestration**, where the agent uses instructions plus tool/knowledge descriptions to decide what to call, fill inputs and generate responses. Microsoft's guidance is explicit:[^1]

- Instructions are used to choose tools/knowledge, fill inputs and generate responses — **not to control system-level behaviour**.
- Tool and knowledge **names and descriptions** are the primary routing mechanism; instructions should only disambiguate.
- Instructions cannot change search retrieval logic or how retrieved documents are shared.
- Ungrounded responses are possible only if enabled; otherwise the orchestrator suppresses uncited answers.
- **Triggers are vulnerable to jailbreak attacks** (instructions injected into trigger payloads); constrain which tools and parameters an agent may use.
- Keep instructions short; treat them like code; use topics for deterministic fallback behaviour.

`[DOC]`

### 6.2 Autonomous agents and the credential problem

Autonomous agents can pursue a goal without per-step human approval: plan actions, call tools, evaluate results and iterate. `[SRC]` Microsoft documents triggers for autonomous execution. `[DOC]`

**The critical governance finding:** tools can run with **end-user credentials** (users only see data they are allowed to see) or **maker-provided credentials** (shared resources). Admins can restrict maker credentials, but Microsoft explicitly warns that when maker credentials are blocked, **autonomous and scheduled agents fail because each tool call requires a live user sign-in**. `[DOC]`

Agent sharing controls prevent sharing an agent that uses unshareable maker connections. `[DOC]`

**Agent 365** is described as a central control plane to observe, govern and secure Copilot Studio agents: agents can be represented as **identities in Microsoft Entra**, governed with Conditional Access, RBAC/ABAC and access-governance workflows; it complements Purview audit logs and Sentinel monitoring with unified agent telemetry and ownership context. `[DOC]`

Data policies apply to agents (connector blocking, unauthenticated chat blocking, channel restrictions), and makers' authoring abilities can be constrained by security role. `[DOC]`

> **[ATLAS]** This is a direct design input for Phase 0's "agents must not bypass authorization". Copy the **end-user credential default** and reject maker credentials entirely — an agent must never act with a human's standing privileges. For autonomy, use a **dedicated, least-privilege agent identity** with its own scopes, so scheduled/autonomous work does not depend on a live user session. Treat trigger payloads as **untrusted input** at the trust-gateway boundary. Represent agents as first-class principals in the identity system, exactly as Agent 365 does. `[ATLAS]`

---

## 7. Reliability, performance and operations

- Power Platform Well-Architected pillars: Reliability, Security, Operational Excellence, Performance Efficiency, Experience Optimization. `[DOC]`
- Reference architectures cover VNet-secured access to Azure resources, ExpressRoute, distributed tracing across services, Dataverse auditing, Fabric/Lakehouse integration and predictive analytics. `[DOC]`
- Flow and agent telemetry can be exported to Application Insights; admin centre provides inventory, usage, monitor and actions experiences. `[DOC]`
- Managed Environments add IP firewall, cookie binding, customer-managed keys, Lockbox and extended backup. `[DOC]`

> **[ATLAS]** Baseline, not premium: audit trails, request tracing across services, tenant-level usage/inventory, IP/session protections, customer-controlled keys for self-hosted, and tested backup/restore. `[ATLAS]`

---

## 8. What Microsoft does well / where it creates opportunity

| Strength                                               | Evidence | ATLAS opportunity                                                  |
| ------------------------------------------------------ | -------- | ------------------------------------------------------------------ |
| Typed, governed shared data service                    | `[DOC]`  | Typed core + metadata config, no universal flex storage            |
| Environment-level governance (DLP, sharing, pipelines) | `[DOC]`  | First-class workspace/connector governance from v1                 |
| Agents as identities in a central control plane        | `[DOC]`  | First-class agent principals with RBAC/ABAC + audit                |
| End-user credentials by default for tools              | `[DOC]`  | Never let agents inherit standing human credentials                |
| Provider model for external data                       | `[DOC]`  | External data providers without copying data                       |
| Rich automation with approval + business events        | `[DOC]`  | Durable workflow engine with replay and approvals                  |
| Cumulative privileges, "broadest wins"                 | `[DOC]`  | Explicit deny + explainable policy evaluation                      |
| Maker credentials break autonomy                       | `[DOC]`  | Dedicated agent identity for autonomous work                       |
| Action-based metering of every trigger/action          | `[DOC]`  | Predictable budgets with visible consumption                       |
| Environment sprawl and heavy admin burden              | `[SRC]`  | Sensible defaults; governance that doesn't need a large CoE team   |
| Premium gating of core security features               | `[DOC]`  | Baseline encryption, audit and backup for all tenants              |
| One-way ownership-type choice                          | `[DOC]`  | Migration-friendly evolution of ownership models                   |
| Instructions treated "like code" with many caveats     | `[DOC]`  | Deterministic-first orchestration; configuration over prompt prose |

---

## 9. Cross-study comparison: Salesforce vs Microsoft

| Dimension        | Salesforce                             | Microsoft                                        | ATLAS read                                            |
| ---------------- | -------------------------------------- | ------------------------------------------------ | ----------------------------------------------------- |
| Core abstraction | Metadata-driven multitenant kernel     | Typed Dataverse + environment plane              | Typed core, metadata config, explicit tenant context  |
| Isolation        | OrgID + physical partition pruning     | Environment + database + security roles          | Both: row-level tenant ID _and_ a governance boundary |
| Authorization    | Grant-based, additive, no general deny | Cumulative, broadest wins, no general deny       | Deny-capable, explainable policy layer                |
| Extensibility    | UDD, packages, AppExchange             | Solutions, managed/unmanaged, connectors         | Portable, git-versioned configuration                 |
| Automation       | Flow, Platform Events, Apex            | Power Automate flows, business events, approvals | Durable, replayable event-driven engine               |
| Agents           | Agentforce + Atlas + Trust Layer       | Copilot Studio + Agent 365 + Entra identities    | Agent identity + trust gateway + deterministic-first  |
| Governance       | Deployment checks, governor limits     | DLP, managed environments, pipelines, CoE        | Governance built into the platform, not bolted on     |
| Main pain        | Platform constraints and lock-in       | Sprawl and administrative complexity             | Avoid both with opinionated defaults                  |

`[INF]` throughout — this is our synthesis, not a vendor claim.

---

## 10. Requirements carried into Phase 1

New or reinforced requirements from this study:

1. **Typed core data model** with provider-based access to external data; configurability via metadata, not universal string storage.
2. **Workspace/environment as a governance boundary** with tiered purposes (personal/dev/test/prod-like), DLP-style connector controls and sharing limits.
3. **Portable solution packaging**: unmanaged in development, locked/managed in production, promotion through pipelines with policy gates.
4. **Authorization with explicit deny and explainable decisions**; avoid cumulative "broadest wins" as the only semantics; allow ownership-model evolution.
5. **Agents as first-class identities** with dedicated least-privilege scopes; never use a maker's standing credentials; autonomous execution must not require a live user session.
6. **Trigger payloads and retrieved documents are untrusted**; constrain tools and parameters at the trust gateway, not only through natural-language instructions.
7. **Durable workflow engine** with business events, replay, approvals, idempotency and per-run telemetry.
8. **Predictable usage budgets** and visible consumption, avoiding per-trivial-action metering.
9. **Baseline security operations**: audit, tracing, inventory, backup/restore, key management, IP/session controls — not premium add-ons.
10. **Simple, self-service governance defaults** so small teams do not need a dedicated Centre of Excellence.

---

## Sources

**Primary (Microsoft documentation)**

- Power Platform and Copilot Studio Architecture Center — https://learn.microsoft.com/en-us/power-platform/architecture/
- Power Platform Well-Architected — https://learn.microsoft.com/en-us/power-platform/well-architected/
- Ownership-based security in Microsoft Dataverse — https://learn.microsoft.com/en-us/power-platform/admin/wp-security-cds
- Managed environments overview — https://learn.microsoft.com/en-us/power-platform/admin/managed-environment-overview
- Configure high-quality instructions for generative orchestration — https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/generative-mode-guidance
- Copilot Studio security and governance — https://learn.microsoft.com/en-us/microsoft-copilot-studio/security-and-governance
- Control maker-provided credentials — https://learn.microsoft.com/en-us/microsoft-copilot-studio/configure-no-maker-authentication
- Control how agents are shared — https://learn.microsoft.com/en-us/microsoft-copilot-studio/admin-sharing-controls-limits
- Configure data policies for agents — https://learn.microsoft.com/en-us/microsoft-copilot-studio/admin-data-loss-prevention
- Knowledge sources summary — https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-copilot-studio
- Overview of cloud flows — https://learn.microsoft.com/en-us/power-automate/overview-cloud
- Replace classic workflows with Power Automate — https://learn.microsoft.com/en-us/power-automate/replace-workflows-with-flows
- Extend pipelines in Power Platform — https://learn.microsoft.com/en-us/power-platform/alm/extend-pipelines
- Virtual tables / Fabric Lakehouse reference architecture — https://learn.microsoft.com/en-us/power-platform/architecture/reference-architectures/app-integrate-lakehouse
- Power Automate licensing FAQ — https://learn.microsoft.com/en-us/power-platform/admin/power-automate-licensing/faqs
- Important changes coming (deprecations) — https://learn.microsoft.com/en-us/power-platform/important-changes-coming

**Secondary (`[SRC]`, labelled accordingly)** — practitioner governance references, CoE Starter Kit notes, and architecture write-ups. Connector classification and tiered-environment patterns are marked as practice rather than primary fact.

---

[^1]: Microsoft's guidance language: instructions are treated "similar to code", and triggers may be vulnerable to jailbreak attacks where an attacker embeds instructions in the trigger payload.

**Next study:** ServiceNow — workflow engines, enterprise automation, AI agents and governance.
