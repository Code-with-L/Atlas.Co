# Attio — Flexible Data Models and Agent-Oriented APIs

**Study 5 of 7 · ATLAS Research Library**
**Date:** 01 December 2026
**Purpose:** Understand a next-generation CRM built for startups and designed to be operated by AI agents.
**Evidence legend:** `[DOC]` vendor documentation · `[SRC]` credible third-party engineering source · `[INF]` our inference · `[ATLAS]` our recommendation (not yet approved)

---

## 0. Executive summary

Attio is the most directly relevant product benchmark for ATLAS's initial market. Its thesis is that a CRM should be **a flexible, typed system of record that both humans and AI agents can operate**.

Four findings matter:

1. **A legible flexible model.** Objects → records → attributes, with **lists/entries** as a separate process layer that does not duplicate underlying record data. Attributes are strongly typed (currency, email, domain, record reference, interaction, select, etc.), not generic strings. `[DOC]`
2. **Semantic typing as an AI advantage.** Attio explicitly argues that precise data types give an LLM a "rich semantic graph" — a currency value in USD is distinguishable from an email address. `[DOC]`
3. **Four developer surfaces shipped together:** App SDK (embedded React + server functions + workflow blocks), REST API, **hosted MCP server**, and SQL over workspace data. `[DOC]`
4. **Agents are first-class API consumers.** MCP authenticates as the actual Attio user via OAuth; reads are auto-approved and **writes require confirmation**. `[DOC]`

For ATLAS: this is strong evidence for a typed core model, a separate process/workflow layer, and a first-class MCP-style tool surface with user-scoped identity and write confirmation. `[INF]` + `[ATLAS]`

---

## 1. The data model

### 1.1 Objects, records, attributes

Attio's official documentation defines: `[DOC]`

- **Objects** — data types that store facts about customers; roughly tables in a relational database or classes in OO terms. People and Companies are enabled by default; Deal, User and Workspace are optional. Custom objects can be created in the UI or via API.
- **Records** — instances of an object (a specific person or company); roughly a row.
- **Attributes** — typed fields on objects or lists. Some are system-defined; others are user-defined. Types documented include text, number, select, currency, date, domain, email address, phone number, location, personal name, rating, actor reference, **record reference** (relationships) and **interaction** (calendar events and emails).

**Relationship attributes** are user-defined and bidirectional between any objects, rather than fixed system-level links. `[SRC]` + `[DOC]`

### 1.2 Lists and entries — the process layer

- **Lists** aggregate records to model a business process; each row is an **entry** corresponding to a single record.
- Lists can carry their **own attributes** (e.g. a deal-specific status only relevant inside a particular list) **without changing the underlying record**.
- Practitioners warn that the most common mistake is treating lists as databases: entity truth belongs on object records; lists are lenses over them. `[SRC]`

> **[INF]** This is a clean separation of concerns that ATLAS should copy: **entities own facts; workflows/processes own context**. It avoids the "one giant deal object with 40 status fields" problem and avoids duplicating records per pipeline. `[ATLAS]`

### 1.3 Typing and AI

Attio's own product writing argues that its model suits AI because: `[DOC]`

- Fields have **precise data types** rather than being stored as strings.
- Each property carries **semantic context**, so an LLM can distinguish a USD currency value from an email address or phone number.
- The model presents a **semantic graph of the business** rather than an unstructured collection of values.

Attio claims the model handles millions of records with around 50 ms latency. `[DOC]` — vendor claim, not independently verified.

> **[ATLAS]** This directly reinforces the Salesforce finding: generic flex storage forces you to rebuild typing and meaning. ATLAS's typed core should expose **type and semantic metadata to the agent runtime**, so tool schemas and grounding context are generated from the real model rather than from prompt prose. `[ATLAS]`

### 1.4 Permissions

Attio documents per-object access levels: `[DOC]`

- **Read only** — view all record data, cannot update.
- **Read and write** — view and update records.
- **Full access** — manage object settings, permissions and attributes, plus record access.

Teams grant access to groups; the guidance is to start with safe workspace defaults and grant more access to specific teams or people. `[DOC]`

> **[ATLAS]** Adopt object-level access tiers with team-based grants and safe defaults. Combine with field-level policy and explicit deny as established in earlier studies. `[ATLAS]`

---

## 2. Developer platform

Attio's developer platform consists of four surfaces: `[DOC]`

| Surface      | Purpose                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **App SDK**  | Embed TypeScript/React apps in Attio UI; run server functions with REST access; build custom workflow blocks (triggers, steps, config/outcome schemas, error handling) |
| **REST API** | JSON over HTTPS; read/write workspace data; webhooks for real-time events                                                                                              |
| **MCP**      | Hosted server letting AI clients search, read, create and update workspace data                                                                                        |
| **SQL**      | Query workspace data with SQL                                                                                                                                          |

A published OpenAPI spec and interactive explorer support client generation; there is no official standalone REST client SDK. `[DOC]` + `[SRC]`

### 2.1 Rate limits

- **100 read requests/second, 25 write requests/second** across the whole API. `[DOC]`
- The limits may be reduced during incident response, or permanently lowered for data-heavy endpoints. `[DOC]`
- Writes that auto-create referenced records count each created record as an additional write. `[DOC]`
- List records/list entries endpoints have **score-based limits**: complexity derives from sorts, filters and total record count; scores are summed across all apps and tokens over a **10-second sliding window**. `[DOC]`
- A `429` response means the request was **not processed**, so it can be safely retried — no idempotency dance required. `Retry-After` is included. `[DOC]`

### 2.2 Webhooks

- Real-time HTTP notifications for subscribed changes; used internally (e.g. Attio's Zapier integration). `[DOC]`
- Subscriptions must be unique by **target URL + event type + filter**; duplicates return `409`. `[DOC]`
- Every request is **SHA256 HMAC signed** with the webhook secret in `Attio-Signature` (duplicated as `X-Attio-Signature`). `[DOC]`
- Delivery is smoothed per target URL at **25 requests/second**; unique-subscription enforcement exists partly to avoid exhausting that limit. `[DOC]` + `[SRC]`

> **[ATLAS]** These are excellent baseline contracts: simple published numbers, safe retries, signed deliveries, duplicate-subscription protection and explicit complexity budgets for expensive queries. Adopt all of them. `[ATLAS]`

---

## 3. Agents and MCP

### 3.1 Hosted MCP server

Attio's hosted MCP server (`https://mcp.attio.com/mcp`) is documented as: `[DOC]`

- Connecting via **OAuth** — no API key; the agent authenticates **as the Attio user** with that user's workspace access.
- **Read operations are auto-approved; write operations request confirmation.**
- Capabilities include contact/company lookup, activity tracking, task management, pipeline filtering and meeting intelligence.
- Available to Claude, ChatGPT, Cursor and other MCP clients; a separate Documentation MCP lets agents search the docs.

An independent analysis reports roughly 37 tools covering records, notes, tasks, meetings/calls, emails and workspace. `[SRC]`

### 3.2 MCP vs REST for agents

Practitioner guidance draws a useful distinction: `[SRC]`

- **MCP**: fast setup, user-scoped OAuth, tool schemas managed by the vendor and changeable without the consumer redeploying.
- **REST**: stable, versioned contract; preferable for deterministic pipelines where unexpected schema changes are incidents.
- Attio's own developer docs treat these as complementary surfaces, not competing ones. `[DOC]`

### 3.3 Agent-oriented workflows

Attio's App SDK supports **workflow blocks** — custom triggers and steps with typed config and outcome schemas, deferred/resumable steps, classified errors, activation/deactivation handlers. `[DOC]` Vendor materials also describe agent-driven Workflows, Ask Attio, web research and call-intelligence agents. `[SRC]`

> **[ATLAS]** Design ATLAS to expose the same dual surface: a stable versioned API for deterministic automation and an MCP-style tool surface for agents, both resolving to the **same authorization layer**. Reads can be auto-approved; writes must be confirmable per autonomy tier. Provide durable workflow blocks with typed config/outcomes and resumable steps. `[ATLAS]`

---

## 4. Usability and product lesson

- Custom objects and attributes can be created **without code**, by non-technical users. `[DOC]` + `[SRC]`
- Lists let teams model process state without mutating records. `[DOC]`
- The importer supports all objects and attribute types, imports relationships from CSV, infers attribute mapping from headers and values, and flags issues for review in-app. `[DOC]`
- Strong developer documentation (public, interactive, OpenAPI, `llms.txt` for agents). `[DOC]` + `[SRC]`

> **[INF]** Attio shows that "flexible" does not have to mean "complex". The UX works because the model has few concepts and clear boundaries.

---

## 5. Cross-study comparison (five subjects)

| Dimension          | Salesforce                   | Microsoft                  | ServiceNow                | HubSpot                         | Attio                                       |
| ------------------ | ---------------------------- | -------------------------- | ------------------------- | ------------------------------- | ------------------------------------------- |
| Data model         | UDD, generic slots           | Typed Dataverse            | Records + domains         | Objects/properties/associations | Objects/attributes + lists as process layer |
| AI-ready typing    | Metadata but generic storage | Typed entities             | Records + knowledge graph | Properties                      | Explicit semantic types for LLM grounding   |
| Agent interface    | Agentforce + tools           | Copilot Studio + Agent 365 | Orchestrator + MCP/A2A    | Agent Builder + permission sets | Hosted MCP, user OAuth, write confirmation  |
| Extensibility      | AppExchange metadata         | Solutions/connectors       | Update sets/scoped apps   | Custom objects (API)            | Custom objects UI/API + App SDK blocks      |
| Rate model         | Governor limits              | Action metering            | Quotas                    | Tiered burst/daily + credits    | Simple RPS + complexity scores              |
| Signature strength | Platform depth               | Enterprise governance      | Orchestration rigor       | Adoption                        | Flexibility + agent-native design           |
| Signature weakness | Complexity                   | Sprawl                     | Overhead                  | Tier gating                     | Smaller ecosystem, plan caps                |

`[INF]` — synthesis.

---

## 6. Opportunities for ATLAS

| Attio characteristic                                         | ATLAS opportunity                                          |
| ------------------------------------------------------------ | ---------------------------------------------------------- |
| Generic string storage rejected in favor of typed attributes | Typed core with semantic metadata exposed to agents        |
| Lists as process layer                                       | Separate entity truth from workflow/pipeline state         |
| Four developer surfaces                                      | API + SDK + MCP + SQL/query surface from the start         |
| MCP authenticates as the user                                | Agent actions always resolve to a real user/agent identity |
| Writes require confirmation                                  | Autonomy tiers with explicit confirmation gates            |
| 429 means "not processed"                                    | Safe retry semantics documented as a contract              |
| HMAC-signed, deduplicated webhooks                           | Baseline integration security                              |
| Score-based complexity limits                                | Protect expensive queries without arbitrary request caps   |

---

## 7. Requirements carried forward

1. **Entity/process separation** — objects own facts; lists/workflows own contextual state, without duplicating records.
2. **Rich attribute types** with semantic metadata available to the agent runtime and tool-schema generator.
3. **MCP-style tool surface** alongside the stable versioned API, both resolving through the same authorization layer.
4. **User-scoped agent identity** — OAuth/token identity propagated; reads auto-approvable; writes confirmable per autonomy tier.
5. **Durable workflow blocks** with typed config/outcomes, deferred/resumable execution and classified errors.
6. **Simple published rate limits** with safe retry semantics, complexity budgets for expensive queries, and visible consumption.
7. **Signed webhooks** with duplicate-subscription protection and delivery smoothing.
8. **No-code customisation** for objects, attributes and process views, with migration-safe schema evolution.

---

## Sources

**Primary (Attio documentation and product writing)**

- Attio Docs — Objects and lists — https://docs.attio.com/docs/objects-and-lists.md
- Attio Docs — Developer platform overview — https://docs.attio.com/docs/overview.md
- Attio Docs — REST API overview — https://docs.attio.com/rest-api/overview.md
- Attio Docs — Handling rate limits — https://docs.attio.com/rest-api/guides/rate-limiting.md
- Attio Docs — Configuring webhooks — https://docs.attio.com/rest-api/guides/webhooks.md
- Attio Docs — Attio MCP — https://docs.attio.com/mcp/overview.md
- Attio Docs — App SDK workflow blocks — https://docs.attio.com/sdk/workflow-blocks/overview.md
- Attio Docs index (`llms.txt`) — https://docs.attio.com/llms.txt
- Attio Blog — _A new vision for CRM_ — https://attio.com/blog/ai-and-the-next-generation-of-CRM
- Attio Blog — _Introducing Attio Objects_ — https://attio.com/blog/introducing-attio-objects
- Attio Blog — _Permissions in Attio_ — https://attio.com/blog/permissions-in-attio

**Secondary (`[SRC]`)** — practitioner implementation guides and API comparisons. Tool counts, plan caps and latency claims should be re-verified before use in decisions.

---

**Next study:** Zoho — broad business application ecosystem, customization, integrations and pricing strategy.
