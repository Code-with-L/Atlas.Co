# ATLAS Research Library

Purpose: study companies that have already solved parts of ATLAS's problems, separate **documented fact** from **inference** and **recommendation**, and use the findings to justify ATLAS's own architecture rather than picking a stack by habit.

**Product authority:** confirmed decisions are recorded in [`docs/product/PHASE_1_REQUIREMENTS.md`](../product/PHASE_1_REQUIREMENTS.md) and [`docs/product/PRODUCT_DECISIONS.md`](../product/PRODUCT_DECISIONS.md). Research never overrides approved product decisions.

Status: **research phase — no implementation authorised yet** (Phase 0 approved; Phase 1 pending review).

## Index

| #   | Document                          | Status  | Notes                                                                               |
| --- | --------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| 01  | Competitive Landscape             | Pending | Seven subjects: Salesforce, Microsoft, ServiceNow, HubSpot, Attio, Zoho, monday.com |
| 02  | Architecture Benchmark            | Pending | Feeds from company deep-dives                                                       |
| 03  | Database & Multi-tenancy Research | Pending |                                                                                     |
| 04  | AI Agent Architecture Research    | Pending |                                                                                     |
| 05  | Workflow & Automation Research    | Pending |                                                                                     |
| 06  | Security & Enterprise Research    | Pending |                                                                                     |
| 07  | Technology Stack Comparison       | Pending | Requirements first, candidates second                                               |
| 08  | ATLAS Architecture Proposal       | Pending | Research-justified                                                                  |
| 09  | Architecture Decision Records     | Pending | Approved decisions only                                                             |

## Company studies

| Company                                   | Study                                                              | Status                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Salesforce                                | Multi-tenancy, metadata, extensibility, APIs, security, Agentforce | **Complete** — [salesforce-architecture.md](company-studies/salesforce-architecture.md)   |
| Microsoft (Dynamics 365 / Power Platform) | Dataverse, environments, permissions, Copilot Studio               | **Complete** — [microsoft-power-platform.md](company-studies/microsoft-power-platform.md) |
| ServiceNow                                | Workflow engine, orchestration, AI agents, governance              | **Complete** — [servicenow-platform.md](company-studies/servicenow-platform.md)           |
| HubSpot                                   | Unified CRM, usability, onboarding, Breeze                         | **Complete** — [hubspot-platform.md](company-studies/hubspot-platform.md)                 |
| Attio                                     | Flexible data model, modern CRM UX, APIs/MCP                       | **Complete** — [attio-platform.md](company-studies/attio-platform.md)                     |
| Zoho                                      | Broad ecosystem, customization, pricing                            | **Complete** — [zoho-ecosystem.md](company-studies/zoho-ecosystem.md)                     |
| monday.com                                | Configurable boards, automation, dashboards                        | Pending                                                                                   |

## Evidence legend used across the library

- **[DOC]** — stated in the vendor's own public documentation.
- **[SRC]** — stated by a credible third-party engineering source; verify against primary docs before relying on exact numbers.
- **[INF]** — our inference from the above; not a vendor claim.
- **[ATLAS]** — our recommendation for ATLAS; a proposal, not yet an approved decision.
