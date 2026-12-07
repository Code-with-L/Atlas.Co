# D.8 Workflow Experience — Visual Design

**Status:** Pre-build design gate. No D.8 application code exists yet.
**Date:** 07 Dec 2026
**Authority:** `docs/product/ATLAS_BRAND_AND_DESIGN_BRIEF.md` (visual direction), `docs/product/ATLAS_APPLICATION_FLOW_SPECIFICATION.md` S-18/S-19 and D.16/D.17 (flows), `docs/product/ATLAS_PRODUCT_REQUIREMENTS_DOCUMENT.md` AR-038–AR-045.
**Mockups:** `docs/design/assets/d8/` (rendered SVG plus editable HTML sources).

## 1. Design rationale

The workflow experience is an operations workspace, not a programming surface. Three principles drive every screen:

1. **What runs is what is shown.** A published version is immutable, an execution shows the exact pinned version it ran, and an approval shows the exact normalized operation it authorises. There is no hidden canvas state between the editor and production.
2. **Structured source, not a node canvas.** The Application Flow Specification explicitly excludes a visual builder "beyond source support" (AFS D.16/S-18). The editor is therefore a sectioned form: definition, trigger, typed steps, conditions, publish review and version history. No drag-and-drop graph is designed.
3. **Honest state.** Waiting, retrying, cancelled, failed, dead-letter and unresolved-external states are visually distinct and never dressed as success. Approval-required is an ink/warning state, never a success colour.

The existing ATLAS shell is reused unchanged: white sidebar, warm ivory workspace, thin borders and restrained type. No second visual system is introduced.

## 2. Screens

### Screen 1 — Workflow list (S-18)

`workflow-list-1440.svg` (1440 × 962)

- Page title "Workflows" with a one-line purpose statement, and one primary action: **New workflow** (black primary button).
- A single white card containing search, status filter, trigger filter and a result count.
- Table columns: Workflow (name + short description), Status, Version, Trigger, Actions summary, Last run.
- Status vocabulary is restrained: `Published · enabled` (success), `Draft` (ink), `Awaiting approval` (warning), `Failed · permanent` (danger).
- A second card gives recent executions across permitted workflows, with the same status vocabulary. Transport queue state is never shown.
- Empty/loading/denied states use the shared `StatePanel` pattern (see §7).

Hierarchy: page title → primary action → definition table → execution evidence.

### Screen 2 — Workflow creation and configuration

`workflow-editor-1440.svg` (1440 × 1492)

- Header: workflow name, description of the draft, **Save draft** (secondary) and **Review & publish** (primary).
- Left column: **Definition**, **Trigger**, **Typed steps**, **Conditions**.
- Right column: **Publish** summary (current published version, draft changes, in-flight runs pinned to the old version, permission), **Version history** and the exclusions notice.
- Typed steps are rows, not nodes: number, action name, machine-readable action key, risk tier, input contract, output contract and permission. Approval-required steps carry a warning badge and state the exact-operation binding.
- A validation block appears only when something is invalid, naming the field and what must change before publish. No validation detail leaks policy internals.
- The distinction between draft and published is always visible: "Draft · based on published v3" and "v3 · immutable".

Hierarchy: identity → trigger → steps in order → conditions → publish readiness → history.

### Screen 3 — Workflow execution detail (S-19)

`workflow-execution-1440.svg` (1440 × 1126)

- Header: workflow name, pinned definition version, trigger source, correlation ID, **View audit evidence** and **Cancel workflow** (danger).
- Left column: **Execution state** (instance, pinned version, trigger, requested-by, worker principal, timestamps, current step), **Step timeline**, and **Navigation**.
- The step timeline is the core: each event has a state dot (done, active, failed, warning), title, status badge and a short factual summary with input/output references where permitted. The active approval step explains that the instance is quiesced and no mutation has occurred.
- Right column: **Approval request** with requesting principal, workflow identity/version, step, authorization reference, expiry, the exact proposed operation rendered as canonical JSON, and the fingerprint note. Actions are **Approve exact operation** and **Reject**.
- No generic confirmation dialog and no pg-boss internals.

Hierarchy: what is this run → what state is it in → what happened step by step → what decision is needed.

### Screen 4 — Approval and recovery states

`workflow-states-1440.svg` (1440 × 1718)

A two-column gallery of the states an operator will meet, each as a real card using the same tokens:

- Awaiting approval · pending
- Rejected
- Expired / invalidated (resource version changed)
- Retrying · transient
- Cancel requested
- Unresolved external outcome
- Completed
- Failed · permanent → dead letter
- Loading · neutral skeleton
- Empty
- Denied
- Error

The gallery exists to pin state semantics and colour usage before implementation; it is not a separate product screen.

### Mobile

`workflow-execution-390.svg` (390 × 1899)

Single column, collapsed sidebar replaced by the mobile header, stacked key/value pairs, wrapped action buttons, the exact-operation block scrollable within its card, and the approval actions reachable without horizontal scrolling.

## 3. Component inventory

| Component | Use | Shared? |
| --- | --- | --- |
| `AppShell` | Every screen; server-driven navigation | Existing |
| `Card` | Definition, trigger, steps, approval, history sections | Existing |
| `DataTable` | Workflow list, versions, recent executions, step history | Existing |
| `Field` | Name, description, trigger, condition, step inputs | Existing |
| `Button` | Primary/secondary/danger actions | Existing |
| `StatePanel` | Loading, empty, denied, error | Existing |
| `Notice` | Success and warning feedback | Existing |
| `Dialog` | Publish confirmation only (never a generic approval) | Existing |
| Status badge | Single status vocabulary across list/detail | Existing CSS badge classes |
| Step row | Numbered typed action summary | New, composed from Card/Field primitives |
| Timeline event | Step history with state dot | New, composed from tokens |
| Exact-operation block | Canonical JSON with fingerprint note | New, monospace surface |
| Approval action panel | D.6 approval display and decision | New, reuses D.6 contract |

No new design system is created; the new components are compositions of existing primitives and tokens.

## 4. Colour token mapping

| Semantic use | Token | Hex |
| --- | --- | --- |
| Workspace background | `color.workspace` | `#F6F7F0` |
| Sidebar, cards, dialogs | `color.surface` | `#FFFFFF` |
| Primary text, headings | `color.text.primary` | `#202020` |
| Secondary text (large/non-critical) | `color.text.secondary` | `#777777` |
| Small supporting text | `color.text.secondary.accessible` | `#6B6B6B` |
| Borders | `color.border.subtle` | `#E5E5E5` |
| Dividers | `color.divider` | `#EEEEEE` |
| Hover / neutral surface | `color.surface.secondary` | `#F5F5F5` |
| Primary buttons, emphasis | `color.emphasis` | `#1F1F1F` |
| Primary button hover | `color.action.hover` | `#333333` |
| Genuine success | `color.success.text` | `#2F7A4F` |
| Success surface | `color.success.surface` | `#E8F3EC` |
| Warning (approval, retry, unresolved) | `color.warning.text` | `#8A5A00` |
| Warning surface | `color.warning.surface` | `#FBF3E5` |
| Danger (failure, cancel) | `color.danger.text` | `#A4262C` |
| Danger surface | `color.danger.surface` | `#FBECEC` |

Approval-required uses warning or ink emphasis with an explicit label, never success. Unresolved external outcome uses warning plus the word "unresolved". No blue, purple, orange, gradient, glow or glass effect appears anywhere.

## 5. Typography

Geist Sans with the approved fallback (`Geist Sans → system-ui → sans-serif`).

| Role | Size / line height | Weight |
| --- | --- | --- |
| Page title | 24 / 32 | 600 |
| Section heading | 18 / 24 | 600 |
| Card title | 16 / 22 | 600 |
| Body | 14 / 20 | 400 |
| Compact body | 13 / 18 | 400 |
| Labels and metadata | 12 / 16 | 500–600 |
| Numeric data | 14 / 20, tabular figures | 500 |

Version numbers, counts, timestamps and fingerprints use tabular figures. Fingerprint and operation JSON use the monospace stack at 12 / 18.

## 6. Spacing, layout and responsive behaviour

- Spacing scale: 4, 8, 12, 16, 24, 32, 48 px. Cards use 20 px internal padding and 20 px gaps; sections use 12 px internal rhythm.
- Radius: 4 px for controls and badges, 6 px for cards. No pill shapes.
- Borders: 1 px `#E5E5E5`; focus is a 2 px ink outline with 2 px offset.
- Desktop (1440): 240 px sidebar, fluid content, two-column detail layouts with a 300 px minimum right rail.
- Tablet (≤ 1024): detail right rail moves below the main column.
- Mobile (390): sidebar becomes the existing mobile header; everything is one column; key/value pairs stack; tables become labelled blocks; action groups wrap; no horizontal scrolling.
- Motion: none beyond existing component behaviour; reduced motion is respected by the shell.

## 7. States

| State | Presentation |
| --- | --- |
| Loading | Neutral skeleton or `StatePanel kind="loading"`; no partial unauthorised data. |
| Empty | `StatePanel kind="empty"` with an accurate statement and a permitted action when one exists. |
| Validation | Inline field message plus a publish-review summary naming the field; no policy internals. |
| Error | `StatePanel kind="error"` with a recoverable message and correlation reference. |
| Denied | `StatePanel kind="denied"` with an opaque reference only; no field values. |
| Success | `Notice variant="success"` confirming the persisted outcome and the next permitted action. |
| Waiting | Warning badge, quiescence explanation, approval panel; no fake progress. |
| Retrying | Warning badge, attempt count, failure class, no queue internals. |
| Unresolved | Warning treatment with explicit "unresolved" text and a reconciliation action where permitted. |
| Cancelled | Ink/danger terminal state with boundary information and any compensation follow-up. |

## 8. Accessibility notes

- WCAG 2.2 AA target. `#6B6B6B` is used for small secondary text; `#777777` only where contrast permits.
- Status is conveyed by text and label, not colour alone.
- Every table has a caption; every form control has a visible label.
- Focus order follows reading order; focus is always visible.
- The approval panel's exact operation is real selectable text, not an image.
- Timeline state dots are decorative (`aria-hidden`), with state in text.
- Touch targets are at least 24 × 24 px (44 px on mobile where practical).
- Buttons that trigger destructive or consequential actions name the action ("Cancel workflow", "Approve exact operation").

## 9. Mapping to authorities

| Design element | Authority |
| --- | --- |
| Workflow list, versions, enabled state | S-18; AR-039, AR-049 pattern |
| Structured editor, no canvas | AFS D.16 "no visual builder beyond source support" |
| Typed steps and conditions | AR-041; AFS D.16 step 1 |
| Publish review, immutable versions | AR-039; AFS D.16 steps 2–3 |
| Approval step configuration | AR-042; AFS D.16 step 4 |
| Execution detail, pinned version | S-19; AR-038, AR-039, AR-045 |
| Step timeline and actor | AR-045; AFS D.17 step 5 |
| Retry/failure classification | AR-043; AFS D.17 step 4 |
| Approval panel and exact operation | S-16; AR-042, AR-053; D.6 |
| Unresolved external outcome | AFS F.10; PRD §H.6; NFR/AR-044 |
| No pg-boss internals | S-19 explicit boundary |
| Status colours | Brand brief §D.8 |
| Monochrome palette and Geist Sans | Brand brief §A.6, §D.1–D.3, §E |

## 10. Mockup inventory

| File | Dimensions | Content |
| --- | --- | --- |
| `assets/d8/workflow-list-1440.svg` | 1440 × 962 | S-18 list with statuses and recent executions |
| `assets/d8/workflow-editor-1440.svg` | 1440 × 1492 | Structured draft editor, typed steps, publish rail, version history |
| `assets/d8/workflow-execution-1440.svg` | 1440 × 1126 | S-19 execution with timeline and exact approval |
| `assets/d8/workflow-execution-390.svg` | 390 × 1899 | Mobile execution detail |
| `assets/d8/workflow-states-1440.svg` | 1440 × 1718 | Approval, recovery, failure, loading, empty, denied and error states |

Editable sources: the matching `.html` files and shared `assets/d8/mockup.css`. The SVG files embed the rendered XHTML and inline CSS, so they are both inspectable images and editable artifacts. PNG rendering was not available in this environment (no visible browser window and no headless browser or image converter installed); the SVG mockups are complete at the specified dimensions and are the documented fallback from the design gate.
