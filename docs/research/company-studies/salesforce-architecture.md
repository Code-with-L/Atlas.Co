# Salesforce — Deep Architecture Study

**Study 1 of 7 · ATLAS Research Library**
**Date:** 01 December 2026
**Purpose:** Establish the platform-foundation benchmark before ATLAS Phase 1.
**Evidence legend:** `[DOC]` vendor documentation · `[SRC]` credible third-party engineering source · `[INF]` our inference · `[ATLAS]` our recommendation (not yet approved)

---

## 0. Executive summary

Salesforce is the most relevant benchmark for ATLAS because it solved the exact problem ATLAS faces: **how to run many organisations on one shared codebase while letting each organisation change its own data model, UI and business logic without downtime**.

Its answer is a pair of tightly coupled ideas:

1. **Multitenancy** — one shared database/schema, one shared runtime kernel, tenant separation by `OrgID` enforced on every query. `[DOC]`
2. **Metadata-driven architecture** — tenant configuration (objects, fields, layouts, validation, flows, code) is stored as _data_ in a Universal Data Dictionary; the kernel materialises the application at runtime. `[DOC]`

Everything else in the platform follows from those two decisions: governor limits, bulk APIs, pivot indexes, deployment-as-metadata, the sharing model, and the difficulty of self-hosting or exporting an org.

For ATLAS the lesson is **not** "copy Salesforce". It is:

- Copy the _separation of concerns_: shared kernel + tenant-owned configuration + enforced context. `[INF]`
- Copy the _agent trust boundary_: every model call passes through a gateway that grounds, masks, audits and authorises. `[DOC]`
- Avoid the _costs_: generic storage that sacrifices native type safety, uncatchable hard limits, deployment complexity, proprietary lock-in and premium-priced security. `[INF]`

ATLAS's opportunity is to deliver metadata-driven configurability with a **typed core**, **predictable resource budgets**, **portable configuration** and **self-hosted parity** from the beginning. `[ATLAS]`

---

## 1. What Salesforce actually is

Salesforce is not primarily an application. It is a **platform that hosts applications**, with Sales Cloud and Service Cloud as its own tenants/examples. `[DOC]`

The six architectural principles Salesforce publishes are: **enterprise-grade trust, multitenant design, metadata-driven architecture, API-first, open/interoperable systems, and agentic capabilities**. `[DOC]` (Salesforce Architects, _Get Started with Fundamentals_)

The platform layers, bottom up: infrastructure (Hyperforce) → shared data layer → multitenant kernel → metadata + business logic → APIs → UI/experience → applications. `[DOC]`

**Why this matters for ATLAS:** Phase 0 already defined eleven modules. Salesforce demonstrates that modules must be _applications on a platform_, not eleven sibling web apps with separate databases. That is direct evidence for ATLAS's Phase 1 "one core, many modules" requirement. `[INF]`

---

## 2. Multitenancy and the data layer

### 2.1 One schema, many tenants

A single platform instance uses **one shared multitenant database with one schema** holding all tenants' metadata and data. A **multitenant kernel** reads that metadata and data at runtime to materialise each tenant's application, logic and APIs. `[DOC]`

Every org-specific row in the shared tables carries an **OrgID**. When the kernel accesses the database it uses that identifier to confine activity to the correct org. `[DOC]`

All platform data, metadata and pivot structures — including underlying indexes — are **physically partitioned by OrgID** using native database partitioning. Every query targets one org, so the optimiser only considers that org's partitions ("partition pruning"). `[DOC]`

### 2.2 The Universal Data Dictionary (UDD)

Tenant objects, fields and relationships are **virtual constructs** described by metadata rows, not physical tables. `[DOC]`

| Table                 | Documented role                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------- |
| `MT_Objects`          | Object definitions: `ObjID`, `OrgID`, `ObjName`                                                               |
| `MT_Fields`           | Field definitions: `FieldID`, `OrgID`, `ObjID`, type, indexed flag, ordinal                                   |
| `MT_Data`             | Application data: GUID, `OrgID`, `ObjID`, `Name`, `Value0…ValueN` flexible slots, audit columns, `_IsDeleted` |
| `MT_Clob`             | Out-of-line storage for long text values (up to 131,072 chars)                                                |
| `MT_Indexes`          | Typed pivot (`StringValue`, `NumValue`, `DateValue`) copied synchronously from flex columns for indexing      |
| `MT_Unique_Indexes`   | Same idea with native unique indexes to enforce field uniqueness                                              |
| `MT_Fallback_Indexes` | All record names, for cheap global name search when the external search engine is overloaded                  |
| `MT_Name_Denorm`      | `ObjID` + `Name` for fast display of parent/child record lists                                                |
| `MT_Relationships`    | Pivot with composite indexes for efficient traversal in both directions                                       |

`[DOC]` — all of the above are named in Salesforce's platform multitenant architecture brief.

**Flex columns** are variable-length strings holding any structured type in a canonical format; the platform converts with `TO_NUMBER`, `TO_DATE`, `TO_CHAR` etc. on read/write. No two fields of the same object may share a slot; different objects may. `[DOC]`

**Indexes cannot be native on flex columns**, so Salesforce copies marked fields into typed pivot tables and uses a custom query optimiser. Uniqueness is enforced through a separate pivot. Audit columns (created by/when, modified by/when) and soft deletion live on every `MT_Data` row. `[DOC]`

Metadata is cached aggressively (large metadata caches, plus per-org/per-user MRU caches for compiled code and search results) because otherwise metadata access would be the scaling bottleneck. `[DOC]`

### 2.3 Why they did it

- Schema changes become **metadata updates**, not DDL. Changing a field type allocates a new slot, bulk-copies values and repoints metadata while the app keeps running. `[DOC]`
- One code release serves every tenant; customisations survive upgrades because they are metadata. `[DOC]`
- New tenants do not require new databases, schemas or deployments. `[INF]`

### 2.4 What it costs

- The platform must **reimplement type safety, indexing, uniqueness and query planning** on top of generic string storage. `[DOC]` + `[INF]`
- Blast radius is concentrated: a hot tenant or bad query affects co-tenants, which is why hard governors exist. `[SRC]` + `[INF]`
- Search can lag transactions; Salesforce maintains an MRU cache of recently changed rows to mask stale indexes and a database fallback path. `[DOC]`
- Arbitrary "give me all fields of all objects" analytics is inherently harder than on a typed schema. `[INF]`

> **[ATLAS]** Do **not** adopt full `MT_Data`-style universal storage for v1. Adopt a **typed core schema** for the standard entities (organisations, users, contacts, accounts, deals, tasks, events, audit) with `tenant_id` on every row and tenant context propagated into every repository call. Add configurability deliberately: a small, typed custom-field/entity layer (e.g. metadata rows + a controlled JSON/document column with **managed, generated indexes**) rather than one universal string slot per value. Make this a Phase 1 ADR with explicit trade-offs. The goal is Salesforce's zero-downtime customisation without reimplementing a database inside the application.

---

## 3. Execution model: metadata, logic and limits

### 3.1 Declarative first

Setup UI supports schema, security, layouts, validation rules, formula fields, roll-up summaries, reports and **Flow** for declarative automation. Formula and roll-up fields are implemented with native database features and recalculated synchronously in the transaction. `[DOC]`

### 3.2 Programmatic logic

**Apex** is Java-like, stored as compiled metadata in the UDD, interpreted with a per-org MRU cache. It can be a named class or a database trigger. The platform statically validates embedded SOQL/SOSL and records object dependencies so that metadata changes cannot break code. `[DOC]`

### 3.3 Governor limits

Because resources are shared, the platform enforces hard per-transaction ceilings on CPU time, memory/heap, SOQL/SOSL queries, DML statements and rows, callouts and math operations. Queries the optimiser considers too expensive throw a runtime exception. `[DOC]`

Frequently cited numbers include 100 SOQL queries / 150 DML statements per synchronous transaction, 10s synchronous CPU, 6 MB heap, 50,000 rows retrieved, 100 callouts — with different figures for asynchronous contexts. `[SRC]` — Salesforce's own brief confirms the existence and purpose of the limits and the specific 100 SOQL / 150 DML figures; **exact CPU/heap/row numbers should be verified against the current official Apex limits reference before being treated as fact**.

A limit breach raises `System.LimitException`, which cannot be caught by application code; the transaction is rolled back. `[SRC]`

Deployment to production requires unit tests covering **at least 75%** of Apex source; tests run in sandbox, then again as part of the production metadata transaction, and are re-run on every platform release. `[DOC]`

Bulk APIs handle large data sets (>2,000 records) and support partial-save mode: the engine validates, fires triggers and saves in stages, rolling back offending rows and continuing with the rest. `[DOC]`

### 3.4 What works / what hurts

**Works:** developers are pushed into bulkification; shared infrastructure stays stable; automatic upgrades are safe. `[DOC]` + `[INF]`

**Hurts:** non-bulkified code passes unit tests then fails in production data loads; hard, uncatchable failures create a brittle developer experience; the 75% coverage rule measures quantity, not risk; limit ceilings are a common reason teams leave the platform. `[SRC]` + `[INF]`

> **[ATLAS]** Keep **per-tenant, per-request resource budgets** — they are essential for fairness in any shared deployment. But make them observable and predictable: expose remaining budget to the caller, prefer **graded degradation and queuing** over uncatchable aborts for user-facing work, and keep a hard emergency ceiling only at the outermost boundary. Use **risk-based testing** (critical business rules, permissions, tenant boundaries, agent actions) instead of a blunt coverage percentage. `[ATLAS]`

---

## 4. Queries, search and bulk processing

- **SOQL** is a structured query language scoped to objects; **SOSL** performs multilingual full-text search across multiple objects. `[DOC]`
- The query optimiser keeps **tenant-, group- and user-level statistics**, because a manager and a reprunning the same query may see very different row counts and therefore need different plans. It consults security tables (`Groups`, `Members`, `GroupBlowout`, `CustomShare`) as part of plan selection. `[DOC]`
- Four plan shapes are described: nested-loop driven by visible rows, index-driven, hash join driven by `MT_Data`, or index-driven with high selectivity. `[DOC]`
- Search runs in a **separate engine** from transactions: commits copy changed text into a "to-be-indexed" table; background indexing servers update per-org indexes; an MRU cache hides lag. `[DOC]`
- Bulk processing is built into APIs, with automatic fault isolation in partial-save mode. `[DOC]`
- Deletes set `_IsDeleted` (recycle bin, ~15 days); master-detail cascades, lookup relationships null out; restored parents restore children. `[DOC]`

> **[ATLAS]** Two concrete design requirements emerge. First, **authorization must participate in query planning**, not only in result filtering — otherwise broad grants produce expensive queries and inconsistent performance. Second, **search is a separate subsystem with eventual consistency**; design for explicit freshness expectations, replay/catch-up and a fallback path from day one rather than pretending search is part of the transaction. `[ATLAS]`

---

## 5. APIs and integration

Salesforce exposes versioned API families: **REST** (stateless synchronous resources, now the recommended default), **SOAP** (still supported, no longer enhanced), **Bulk API 1.0** and **Bulk API 2.0** (part of REST, the focus of enhancement), **Streaming/Pub-Sub**, **Metadata API**, and query/search languages. `[DOC]`

- Bulk APIs are intended for ingesting/extracting/deleting large sets; Bulk 2.0 is the strategic path. `[DOC]`
- Metadata API can retrieve and deploy metadata; these operations are themselves logged as `MetadataApiOperation` events. `[DOC]`
- API usage is metered and logged (`ApiTotalUsage` events include API family, method, object, and whether the request counted against a limit). `[DOC]`
- Salesforce Connect allows viewing/searching/modifying external data without copying it into the org. `[DOC]`

**Event-driven integration:** Platform Events are custom event objects (`__e`) published to an event bus by Apex, Flow or external APIs, and consumed by Apex triggers, Flows, LWC (`empApi`) or external clients via CometD / the gRPC Pub/Sub API. They support **publish immediately** vs **publish after commit**, and **replay IDs** for resilient consumption. Change Data Capture publishes record-change events. `[DOC]` + `[SRC]`

> **[ATLAS]** API-first is non-negotiable and already in Phase 0. Copy these specifics: **versioned endpoints**, a **metadata/configuration API** distinct from the data API, **bulk endpoints** with partial success, **webhooks + event stream with replay**, and **per-request usage accounting** so metering and abuse detection share one pipeline. Prefer publish-after-commit as the default so consumers never observe state that was rolled back. `[ATLAS]`

---

## 6. Extensibility and deployment

- Custom objects/fields/validation/flows are metadata; AppExchange packages are **third-party metadata** describing extensions or full applications. `[DOC]`
- Deployment is **a single transaction that copies metadata into the target instance and re-runs tests**; any failure rolls the whole thing back. `[DOC]`
- Platform upgrades apply once, to all tenants. `[DOC]`
- Managed packages receive their own additional governor-limit pools. `[SRC]`
- Secondary sources report org-level ceilings such as limited custom objects/fields per edition; treat as `[SRC]` and verify.

**The trade:** enormous ecosystem leverage and zero-downtime upgrades, in exchange for dependence on the vendor's runtime and a deployment model that many teams find opaque. `[INF]`

> **[ATLAS]** Metadata-driven configuration is right for ATLAS Studio, but **configuration must be exportable and version-controllable** (YAML/JSON in git), deployable identically to SaaS and self-hosted, and diffable. That is a direct answer to Salesforce's lock-in weakness and a prerequisite for Phase 0's self-hosted commitment. `[ATLAS]`

---

## 7. Security and trust

### 7.1 Shared responsibility

Salesforce secures **the platform** (infrastructure, patching, network, encryption, certifications); the customer secures **what is built on it** (identity, configuration, code, integrations, data governance). Both share incident response, vulnerability management, monitoring, identity federation and key management. `[DOC]`

Platform-side controls documented: TLS 1.2+ in transit, AES-256 at rest for Hyperforce, zero-trust architecture, least privilege, multiple availability zones, blue/green releases. Certifications include SOC 1/2/3 and ISO 27001/27017/27018; FedRAMP is scoped to Government Cloud, not the commercial multi-tenant platform. `[DOC]`

### 7.2 Four-layer access model

Access is evaluated outside-in: **organization → object → field → record**. `[DOC]`

- Organisation: licences, login hours/IP ranges, feature permissions.
- Object: CRUD via profiles and permission sets.
- Field: field-level security.
- Record: org-wide defaults (OWD), role hierarchy, sharing rules, manual sharing/teams.

Core access is **grant-based and additive**; there is no generalised "deny overrides allow". Salesforce documents two narrow subtractive controls: **restriction rules** (record-level filtering) and **muting permissions** (within permission set groups). `[DOC]`

Salesforce explicitly warns that permissive OWDs are the most common source of long-term "trust debt", and that hiding a field with a page layout is not security (it still appears in reports, APIs and list views). `[DOC]`

**Shield** adds platform encryption (BYOK), event monitoring and field audit trail as a **premium** layer; FLS is access control, not encryption. `[DOC]` + `[SRC]`

### 7.3 Identity, integrations and agents

- Named-user authentication causes platform security to apply automatically to API calls; revoking a token removes access immediately. Prefer this over shared service accounts. `[DOC]`
- Salesforce recommends propagating identity with OAuth 2.0 Token Exchange rather than pooling tokens, and treating OAuth client credentials/refresh tokens as the primary attack target. `[DOC]`
- External Client Apps (ECAs) are now the registration mechanism; new Connected App creation is disabled as of Spring '26. JWT-bearer for server-to-server, web-server + PKCE for user context; Username-Password flow blocked/retiring. `[DOC]`
- **Employee agents** run in the logged-in user's context and inherit their permissions. **Customer agents** run as dedicated least-privilege Agent Users, never guest users. Apex-invoked agents can inherit system/no-sharing context — explicitly called out as a risk. `[DOC]`

### 7.4 Agentic trust

Salesforce's Well-Architected framework adds an **Agentic Trust** pillar on top of the baseline: trusted context, prompt injection, action governance and data available during reasoning. `[DOC]`

> **[ATLAS]** Adopt the four-layer model almost verbatim (org → object → field → record), with **default-private** baselines and least privilege. Improve on two points: provide a **general, explicit deny/ABAC policy layer** with auditable decisions (Salesforce's additive-only core is a structural gap), and include **agent identity as a first-class principal** with its own scopes, not an afterthought. Premium-priced encryption/audit must be baseline in ATLAS, not an upsell. `[ATLAS]`

---

## 8. AI: Agentforce, Atlas and the Trust Layer

### 8.1 Shape of the system

Agentforce is an agentic layer on the Salesforce platform, not a chatbot. Its architecture is commonly described as: `[SRC]`

- **Topics** — scope of responsibility / intent domains.
- **Actions** — what the agent may do: Flows, Apex invocable methods, APIs, prompts.
- **Guardrails** — permissions, tone, escalation, approval rules.
- **Atlas Reasoning Engine** — a reasoning/orchestration core that interprets intent, builds a multi-step plan, selects actions, retrieves grounding data and evaluates/refines results. Secondary sources describe it as a **state machine executor** that decides per node whether a model call is needed, rather than a thin LLM wrapper. `[SRC]`
- **Data Cloud / Data 360** — grounding layer with RAG over structured records and unstructured knowledge, plus zero-copy federation to external warehouses. `[SRC]`
- **Einstein Trust Layer** — a gateway around every generative call: permission-aware retrieval, dynamic grounding, data masking, zero data retention with model providers, toxicity scoring and audit trail. `[SRC]` Salesforce's own docs confirm that agent actions and LLM calls operate within governed identity and permission boundaries, with concerns specific to agents (prompt injection, action governance). `[DOC]`

Agent Builder / Agentforce Studio provide no-code definition, testing and monitoring. `[SRC]`

### 8.2 What is strong

- Agents inherit an already-mature authorisation and sharing model rather than introducing a second one. `[DOC]` + `[SRC]`
- Grounding is tied to live tenant data, not model training data. `[SRC]`
- Every model call passes through one enforceable gateway — a single place to mask, log and cut off. `[SRC]`
- Deterministic paths avoid model cost where a model is unnecessary. `[SRC]`

### 8.3 What is weak or risky

- Agent-specific risk shifts from _data access_ to _action permission_: which flows an agent may invoke, which external systems it may write to, and prompt-injection exposure. `[SRC]`
- Ungrounded topics produce plausible invented entities; success depends on explicit, verified grounding definitions. `[SRC]`
- Reasoning loops consume budget per turn; cost and latency need metering. `[SRC]`
- Cross-system context, metric definitions and lineage remain gaps outside Salesforce's own data. `[SRC]`

> **[ATLAS]** This is the single most valuable pattern for Phase 1. Design ATLAS AI as: **agent = identity + topic scope + tool allowlist + autonomy tier + budget**, behind a **Trust Gateway** through which _every_ LLM call and _every_ tool call passes. The gateway resolves tenant context, user/agent identity, retrieval permissions, masking, approval requirements and audit logging before the call. Default to **deterministic execution**; invoke a model only when reasoning is actually required. Persist a full execution trace: what was retrieved, why each action was chosen, what was changed, and who approved it. This satisfies Phase 0's agent rules directly. `[ATLAS]`

---

## 9. Infrastructure, frontend and application reach

- **Hyperforce** is Salesforce's infrastructure layer, deployed on public cloud regions (AWS-centred, expanding), with data residency zones (e.g. EU Operating Zone), multi-AZ resilience and very short maintenance windows via blue/green releases. `[DOC]`
- The UI is component-based (**Lightning Web Components**, with older Aura), with a data service layer and platform-provided base components. Salesforce also provides mobile and offline capabilities. `[DOC]` + `[SRC]`
- Salesforce's own applications are built on the same platform they sell — the strongest possible dogfooding signal. `[INF]`
- Desktop/mobile are companion clients over the same APIs and metadata, not separate products. `[INF]`

> **[ATLAS]** Phase 0 commits to web first, desktop/mobile later, and to one core for SaaS and self-hosted. Salesforce shows the client apps should be thin over shared APIs. But also note the inverse risk: if the UI becomes a generic metadata renderer, building a _good_ UX gets harder. Recommend a **real design system + typed API clients**, with metadata used for configuration and extension points — not for rendering every screen. `[ATLAS]`

---

## 10. Opportunities for ATLAS — the gaps

| Salesforce characteristic                                     | ATLAS opportunity                                                           |
| ------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Generic flex-column storage requires a reimplemented database | Typed core + narrowly scoped, indexed custom fields                         |
| Hard, uncatchable governor limits                             | Transparent budgets, graded degradation, per-tenant fairness                |
| Additive-only core access control, no general deny            | Explicit ABAC with deny + explainable decisions                             |
| Premium-priced Shield encryption/audit                        | Baseline encryption and audit for every tenant                              |
| Metadata is hard to export; self-hosting not offered          | Portable, git-versioned configuration; identical SaaS/self-hosted behaviour |
| Complex deployment, sandbox and 75% coverage rule             | Simple, reproducible, risk-based delivery pipeline                          |
| Agent risk concentrates on action permissions and grounding   | First-class agent identity, tool allowlist, approval tiers, full traces     |
| Search is eventually consistent with fallback paths           | Explicit freshness contract and observable catch-up                         |
| Cost driven by API, storage, limits and premium add-ons       | Predictable, metered usage with visible budgets                             |
| Legacy `without sharing` defaults                             | User-context-by-default for all code and agents                             |

---

## 11. What we have _not_ established (carry into next studies)

1. Whether Salesforce's UDD approach is optimal at ATLAS's target scale (startups → growing companies), versus typed tables with JSON metadata. Needs concrete workload modelling. → Document 03.
2. Exact current governor-limit numbers and how they interact with Bulk API 2.0 and Agentforce actions. → Verify against official Apex/Agentforce references.
3. How ServiceNow and HubSpot handle workflow orchestration and agent action governance differently. → Studies 3 and 4.
4. Whether a vendor-neutral context layer is preferable to Salesforce's vertically integrated Data Cloud approach. → Document 04.
5. Self-hosting patterns: how a shared core can be packaged without proprietary runtime dependencies. → Document 07.

---

## 12. Phase 1 requirements carried forward

These are **research-derived requirements**, not yet approved architecture decisions:

1. Tenant context must be propagated into every query, background job, integration call and agent execution — enforced centrally, not by convention.
2. Standard entities are strongly typed; customisation is metadata-driven but portable and index-managed.
3. Authorization is four-layer, default-private, deny-capable, and evaluated server-side on every request.
4. Agents are identities with scoped tools, autonomy tiers, budgets and a mandatory trust gateway; deterministic paths preferred.
5. APIs are versioned and API-first, with bulk, metadata, event/replay and usage-metering surfaces.
6. Event-driven automation uses publish-after-commit, replayable events and idempotent consumers.
7. Encryption and audit are baseline; secrets never hardcoded; credentials rotatable.
8. Resource budgets exist per tenant/request with observable consumption and graceful degradation.
9. Search is an explicitly eventually-consistent subsystem with a freshness contract.
10. Configuration is exportable and deployable identically in SaaS and self-hosted deployments.

---

## Sources

**Primary (vendor documentation)**

- Salesforce Architects — _Platform Multitenant Architecture_: https://architect.salesforce.com/docs/architect/fundamentals/guide/platform-multitenant-architecture.html
- Salesforce Architects — _Get Started with Fundamentals_: https://architect.salesforce.com/docs/architect/fundamentals/guide/get-started-fundamentals.html
- Salesforce Architects — _Trust (Well-Architected Framework)_: https://architect.salesforce.com/docs/architect/well-architected/guide/trust.html
- Salesforce Developers — _API Library_: https://developer.salesforce.com/docs/apis
- Salesforce Developers — _Accessing Object Data with Salesforce Platform APIs_: https://developer.salesforce.com/blogs/2024/04/accessing-object-data-with-salesforce-platform-apis
- Salesforce Developers — _Apex Developer Guide / Governor Limits_: https://developer.salesforce.com/docs/platform/apex-dev/references/apex-dev/apex-limits-tips.html
- Salesforce Developers — _Event Log File supported event types_: https://developer.salesforce.com/docs/platform/object-reference/references/eventlogfile-supported-event-types/

**Secondary (used carefully, labelled `[SRC]`)**

- Salesforce Ben — architectural deep dives; Cirra AI — Salesforce Atlas/data architecture; Atlan — Agentforce vs independent context layer; multiple community/engineering sources for governor-limit values, Shield behaviour and Platform Events semantics.

**Not verified here:** exact current numeric limits, edition-specific object/field caps, and Agentforce pricing/metering. Do not treat them as approved facts.

---

**Next study:** Microsoft — Dynamics 365 / Power Platform (Dataverse, environments, permissions, automation, Copilot Studio).
