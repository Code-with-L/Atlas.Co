# ATLAS — Product Decisions Record

**Status:** Confirmed — do not reopen without an explicit, documented product-lead decision.
**Date:** 01 Dec 2026
**Authority:** Product-lead confirmation in the product-planning conversation.
**Source note:** the original Phase 0 specification was confirmed by the product lead in conversation and **was not available as a repository file**. No original Phase 0 document has been fabricated. Its approved content is recorded here and reproduced in `PHASE_1_REQUIREMENTS.md` §1–2.

---

## PD-01 — Initial market

**Decision:** Startups are the initial target market, with an architecture able to accommodate larger organisations later.
**Consequence:** startup-friendly onboarding and pricing; no enterprise-only complexity in the first release.

## PD-02 — Product strategy

**Decision:** Build a modular business operating platform, not a CRM clone. Business applications share one data, identity, permission, workflow and agent foundation.
**Consequence:** no module may create its own identity, audit or workflow subsystem.

## PD-03 — AI strategy

**Decision:** Agent-first. Agents are managed platform resources with identities, permissions, tools, context, lifecycle and execution history. They are not chat interfaces attached to an LLM.
**Consequence:** trust gateway, tool-level authorization, approval tiers, budgets, execution traces — requirements AR-011, AR-012, AR-049–AR-056.

## PD-04 — Deployment strategy (long-term)

**Decision:** Both managed SaaS and customer-controlled/self-hosted deployment are supported as a strategic direction, on one shared core with configuration/infrastructure adapters.
**Consequence:** design-for-later constraints AR-003, AR-081, AR-082; no proprietary primitives in core.

## PD-05 — Deployment scope (first release)

**Decision:** Full enterprise self-hosting is **excluded** from the first release (Phase 0 §15). The strategic direction in PD-04 does not authorise delivering self-hosting in the initial release.
**Consequence:** operational self-hosting is AR-095 (Future); no first-release self-hosted deliverable.

## PD-06 — Application strategy

**Decision:** Web-first, desktop later. The first and only first-release client is web. A future desktop client must reuse the same backend APIs, business logic, identity and permissions. No two-client build in the first release.
**Consequence:** AR-037 (P0 responsive web), AR-088 (P2 future shells). The "desktop-first" wording found in external research is rejected.

## PD-07 — Initial-release capabilities (Phase 0 §14)

**Decision:** Exactly these 12 capabilities constitute the first usable release:

1. Organisation registration
2. Authentication
3. Workspace
4. Teams and permissions
5. Customer and company records
6. Leads and opportunities
7. Pipelines
8. Activities and tasks
9. Dashboard
10. Functional AI agent
11. Basic workflow
12. Audit history

**Consequence:** No additional application or module is added without explicit product-lead approval. Phase 0 §15 exclusions remain in force.

## PD-08 — Quality bar

**Decision:** Every included capability must be functional, persistent and tested; no fake functionality, disconnected modules, unrestricted agents, tenant leakage, hardcoded credentials, untracked schema changes or undocumented critical logic.
**Consequence:** AR-073, AR-078, AR-080, NFR-01–08.

## PD-09 — Minimum activities and tasks

**Decision:** The first-release minimum for capability 8 is defined as follows:

**Tasks**

- Create, view, edit and complete tasks.
- Every task belongs to one organisation and workspace.
- Tasks have a required title.
- Description is optional.
- Tasks can be assigned to an authorised organisation member.
- Unassigned tasks are permitted.
- Due date is optional.
- A task may be associated with a relevant business record.
- Task status is Open or Completed.
- A task is overdue when it has a due date before the current local date and is not completed.
- All mutations pass authorization and generate appropriate audit evidence.

**Activities**

- Users can manually record notes, calls, meetings and email interactions.
- Email interactions are manually logged records, not sent emails.
- Each activity records its type, summary, actor, timestamp and related business record where applicable.
- Activities appear chronologically in the context of their related records.
- Relevant agent and workflow execution events can appear in activity history.
- Activity history must not be represented as a substitute for the immutable audit trail.

**Explicit first-release exclusions**

- Integrated email sending or synchronization.
- Calendar-provider integrations.
- Automated notification delivery and reminders.
- Recurring tasks.
- Advanced task automation.

**Consequence:** This establishes a minimum useful capability without promoting AR-024, AR-036 or other P1 requirements to P0. Original AR wording, priorities and acceptance criteria remain unchanged.

## PD-10 — First-release dashboard metrics

**Decision:** The dashboard must contain four live areas with these product-level metric definitions:

**Pipeline**

- Count of open opportunities grouped by pipeline stage.

**Tasks**

- Count of open tasks.
- Count of overdue tasks.

**Recent activity**

- Chronological display of the latest activity entries.
- Show activity type, actor, timestamp and related record where permitted.

**Agent and workflow outcomes**

- Recent agent and workflow executions.
- Visible execution status, including running, awaiting approval, completed and failed where applicable.

**Shared dashboard rules**

- All values must be derived from persisted live records.
- All queries must respect organisation, workspace and record-level permissions.
- No hardcoded or placeholder metrics.
- Empty states must accurately represent the absence of data.
- Dashboard metrics must not expose records the user cannot access.
- No arbitrary business-performance targets or claims.

**Consequence:** This resolves the product-level metric definitions for AR-032. No performance, freshness or latency guarantee is invented; those remain separate technical decisions.

---

## Linked documents

- `docs/product/PHASE_1_REQUIREMENTS.md` — canonical requirements baseline (§1 links to this record)
- `docs/product/PHASE_1_REQUIREMENTS_REMEDIATION.md` — changes and justifications
- `docs/product/REQUIREMENT_TRACEABILITY_MATRIX.md` — AT-R01–100 dispositions
- `docs/product/PHASE_1_READINESS_REPORT.md` — readiness assessment
- `docs/architecture/` — Phase 2 discovery (this record constrains all architecture work)
