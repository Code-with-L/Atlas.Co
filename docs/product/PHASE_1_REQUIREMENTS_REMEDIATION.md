# ATLAS Phase 1 — Requirements Remediation Report

**Date:** 01 Dec 2026
**Status:** Completed documentation/analysis task. No application code, schema, stack or architecture produced.

---

## 1. What was inspected

Files read directly from `C:\Users\leon2\Downloads\salesforce.com`:

| File                                               | Purpose in inspection                                       |
| -------------------------------------------------- | ----------------------------------------------------------- |
| `docs/product/PHASE_1_REQUIREMENTS.md` (v1.0)      | Canonical baseline under audit                              |
| `docs/research/reconciliation.md`                  | Reported conflicts, external claims                         |
| `docs/research/external/chatgpt-studies-digest.md` | External research digest, AT-R range references             |
| `docs/research/README.md`                          | Library index and study status                              |
| `docs/research/company-studies/*.md` (6 studies)   | Original research evidence                                  |
| `ATLAS_Research_Review_Package.pdf/.docx`          | Confirmation of compiled corpus only — not used as evidence |

Product-lead-supplied Phase 0 specification (§§14–15 and decisions) was available in the conversation, **not as a repository file**. The original ChatGPT research message containing AT-R25–AT-R100 wording was also available in the conversation, not as a file.

**Missing source material (explicitly recorded):**

1. No `PHASE_0_PRODUCT_FOUNDATION.md` (or equivalent) exists in the repository. Phase 0 content is reproduced in the v1.0 requirements document §2 and the external digest; this is a reproduction, not the authoritative file.
2. No original AT-R register exists as a file. Only three range references exist in the repository. Individual AT-R01–AT-R24 wording was never supplied anywhere and is unrecoverable.
3. AT-R25–AT-R100 wording exists only in the product-lead's pasted ChatGPT research (conversation), now transcribed into the traceability matrix with that provenance.
4. No ADRs, decision records, earlier requirement drafts or AT-R mapping file exist.

---

## 2. Actual state before remediation (verified by direct parsing)

| Item                              | Previously reported | Actual                                                       |
| --------------------------------- | ------------------- | ------------------------------------------------------------ |
| AR requirements                   | 94                  | **94** (AR-001–AR-094, no gaps)                              |
| NFRs                              | 8                   | **8**                                                        |
| P0                                | 45                  | **45**                                                       |
| P1                                | 38                  | **38**                                                       |
| P2                                | 6                   | **6**                                                        |
| Future                            | 1                   | **5** (AR-031 + AR-069–AR-072 — earlier report undercounted) |
| P0+P1                             | 83                  | **83**                                                       |
| P0/P1 lacking acceptance criteria | 31                  | **31** (exact IDs verified)                                  |
| AT-R register available           | implied 25–100      | **No register file; only range references**                  |

The reported 31 missing acceptance criteria was accurate; the earlier "94 requirements" was accurate; the "1 Future" count was wrong (5). The four reported conflicts were checked against actual wording below.

---

## 3. Reported conflicts — findings

### 3.1 AR-081 versus Phase 0 §15 — **genuine, resolved**

- **Actual AR-081 (v1.0):** "One core artefact runs in managed SaaS and customer-controlled deployment via configuration adapters." P0, no acceptance criteria.
- **Actual Phase 0 §15:** excludes "Full enterprise self-hosting" from the initial release; §8 commits to both models long-term with shared core and configuration/infrastructure adapters.
- **Diagnosis:** the requirement mixed a **design constraint** with a **future capability**. Making it P0 would have silently expanded first-release scope.
- **Resolution:** narrowed AR-081 to P2 design-for-later ("first-release design must not prevent future customer-controlled deployment"; acceptance = architecture review + static dependency scan). Operational self-hosting moved to new **AR-095 (Future)**. Strategic commitment preserved; no Phase 0 decision changed.
- **Consequences:** no first-release self-hosted deliverable; self-hosted licensing (AR-092) and customer-controlled keys remain future. First release still proves portability through AR-082 (no proprietary primitives).

### 3.2 AR-003 versus AR-087 — **genuine duplication, resolved**

- AR-003 (P1): shared SaaS default + documented dedicated/self-hosted path, identical logic and configuration portability.
- AR-087 (P2): shared, dedicated and customer-managed tiers with identical feature semantics.
- **Diagnosis:** same isolation-tier concept at two priority levels; AR-087 added no distinct behaviour.
- **Resolution:** AR-087 **superseded** and merged into AR-003. AR-003 moved to P2 design-for-later with a narrower first-release obligation (architecture review). Traceability from AT-R25, AT-R99 and former AR-087 retained.

### 3.3 Other contradictions/duplications found (not previously reported)

| Issue                                                          | Diagnosis                                                                        | Resolution                                                                             |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| AR-004 bundled dev/test/prod promotion gates with "Workspace"  | Scope creep: §14 approves _Workspace_, not promotion environments                | AR-004 narrowed to workspace separation (P0); promotion gates split to new AR-096 (P2) |
| AR-006 required portable config export/import in first release | Not among the 12 capabilities                                                    | AR-006 narrowed to tenant-scoped config (P0); portability split to AR-097 (P2)         |
| AR-020 required tenant-defined custom objects in first release | §15 excludes a full application builder; custom objects not in §14               | AR-020 narrowed to typed core fields (P0); custom objects split to AR-099 (Future)     |
| AR-032/034/100 dashboard overlap                               | AR-034 and dashboard-related AT-Rs overlapped                                    | AT-R51 + AT-R100 merged into AR-034 (P2); first-release dashboard remains AR-032 (P0)  |
| AR-045/054/073 history overlap                                 | Workflow history, agent trace and audit trail are distinct but were not scoped   | Scope statements added; all three retained                                             |
| AR-011/012/049/052/064 agent overlap                           | Identity, tool authz, resource model, tool design and MCP are different concerns | Boundaries stated; retained                                                            |
| AR-083/084/085 deployment items at P1                          | Imply post-release implementation without decision                               | Moved to P2 design-for-later                                                           |
| AR-089–094 commercial items at P1                              | No commercial capability in the 12 approved capabilities                         | Moved to Future/P2 with rationale                                                      |
| "All seven studies verified" claim                             | monday.com study was never independently run                                     | Recorded in readiness report and research gaps                                         |

---

## 4. Reclassifications (previous → proposed)

| ID     | Previous                  | Proposed      | Reason                                                              | Dependencies / consequence                                 |
| ------ | ------------------------- | ------------- | ------------------------------------------------------------------- | ---------------------------------------------------------- |
| AR-003 | P1                        | P2            | Merged with AR-087; strategic but not first-release                 | Preserves §8 commitment; no delivered deployment tiers now |
| AR-004 | P0 (incl. promotion)      | P0 (narrowed) | §14 approves Workspace only                                         | Promotion deferred to AR-096                               |
| AR-006 | P0 (incl. export/import)  | P0 (narrowed) | Portability not in §14/§15                                          | Export/import deferred to AR-097                           |
| AR-020 | P0 (incl. custom objects) | P0 (narrowed) | §15 excludes application builder                                    | Custom objects deferred to AR-099                          |
| AR-034 | P1                        | P2            | Composable dashboards beyond first release                          | AT-R51/AT-R100 merged here                                 |
| AR-037 | P1                        | **P0**        | Web-first first release must be responsive                          | Foundational, not a new capability                         |
| AR-047 | P1                        | P2            | AI-generated workflow drafts are advanced                           | No first-release implementation                            |
| AR-048 | P1                        | P2            | Partial replay is advanced recovery                                 | Deferred with AR-043 basic handling retained               |
| AR-057 | P1                        | P2            | Multi-agent orchestration beyond one functional agent               | Minimal single-agent path retained in AR-049               |
| AR-058 | P1                        | P2            | Advanced inventory beyond minimal agent registry                    | Minimal registry retained in AR-049                        |
| AR-062 | P0                        | P2            | External webhooks not among 12 capabilities                         | Internal triggers retained in AR-040                       |
| AR-064 | P1                        | P2            | MCP surface is a later integration                                  | Design constraint retained; AT-R81 mapped here             |
| AR-068 | P1                        | P2            | On-prem bridge follows self-hosting                                 | Deferred with AR-095                                       |
| AR-074 | P0 (incl. customer keys)  | P0 (narrowed) | Baseline encryption foundational; customer keys follow self-hosting | Customer keys moved to AR-095 scope                        |
| AR-080 | P1                        | **P0**        | §16/§11.7 require tested capabilities                               | CI gate blocks release                                     |
| AR-081 | P0                        | P2            | See §3.1                                                            | AR-095 created                                             |
| AR-083 | P1                        | P2            | Residency is configuration design                                   | No first-release region feature                            |
| AR-084 | P1                        | P2            | Upgrade design follows deployment                                   | —                                                          |
| AR-085 | P1                        | P2            | Migration tooling design follows schema evolution                   | AR-023 basic evolution retained                            |
| AR-087 | P2                        | Superseded    | Duplicate of AR-003                                                 | Trace retained                                             |
| AR-089 | P1                        | Future        | No commercial capability in scope                                   | —                                                          |
| AR-090 | P1                        | P2            | Metering design constraint only                                     | —                                                          |
| AR-091 | P1                        | Future        | Pricing decision not made                                           | —                                                          |
| AR-092 | P2                        | Future        | Follows self-hosting                                                | —                                                          |
| AR-094 | P1                        | P2            | Usage reporting design only                                         | —                                                          |

**P0 count is still 45** — not reduced for appearance: two P1 items were promoted (AR-037, AR-080) and two P0 items narrowed/deferred (AR-062, AR-081). Every change has a product justification above.

---

## 5. Merges, splits, exclusions, supersessions

- **Merged:** AR-087 → AR-003; AT-R46 + AT-R57 → AR-047; AT-R48 + AT-R68 → AR-014; AT-R51 + AT-R100 → AR-034; AT-R69 + AT-R82 → AR-083; AT-R81 + AT-R97 → AR-064; AT-R85 → AR-021/AR-033; AT-R88 → AR-019/AR-034; AT-R91 → AR-057; AT-R98 → AR-013.
- **Split:** former AR-081 → AR-003 + AR-095; former AR-004 → AR-004 + AR-096; former AR-006 → AR-006 + AR-097; former AR-020 → AR-020 + AR-099; AT-R34 → AR-045 + AR-054; AT-R60 → AR-043 + AR-045 + AR-048; AT-R38 → AR-050 + AR-056; AT-R47 → AR-061 + AR-062 + AR-070; AT-R78 → AR-040 + AR-062; AT-R25 → AR-003 + AR-095.
- **Superseded:** AR-087.
- **Excluded from first release (not deleted):** AR-031, AR-069–072, AR-089, AR-091–093, AR-098, AR-099 (and previously deferred AR-047, AR-057, AR-058, AR-062, AR-064, AR-068, AR-081, AR-083–085, AR-090, AR-094).
- **Newly introduced (explicitly labelled):** AR-095–AR-099.

---

## 6. Acceptance criteria completion

All **66 P0+P1 requirements now have testable acceptance criteria** (precondition, trigger, expected result, failure/edge where relevant, observable pass/fail and verification method). Previously 31 lacked them. No arbitrary numeric targets were invented; where a target is needed (latency, budgets, RPO/RTO, recursion cap), it is listed as an unresolved decision.

All 8 NFRs now have a measurable verification approach; NFR-01's exact coverage threshold is explicitly unresolved.

---

## 7. What remains unresolved

1. AT-R01–AT-R24 original wording — source unavailable; no fabrication attempted.
2. Phase 0 authoritative source file absent from repository.
3. All technology choices (database, workflow engine, AI runtime, frontend, desktop shell).
4. Numeric limits: latency, budgets, recursion cap, RPO/RTO, coverage threshold.
5. First-release dashboard metrics and pricing points.
6. Which self-hosting facets follow after first release.
7. Independent monday.com study and several external claims (see readiness report).

---

## 8. Why the baseline is now coherent

- Authority is explicit: Phase 0 decisions are unchanged; contradictions were resolved by narrowing requirements, not by rewriting Phase 0.
- The 12 approved capabilities remain represented and mapped to requirements; no new application or module was added.
- Strategic SaaS + self-hosted direction is preserved as a design constraint plus a future capability, not as first-release scope.
- Web-first is explicit; desktop is a future client over shared APIs (AR-037, AR-088).
- Every P0/P1 requirement is verifiable; every requirement has traceability or an explicit origin label.
- Settled decisions are separated from unresolved ones and from research gaps.
- No stack or architecture was selected.
