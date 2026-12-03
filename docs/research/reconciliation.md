# Research reconciliation — verified library vs external ChatGPT input

**Date:** 01 Dec 2026
**Purpose:** Record conflicts and unverified claims before any of this feeds architecture or stack decisions.

---

## 1. Direct conflicts with locked Phase 0

| #   | External claim                                                                                                                   | Phase 0 reality                                                                                                                                                                                                                                                          | Resolution                                                                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | HubSpot study §3: _"our desktop-first strategy could easily become an excuse to build an enormous administrative interface."_    | Phase 0 locks **web first**; desktop and mobile are later, reusing shared logic.                                                                                                                                                                                         | **Reject the wording.** This is the same error flagged in the Gemini review. Web-first stands; desktop is a shell over shared APIs, never a separate logic path. |
| 2   | Synthesis: _"we have not yet locked which initial business applications ATLAS will actually ship with… resolve during Phase 1."_ | **Phase 0 §14 (Initial Product Scope)** already locks it: org registration, auth, workspace, team/permissions, customer & company records, leads & opportunities, pipelines, activities/tasks, dashboard, functional AI agent, basic workflow automation, audit history. | **Reject.** §14 is the baseline. Phase 1 may refine detail, not reopen the scope decision without a documented change.                                           |
| 3   | Gemini review: _"Phase 0 answer said desktop"_                                                                                   | No such answer in our record.                                                                                                                                                                                                                                            | **Reject.** Both external sources appear to have carried the same mistake.                                                                                       |

---

## 2. Claims not verified in our own dossiers

These are plausible but absent from our verified research. They are kept in the external digest but **must not be written into architecture as fact** without a source check.

### ServiceNow (ChatGPT study 03)

- RaptorDB / HTAP replacement of MariaDB — not in our ServiceNow dossier (which used the official markdown docs repo).
- AI Control Tower "instant kill switches" and "recursion limits" — our verified source places recursion caps and process plans in **Workflow Studio**, not Control Tower. Attribution likely wrong.
- "Agents cannot touch raw tables" — a design claim, not documented platform behaviour we verified.

### HubSpot (ChatGPT study 04)

- Vitess on Kubernetes, HBase + Kafka feature store — we researched none of HubSpot's internal infrastructure.
- Breeze grounding "directly in object associations and the feature store" — unverified.
- Published prices and credit allowances — plausible, but volatile; re-verify before commercial use.

### Attio (ChatGPT study 05)

- "Agentic revenue" October 2026 announcement, Universal Context layer — unverified.
- SQL Engine and Postgres-compatible endpoint in **beta** — partially corroborated: our Attio dossier confirms a **SQL** developer surface in the official docs; beta status and live connector need verification.
- The caution that some capabilities are new/beta is **good practice** and should be retained.

### monday.com (ChatGPT study 07)

- We have **not run our own monday.com study**. Everything here is external and unverified.
- Notably this source does **not** assert the Gemini claims about mondayDB or "unified GraphQL prevents over-fetching" — treat Gemini's monday section as even weaker.

### Zoho (ChatGPT study 06)

- Broadly consistent with our Zoho study (which came from primary vendor pages).
- Pricing figures and "50+ applications" vs our "45+" are version-dependent; do not fix as constants.

---

## 3. Register provenance

- ChatGPT's register runs **AT-R25 → AT-R100**; AT-R01–AT-R24 were not supplied.
- Our verified dossiers each carry their own "requirements carried forward" lists, not AT-R IDs.
- **Action:** build one canonical, deduplicated register in `docs/product/PHASE_1_REQUIREMENTS.md`; treat AT-Rxx as _source references_, not canonical IDs.

---

## 4. What the external research gets right (retain)

- Eight recurring principles: shared business data, modular apps, configurable data/workflows, central identity+authz, durable workflows, agents as platform participants, extensibility, governance + deployment portability.
- Automation vs agent distinction; AI-generated workflows as reviewable drafts.
- Views vs lists vs objects separation; process-specific attributes without polluting core records.
- Workflow versioning and preserved versions for in-progress executions.
- Tool-level authorization and idempotency for retried agent actions.
- "Build foundations that make many applications possible, not many applications first."
- Central identity, central admin, one extension framework, one consistent design language.

---

## 5. Decisions

1. External ChatGPT research is **accepted as input, not as evidence**.
2. Phase 0 remains authoritative; the two contradictions above are rejected.
3. Canonical requirements register to be created next, with source mapping and acceptance criteria.
4. Stack and architecture remain **unlocked** pending the canonical requirements baseline.
