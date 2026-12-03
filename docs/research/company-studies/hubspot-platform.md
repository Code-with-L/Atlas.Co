# HubSpot — Unified CRM, Usability and Breeze Agents

**Study 4 of 7 · ATLAS Research Library**
**Date:** 01 December 2026
**Purpose:** Understand how powerful business software is made easy to adopt, and how agents are shipped as a product.
**Evidence legend:** `[DOC]` vendor documentation · `[SRC]` credible third-party engineering source · `[INF]` our inference · `[ATLAS]` our recommendation (not yet approved)

---

## 0. Executive summary

HubSpot is the benchmark for **adoption**: a coherent, unified customer data model and an interface that non-technical teams can actually use, paired with aggressive free-tier distribution and a tightly metered AI product.

Technical findings:

- The data model is deliberately relational and legible: **objects → records → properties → associations**. Object schemas are API-defined and include properties and associations. `[DOC]`
- APIs are versioned by date, heavily rate-limited by tier, and explicitly designed for batching, caching and webhook-based change delivery. Exceeding a limit returns `429` with `Retry-After`. `[DOC]`
- Workflows use filter-based or event-based enrollment, with re-enrollment rules and permission-gated actions. `[DOC]`
- AI has shifted from "Breeze Studio" to **Agent Hub / Agent Builder**; agents are configurable with goals, tools, knowledge sources and **permission sets**, and increasingly billed on outcomes (per resolved conversation / per recommended lead). `[DOC]` + `[SRC]`

For ATLAS: copy the **clarity of the data model**, the **permission-set approach to agents**, the **enrollment semantics of workflows**, and the **predictable, well-documented API contract**. Avoid opaque credit pricing and tier-gated core capability. `[INF]` + `[ATLAS]`

---

## 1. Product shape

HubSpot is a set of Hubs over one CRM: Marketing, Sales, Service, Data, Content, Commerce, plus Smart CRM and Revenue Hub branding in current documentation. `[DOC]` Free/Starter/Professional/Enterprise tiers apply across hubs, with features and limits varying by tier. `[DOC]`

The unifying idea is that website, sales, marketing, service and CRM data live in one place, so a record can be used in pages, workflows and reports without synchronising systems. `[DOC]`

> **[INF]** HubSpot is the closest of the seven subjects to ATLAS's initial market (startups and growing companies). Its lesson is that **product coherence beats feature count**: the platform is successful because a small team can get value without a administrator.

---

## 2. Data model: objects, records, properties, associations

### 2.1 The four layers

HubSpot's CRM data model consists of: `[DOC]` + `[SRC]`

1. **Objects** — types of things tracked (contacts, companies, deals, tickets, leads, plus many domain objects); roughly equivalent to tables.
2. **Records** — individual instances of an object.
3. **Properties** — fields on a record.
4. **Associations** — typed relationships between records across objects.

Each object is defined by a **schema**: its name/ID, the properties it can store, and its associations to other objects. The **Schemas API** creates custom objects with these details, including display properties, searchable properties and properties required to create records. `[DOC]`

**Associations** can be `HUBSPOT_DEFINED` default types or **labeled associations**; they are managed through a dedicated Associations API with endpoints for supported types and for associating individual records. A record can be created with its associations in a single request. `[DOC]`

**Object APIs** support create, retrieve, update, upsert, search, merge, delete and batch operations, with activities (meetings, notes) treated as associable records. `[DOC]`

### 2.2 Custom objects and limits

Custom objects are available on Professional/Enterprise tiers; secondary sources report limits around **10 custom object types per portal** and **500 properties per object**, with schema changes after data population being disruptive. `[SRC]` — verify against current service limits before relying on exact numbers.

> **[ATLAS]** Adopt HubSpot's four-layer vocabulary — it is intuitive and maps cleanly to a typed relational model. Add **explicit tenant scoping and versioned schemas** from the start (HubSpot's schema changes are painful after data exists). Phase 1 should treat associations as first-class, typed and queryable, not as opaque foreign keys. `[ATLAS]`

---

## 3. APIs and integration

### 3.1 API contract

- APIs are **date-versioned** (e.g. `2026-09`) with releases in March and September; legacy v1–v3 paths coexist. `[DOC]` + `[SRC]`
- Authentication is **OAuth 2.0 with scoped permissions** for distributed apps; static tokens for single-account private apps. Apps must handle TTL and token refresh themselves; a 401 is not a valid signal to refresh. `[DOC]`
- **GraphQL** exists but is scoped to CMS content and HubDB, not general CRM access; CRM queries use REST/search. `[SRC]` — verify against current docs.
- **Webhooks** deliver changes without polling; webhook calls made from workflows do **not** count against API rate limits. `[DOC]`

### 3.2 Rate limits (documented)

| App type                            | Burst                           | Daily                     |
| ----------------------------------- | ------------------------------- | ------------------------- |
| Privately distributed, Free/Starter | 100 / 10s per app               | 250,000 / account         |
| Privately distributed, Professional | 190 / 10s per app               | 625,000 / account         |
| Privately distributed, Enterprise   | 190 / 10s per app               | 1,000,000 / account       |
| With API limit increase (max two)   | 250 / 10s per app               | +1,000,000 per increase   |
| Marketplace-distributed OAuth app   | 110 / 10s per installed account | — (add-on does not apply) |

`[DOC]`

The Associations, CRM Search and GraphQL APIs have stricter or unique limits. Daily limits reset at midnight in the account time zone. Responses include rate-limit headers (daily, remaining, interval, max), though OAuth responses omit some of them. Errors above 5% of daily requests can block marketplace certification. `[DOC]`

**Operational guidance from HubSpot:** cache data rather than fetching on every page load, batch requests, use webhooks for changes, and throttle against the 10-second rolling limit. `[DOC]`

> **[ATLAS]** Document rate limits as part of the product contract, expose remaining budget in headers _and_ in the UI, and make webhooks/event streams the default change mechanism rather than an enterprise upsell. `[ATLAS]`

---

## 4. Automation: workflows

- Workflows enroll records through **filter-based triggers** (property values, form submissions, page views) or **event-based triggers** (events occurring after the workflow is turned on). `[DOC]`
- **Re-enrollment triggers** let records enter again; by default records enrol only the first time criteria are met. `[DOC]`
- Scheduled workflows support one-off and recurring (annual/monthly/weekly/daily) enrollment. `[DOC]`
- Permissions are granular: creating/editing requires Workflows permission or Super Admin; publishing requires Publish permission; users without property access cannot add actions that affect those properties. `[DOC]`
- Certain enrollment triggers/actions need additional permissions or subscriptions (e.g. page views, quote triggers, buyer intent). `[DOC]`
- **All AI-related triggers and actions consume HubSpot credits**, including automated enrollment from the Prospecting agent. `[DOC]`

> **[ATLAS]** Use HubSpot's trigger taxonomy (filter/event/schedule) with explicit re-enrollment semantics and property-level authorization on actions. Do **not** meter ordinary automation; AI usage should have its own visible budget. `[ATLAS]`

---

## 5. AI: Breeze and Agent Hub

### 5.1 Structure

Current documentation and market analysis describe: `[DOC]` + `[SRC]`

- **Breeze Assistant** — conversational AI available broadly, can propose agent configurations in natural language (goal, tools, knowledge sources) which are then reviewed in Agent Builder.
- **Agent Hub** — home for prebuilt agents, custom agents and agentic workflows (Professional/Enterprise in current packaging; earlier "Breeze Studio" branding has been renamed).
- **Agent Builder** — create/customise agents: define goal, actions/tools, knowledge sources, triggers, and run-from source (Breeze Assistant or a workflow).
- **Breeze Intelligence** — data enrichment and buyer-intent layer.

Prebuilt agents cover customer support, prospecting, content, social media, knowledge base and data tasks. `[SRC]`

### 5.2 Permissions and configuration

HubSpot's documentation is explicit: `[DOC]`

- Creating/customising agents requires **Super Admin or Agent Builder permission**.
- Additional permissions may be required depending on the agent's goal — e.g. an agent that publishes a landing page needs Edit and Publish permissions for landing pages.
- A Super Admin must enable generative AI features and specific data access toggles (CRM data, customer conversion data, files data, Breeze Assistant).
- Agents are configured with a **permission set** applied in the builder, and permissions are reviewable in a summary view.
- Agents can be run from Breeze Assistant or from a workflow/automation.

### 5.3 Pricing and constraints

Agents spend **HubSpot credits**, with published per-action rates such as per resolved customer conversation, per recommended prospecting lead, per data answer, per generated article; credits do not roll over. `[SRC]` Some agents bill on outcomes rather than executions. `[SRC]`

Limitations reported by practitioners: model choice inside the builder is constrained (HubSpot routes models per agent), built-in agent defaults cannot be removed without cloning, and Agent Hub is not available on Free/Starter. `[SRC]`

> **[ATLAS]** Copy the **permission-set-per-agent** model and the "agent needs the same permissions a human would need for the action" rule. Reject opaque credit pricing: publish per-action costs, let tenants set hard budgets, and make self-hosted consumption metered locally rather than by vendor credits. `[ATLAS]`

---

## 6. Usability and onboarding — what HubSpot does best

- One data model across marketing, sales and service; CRM data can be rendered into website pages through HubL functions (`crm_object`, `crm_objects`, `crm_associations`). `[DOC]`
- Natural-language agent configuration that produces a reviewable draft rather than a black box. `[DOC]`
- Generous free tier and a clear upgrade path; documentation and in-product guidance are unusually accessible. `[SRC]`
- Automation is approachable: visual builders, plain-language triggers, explicit permission gating. `[DOC]`

> **[INF]** This is the product-quality benchmark for ATLAS Phase 2 (design system) and Phase 0's usability principle. The "powerful but easy" claim is earned by limiting what users must learn at any one time.

---

## 7. Business model and lock-in

- Subscription tiers per hub; features, limits and AI access vary by tier. `[DOC]`
- API limits scale with tier; an add-on can raise them. `[DOC]`
- AI consumption is metered in credits with per-action rates and outcome-based pricing. `[SRC]`
- Marketplace apps must stay under a 5% error-rate threshold for certification. `[DOC]`

**Opportunity:** predictable, visible pricing and portable data/configuration are differentiators for ATLAS. `[INF]`

---

## 8. Cross-study comparison (four subjects)

| Dimension          | Salesforce                         | Microsoft                      | ServiceNow                         | HubSpot                                 |
| ------------------ | ---------------------------------- | ------------------------------ | ---------------------------------- | --------------------------------------- |
| Data model         | Metadata/UDD, generic slots        | Typed Dataverse                | Records in DB, domain separation   | Objects/records/properties/associations |
| Multi-tenancy      | Shared schema + OrgID              | Environment + DB               | Instance per customer              | Account per customer, tiered limits     |
| Workflow           | Flow + events                      | Power Automate                 | Durable event queue + process plan | Filter/event/schedule enrollment        |
| Agents             | Agentforce + Trust Layer           | Copilot Studio + Agent 365     | Orchestrator + Control Tower       | Breeze Agent Hub + permission sets      |
| Governance         | Governor limits, deployment checks | DLP, managed environments      | Control Tower, ACLs, Deny-Unless   | Tiered access, permissions, credits     |
| Adoption strength  | Ecosystem breadth                  | Enterprise identity/governance | Process rigor                      | Usability and onboarding                |
| Signature weakness | Complexity, lock-in                | Sprawl, admin burden           | Instance overhead                  | Tier gating, opaque credit metering     |

`[INF]` — synthesis.

---

## 9. Opportunities for ATLAS

| HubSpot characteristic                           | ATLAS opportunity                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------- |
| Opaque four-layer data model is actually legible | Use the same vocabulary, but add tenant scope and schema versioning |
| Schema changes after data are disruptive         | Migration-safe schema evolution from v1                             |
| Tier-gated APIs and caps                         | Predictable limits with visible consumption, not upgrade pressure   |
| AI credits with per-action rates                 | Transparent metering with tenant-controlled budgets                 |
| Agent permissions via permission sets            | First-class agent principals with explicit tool scopes              |
| Natural-language agent drafting                  | Reviewable generated configuration, never silently applied          |
| Webhook actions not billed                       | Change delivery as a baseline platform service                      |
| Strong usability                                 | Design system and progressive disclosure as Phase 2 priorities      |

---

## 10. Requirements carried forward

1. **Data model vocabulary** — objects, records, properties, typed associations; tenant-scoped and schema-versioned.
2. **Schema evolution** — safe migrations for custom objects and properties after data exists.
3. **Workflow triggers** — filter, event and schedule, with explicit re-enrollment semantics and property-level authorization on actions.
4. **Agent permission sets** — agents require the same permissions a human would need; explicit tool/knowledge scopes; generated configurations must be reviewable.
5. **Transparent AI metering** — per-action costs visible, tenant-controlled budgets, no rollover surprises, parity in self-hosted mode.
6. **Webhooks and event delivery as baseline**, with documented limits and remaining-budget visibility.
7. **Progressive disclosure UI** — powerful functions reachable without upfront complexity; this becomes a Phase 2 acceptance criterion.

---

## Sources

**Primary (HubSpot documentation)**

- API usage guidelines and limits — https://developers.hubspot.com/docs/developer-tooling/platform/usage-guidelines
- Understanding the CRM APIs — https://developers.hubspot.com/docs/api-reference/latest/crm/understanding-the-crm
- Schemas API guide — https://developers.hubspot.com/docs/api-reference/latest/crm/objects/schemas/guide
- Using Object APIs — https://developers.hubspot.com/docs/api-reference/latest/crm/using-object-apis
- Associations overview — https://developers.hubspot.com/docs/api-reference/2026-03/crm/associations/overview
- Documentation index (`llms.txt`) — https://developers.hubspot.com/docs/llms.txt
- Build agents with Breeze Assistant — https://knowledge.hubspot.com/ai/create-agents-with-breeze-assistant
- Create and customize agents in the agent builder — https://knowledge.hubspot.com/ai/use-assistants-and-agents-in-breeze-studio
- Workflows FAQ / enrollment triggers / choose actions — https://knowledge.hubspot.com/workflows/

**Secondary (`[SRC]`)** — practitioner analyses of Breeze/Agent Hub packaging, credit rates, custom-object limits and GraphQL scope. Exact pricing and limits change frequently; re-verify before making decisions.

---

**Next study:** Attio — flexible data models, modern CRM UX, APIs/MCP and agent-oriented workflows.
