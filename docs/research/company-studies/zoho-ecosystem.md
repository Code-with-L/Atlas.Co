# Zoho — Ecosystem Breadth, Customization and Pricing Strategy

**Study 6 of 7 · ATLAS Research Library**
**Date:** 01 December 2026
**Purpose:** Understand how one vendor serves many business functions through one ecosystem, and what that model costs.
**Evidence legend:** `[DOC]` vendor documentation / product pages · `[SRC]` credible third-party source · `[INF]` our inference · `[ATLAS]` our recommendation (not yet approved)

> Research note: the web search integration was unavailable during this study, so sources were fetched directly from Zoho's official product and developer documentation. All `[DOC]` claims below are vendor-stated; marketing claims are identified as such.

---

## 0. Executive summary

Zoho is the benchmark for **breadth at low cost**: roughly 45+ applications in Zoho One, a low-code application platform (Creator), an iPaaS (Flow), and an agent platform (Zia Agents) — all offered under a bundle priced per employee with free tiers and no separate AI licence. `[DOC]`

Technical findings:

- **Breadth is the product.** Zoho One markets 45+ apps and 1,000+ integrations under one administrative and billing surface, with a unified UI and "all employee" licensing. `[DOC]`
- **Customization is a platform, not settings.** Zoho Creator offers AI-assisted app planning/building/testing (Plan Agent, Build Agent, Test Agent), visual components, Deluge scripting, auto-generated native mobile apps, regional datacenters, and cloud/AWS/Azure/GCP/on-prem/hybrid deployment. `[DOC]`
- **APIs are credit-metered with concurrency caps.** Zoho CRM uses a 24-hour rolling credit budget, per-operation credit costs, edition-based concurrency (5–25) and a sub-concurrency limit of 10 for expensive calls. `[DOC]`
- **AI is bundled and privacy-positioned.** Zia Agents run on Zoho-hosted LLMs; Zoho states AI is an inherent part of the ecosystem rather than a priced add-on, and offers a Zoho MCP surface for external assistants. `[DOC]`

For ATLAS: copy the **bundle simplicity and platform-for-customization idea**. Avoid the costs — product sprawl, inconsistent surfaces, and opaque credit-based API metering. `[INF]` + `[ATLAS]`

---

## 1. Ecosystem shape

### 1.1 Zoho One

Zoho One is positioned as "the operating system for business": 45+ apps across sales, marketing, service, finance, HR, operations, web/commerce, communication, collaboration, content and productivity, with 1,000+ interoperable integrations, centralised admin, a unified interface, and a single invoice. `[DOC]`

Vendor-stated operational claims: 99.9% uptime, TLS 1.2/1.3, free support and training, 30-day trial, all-employee licensing. `[DOC]`

### 1.2 The platform layer

Zoho Creator is the customization and app-building layer that sits alongside core systems. Its positioning is explicit: extend SAP/Oracle/other core systems with portals, workflows and custom apps rather than modifying them. `[DOC]`

Vendor-stated scale figures: 6M+ users, 40K+ businesses, 7M+ apps. `[DOC]` — marketing claim, not independently verified.

> **[INF]** This is the "one vendor, many apps" model taken furthest. It solves procurement and integration overhead, but the architecture is a portfolio of products with shared identity and connectors, not a single unified data platform. That distinction is central to ATLAS Module 6 (Studio) design. `[ATLAS]`

---

## 2. Customization: Zoho Creator

Creator's documented capabilities: `[DOC]`

- **Three build modes:** natural-language prompting with Zia Agents, ready-made visual components, or code with **Deluge** and VS Code.
- **Plan Agent** turns an idea into a business-requirement document; **Build Agent** adds modules, updates workflows and supports review of every change.
- **Test Agent** generates and runs test cases, self-heals broken tests.
- **Bring your own LLM:** Zoho's native GenAI or keys from OpenAI, Google or Anthropic; different LLMs can power different components.
- **Process automation** via visual blueprint/workflow builders.
- **1,000+ prebuilt integrations**, including SAP and Oracle.
- **Deployment choice:** Zoho Cloud, AWS, Azure, GCP, on-premise or hybrid; regional datacenters for residency.
- **Enterprise baseline:** MFA, passkeys, SSO, end-to-end encryption, SOC 2 / GDPR / HIPAA / HDS, staging and production environments, monitoring, incremental backups and disaster recovery.
- **Auto-generated native iOS and Android apps** for every built app.
- **MCP access:** users can pull data and take actions from any AI assistant.
- **External portals** for customers, vendors and partners.

Free plan: 1 user, 1 application, 250 MB, 1,000 records. `[DOC]`

> **[INF]** The "AI builds the app, human reviews every change" pattern is noteworthy: generated configuration is a draft, not a silent mutation. ATLAS Studio should adopt that review gate. `[ATLAS]`

---

## 3. Data and APIs

### 3.1 CRM API families

Zoho CRM v6 exposes: `[DOC]`

| API family        | Purpose                                               |
| ----------------- | ----------------------------------------------------- |
| Metadata APIs     | Modules, fields, layouts, custom views, related lists |
| Entity APIs       | CRUD on module entities                               |
| Composite API     | Combine up to **five** API calls in one request       |
| Bulk APIs         | Asynchronous large ingest/extract                     |
| Notification APIs | Webhooks on data changes                              |
| Query API (COQL)  | SQL-style `SELECT` over CRM records                   |

### 3.2 Credit-based limits

Zoho CRM charges **credits** per call, deducted from a 24-hour rolling budget based on operation cost. `[DOC]`

| Edition               | Base credits + per-user | Max credits |
| --------------------- | ----------------------- | ----------- |
| Free                  | 5,000                   | 5,000       |
| Standard/Starter      | 50,000 + 250/user       | 100,000     |
| Professional          | 50,000 + 500/user       | 3,000,000   |
| Enterprise / Zoho One | 50,000 + 1,000/user     | 5,000,000   |
| Ultimate / CRM Plus   | 50,000 + 2,000/user     | Unlimited   |

`[DOC]`

Per-operation costs vary significantly: ordinary calls cost 1 credit; insert/update/upsert cost 1 per 10 records; COQL queries cost 1–3 by result size; Convert Lead 5; Send Mail 20; Merge Records / Mass Change Owner 50; Bulk Write Initialize 500; Mass Convert Leads 200. `[DOC]`

**Concurrency:** edition-based simultaneous-call caps of 5 (Free) to 25 (Ultimate). A separate **sub-concurrency limit of 10** applies to expensive calls (COQL, Convert Lead, >10-record writes, Send Mail, function-invoked search, Composite). Extra credits can be purchased pay-as-you-go; `X-API-CREDITS-REMAINING` appears after 50% daily usage. `[DOC]`

**Integration tasks** invoked from Deluge functions consume API credits too, closing a common bypass. `[DOC]`

> **[INF]** The credit model is internally coherent but hard for customers to predict: complexity, batching, edition and concurrency all interact. ATLAS should expose one simple, transparent budget rather than a multi-dimensional tariff. `[ATLAS]`

---

## 4. AI: Zia Agents

Zoho's agent platform comprises: `[DOC]`

- **Agents Store** — 100+ prebuilt agents across an ecosystem of 60+ apps.
- **Agent Studio** — low-code creation, testing and deployment of custom agents.
- **Zoho LLMs** — Zoho-hosted models purpose-built for business, with Zoho's privacy policies.
- **Zoho MCP** — connect ChatGPT/Claude and other LLMs to Zoho's APIs, data models and actions.

Zoho's stated AI position: a shared data model, owned technology stack and broad application portfolio; AI offered as an inherent part of the ecosystem rather than expensive per-use licences; data trained on and run on customer data without exposure to external vendors' models. `[DOC]` — vendor claims.

**Creator-side AI:** deployed agents act on app data and processes proactively; document/image models extract keywords, analyse sentiment and detect objects; a conversational layer inside apps is governed by the configured access controls. `[DOC]`

> **[INF]** Zoho's "own the full stack, bundle AI, protect privacy" strategy is a credible differentiator against credit-metered AI. ATLAS's self-hosted commitment makes the same promise achievable: AI that runs on tenant-controlled infrastructure with locally metered consumption. `[ATLAS]`

---

## 5. Integration: Zoho Flow

Zoho Flow is an iPaaS with: `[DOC]`

- 1,000+ cloud and on-prem applications, including Zoho apps, third-party SaaS, AI platforms and ERPs.
- Triggers from **polling APIs, webhooks, templated emails and RSS feeds**.
- An **on-prem agent** for hybrid integrations.
- Natural-language workflow generation via Zia, refined in a drag-and-drop builder.
- **Zia Utilities** (rephrase, summarise, extract) and agentic actions that choose a course based on real-time context.
- Custom functions in Deluge.
- Monitoring: restart whole workflows, rerun specific parts, step-level visibility.
- Multiple organisations with folders and user access controls.
- Free plan: 100 automation tasks/month.

> **[ATLAS]** The trigger taxonomy (polling, webhook, email, RSS) and the ability to rerun partial workflows are good operational features. Include partial replay and step-level history in ATLAS Workflow. `[ATLAS]`

---

## 6. Commercial model

- Zoho One uses **all-employee pricing** with one invoice; free trials and free tiers across products. `[DOC]`
- Creator has a free plan and per-user plans plus a "Flex" custom plan. `[DOC]`
- Flow has a free tier with 100 tasks/month. `[DOC]`
- AI is bundled rather than separately licensed (vendor position). `[DOC]`
- API capacity is credit-metered with paid add-ons. `[DOC]`

**Strength:** extremely low friction to start; predictable bundle cost.
**Weakness:** credit complexity and product sprawl; capability spread across many separate products with different UIs and limits. `[INF]`

---

## 7. Cross-study comparison (six subjects)

| Dimension          | Salesforce         | Microsoft           | ServiceNow              | HubSpot            | Attio                      | Zoho                                    |
| ------------------ | ------------------ | ------------------- | ----------------------- | ------------------ | -------------------------- | --------------------------------------- |
| Core model         | Metadata kernel    | Typed Dataverse     | Instance + domains      | Objects/properties | Objects/attributes + lists | Portfolio of apps + Creator platform    |
| Breadth source     | One platform       | Composition toolkit | One platform            | One CRM + hubs     | One CRM                    | Many apps, one bundle                   |
| Customization      | Metadata/Apex      | Solutions/Dataverse | Update sets/scoped apps | Custom objects     | No-code objects/attributes | Creator (AI + visual + Deluge)          |
| AI economics       | Bundled/credit mix | Copilot licensing   | Control Tower           | Credits            | Included                   | Bundled, no separate AI licence (claim) |
| API metering       | Governor limits    | Action limits       | Quotas                  | Tiered RPS/daily   | RPS + complexity scores    | 24h credits + concurrency               |
| Self-hosting       | No                 | No                  | No                      | No                 | No                         | Yes (Creator: on-prem/hybrid/clouds)    |
| Signature strength | Platform depth     | Governance          | Orchestration           | Usability          | Flexibility                | Price + breadth + deployment choice     |
| Signature weakness | Complexity         | Sprawl              | Overhead                | Tier gating        | Ecosystem size             | Product sprawl, credit complexity       |

`[INF]` — synthesis.

---

## 8. Opportunities for ATLAS

| Zoho characteristic                          | ATLAS opportunity                                            |
| -------------------------------------------- | ------------------------------------------------------------ |
| Many apps with separate UIs                  | One consistent design system across every module             |
| AI builds apps but humans review each change | Generated configuration always lands as a reviewable draft   |
| On-prem/hybrid deployment for Creator        | Self-hosted parity as a first-class, tested deployment mode  |
| Own-stack AI bundled without per-use fees    | Predictable AI cost; locally metered in self-hosted mode     |
| Multi-dimensional credit/concurrency tariff  | One transparent budget with visible consumption              |
| Partial workflow replay                      | Step-level history and replay in ATLAS Workflow              |
| Free tiers drive adoption                    | Generous local/free tier without crippling core capabilities |
| 1,000+ connectors across products            | Curated, governed integration registry with typed contracts  |

---

## 9. Requirements carried forward

1. **One design system across all modules** — no product-by-product UI divergence.
2. **Generated configuration as reviewable drafts** — AI suggestions never apply silently.
3. **Deployment parity** — cloud and self-hosted run the same core with configuration adapters.
4. **Bundled AI with transparent cost** — no opaque per-use credits; tenant-controlled budgets.
5. **Single, visible usage budget** rather than interacting credit/concurrency/complexity dimensions.
6. **Workflow replay** — step-level history, partial reruns and restart.
7. **Trigger taxonomy** — webhook, schedule, event and polling sources with an on-prem/hybrid bridge where needed.
8. **Governed integration registry** — typed connector contracts and credential scoping.

---

## Sources

**Primary (Zoho official product and developer pages)**

- Zoho One — https://www.zoho.com/one/
- Zoho Creator — https://www.zoho.com/creator/
- Zoho Zia — https://www.zoho.com/zia/
- Zoho Zia Agents — https://www.zoho.com/zia/agents/
- Zoho CRM API v6 documentation — https://www.zoho.com/crm/developer/docs/api/v6/
- Zoho CRM API Limits — https://www.zoho.com/crm/developer/docs/api/v6/api-limits.html
- Zoho Flow — https://www.zoho.com/flow/

**Secondary** — none relied upon for factual claims in this study; web search was unavailable and all claims come from primary vendor pages.

---

**Next study:** monday.com — work management, configurable boards, automation, dashboards and app building.

After that, the research synthesis documents (02–09) can be written from all seven studies.
