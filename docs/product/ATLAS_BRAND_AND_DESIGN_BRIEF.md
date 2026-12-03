# ATLAS — Brand & Design Brief

**Version:** 1.0  
**Status:** Authoritative design definition for the first-release web application.  
**Date:** 02 Dec 2026  
**Product authority:** `docs/product/ATLAS_PRODUCT_REQUIREMENTS_DOCUMENT.md` v1.1, `docs/product/ATLAS_APPLICATION_FLOW_SPECIFICATION.md` v1.0 and `docs/product/PRODUCT_DECISIONS.md` PD-01–PD-10.  
**Document type:** Brand, visual language and design-system authority for the forthcoming Implementation Plan.

---

## A. Document control

### A.1 Purpose

This brief establishes ATLAS's brand identity, visual direction, design principles, tokens and interface standards. It translates the approved BizLink visual reference into a practical, consistent design system that can guide later implementation without creating or styling screens.

It does not author final screens, mockups, CSS, component code, icon assets, font files, frontend packages or implementation sequencing.

### A.2 Audience

- Product lead and brand reviewers.
- Designers and design-system authors.
- Implementation planners and frontend reviewers.
- Accessibility and quality reviewers.
- Anyone evaluating future ATLAS screens for consistency.

### A.3 Authoritative references

| Source                                                      | Role                                                               |
| ----------------------------------------------------------- | ------------------------------------------------------------------ |
| `docs/product/ATLAS_PRODUCT_REQUIREMENTS_DOCUMENT.md` v1.1  | Product scope, NFR-08, UX principles and requirement traceability. |
| `docs/product/ATLAS_APPLICATION_FLOW_SPECIFICATION.md` v1.0 | Approved journeys, screens, states and interaction behaviour.      |
| `docs/product/PRODUCT_DECISIONS.md` PD-01–PD-10             | Locked product direction and minimum capability decisions.         |
| `docs/architecture/ATLAS_ARCHITECTURE_BLUEPRINT.md`         | Experience module boundary, trust and audit separation.            |
| `docs/architecture/DOMAIN_BOUNDARIES.md`                    | Experience ownership of web SPA, design system and views.          |
| `docs/architecture/INITIAL_TECHNOLOGY_STACK.md`             | Approved frontend direction and design-token constraints.          |
| `docs/architecture/IMPLEMENTATION_READINESS_ASSESSMENT.md`  | Open implementation gating items and lack of existing UI.          |
| Product-lead-supplied BizLink visual direction              | Approved visual reference described in this brief.                 |

The BizLink screenshot itself is not present as a repository file. The approved visual direction supplied by the product lead is authoritative; no missing image has been recreated.

### A.4 Existing repository assets and conventions

Direct repository inspection found:

- No ATLAS logo files.
- No ATLAS screenshots or BizLink image asset.
- No ATLAS CSS, SCSS, LESS, design-token files, typography files or font files.
- No ATLAS UI component library or frontend scaffold.
- No separate ATLAS design documentation before this brief.
- Only third-party SVGs and HTML under `validation/phase3_2/node_modules` and `validation/phase3_3/node_modules`; these are package artifacts, not ATLAS brand assets.

This brief therefore defines future design direction; it does not overwrite or redesign existing application work.

### A.5 Scope

This brief governs first-release web presentation only: brand identity, logo direction, colour, typography, layout, components, interaction states, accessibility, tokens and quality criteria.

It applies to the single web SPA. Desktop is a later client and must reuse the same product meaning, API and design system direction; it is not designed here.

### A.6 Binding visual direction

Approved reference: **BizLink screenshot** as supplied conceptually by the product lead.

Approved direction:

- Minimal monochrome aesthetic.
- Warm ivory workspace surfaces.
- White navigation/sidebar and cards.
- Deep ink and black emphasis surfaces.
- Black primary action buttons.
- Restrained green for appropriate success states.
- Thin, subtle borders.
- Restrained rounded corners.
- Clean monochrome line icons.
- Modern sans-serif typography.
- Spacious but information-dense layouts.
- Readable charts, tables and Kanban views.
- Professional, understated and modern rather than flashy.

These values are the design foundation. Supporting shades may be added only for accessibility and interaction clarity.

---

## B. Brand strategy

### B.1 Brand purpose

ATLAS helps a business coordinate its work, records, decisions, agents and workflows in one operating environment. The brand should communicate operational capability, not merely customer-record storage.

### B.2 Positioning

A modular, agent-first business operating platform for startups. ATLAS is not a CRM clone and should not present itself as one. CRM and Sales are capabilities within a wider operating foundation.

No market-size claim, customer quotation, testimonial or unsupported competitive advantage is made.

### B.3 Brand character

ATLAS is:

- Confident.
- Intelligent.
- Dependable.
- Precise.
- Modern.
- Calm.
- Professional.
- Operationally capable.

It is not playful, decorative, loud, novelty-driven or chat-first.

### B.4 Voice

Product voice should be:

- Direct and concise.
- Specific about outcomes and state.
- Calm under error and uncertainty.
- Honest about permission denial, unresolved external effects and failed operations.
- Free of hype, anthropomorphic AI claims and marketing superlatives.

Examples of tone rules:

- Say “Awaiting approval” rather than “Magic happening”.
- Say “No permitted tasks” rather than “Nothing to see yet!”
- Say “This action was denied. Reference: …” rather than exposing policy internals.
- Say “External outcome unknown; review before retry” rather than implying completion.

### B.5 Visual identity principles

1. **Monochrome first:** colour communicates state sparingly.
2. **Structure over decoration:** alignment, hierarchy and spacing carry the identity.
3. **Serious software:** the interface should look capable of daily business work.
4. **Quiet confidence:** no glow, gradient or ornamental imagery.
5. **Information clarity:** tables, charts and execution states must remain readable.
6. **One system:** every surface uses shared tokens and patterns.
7. **Agents as operations:** agent activity is part of business execution, not a separate chatbot identity.

---

## C. Logo system

### C.1 Chosen concept

Use a restrained geometric **A mark with an orbital motif**.

The mark should communicate a stable operating core with coordinated movement around it. It should not read as a generic AI spark, cryptocurrency ring or abstract technology swirl.

No final vector logo has been created by this brief. This section defines the design direction and production rules.

### C.2 Construction principles

- Build the A from clear geometric strokes on a simple grid.
- Use a monoline or near-monoline construction so the mark survives small sizes.
- The orbital motif should be a single restrained arc or ring segment, not multiple decorative circles.
- The orbit should support the A form without obscuring the crossbar or legibility.
- Use even optical spacing and balanced negative space.
- Avoid perspective, gradients, texture and 3D effects.
- Design for monochrome first; colour is not required for recognition.

### C.3 Wordmark pairing

- Wordmark: **ATLAS** in Geist Sans, medium or semibold weight, uppercase.
- Use restrained letter spacing; no stretched or decorative tracking.
- The wordmark should align optically with the mark's cap height.
- Provide:
  - Horizontal lockup: mark left, wordmark right.
  - Stacked lockup: mark above wordmark.
  - Mark-only application icon.
- Keep the wordmark in deep ink, primary text, white or ivory depending on surface.

### C.4 Monochrome variants

| Variant                         | Use                                                                       |
| ------------------------------- | ------------------------------------------------------------------------- |
| Deep ink mark on white/ivory    | Primary light-surface application.                                        |
| Ivory or white mark on deep ink | Dark emphasis surfaces and primary buttons.                               |
| Black mark on white             | Compact neutral contexts where a strict monochrome treatment is required. |
| Single-colour tonal mark        | Only where reproduction constraints require it; never as a gradient.      |

### C.5 Clear space and minimum size

- Clear space should be based on the mark height; leave at least half the mark height around the logo in normal placements.
- At compact sizes, increase relative clear space where needed for legibility.
- Do not specify a single universal pixel minimum across all future media; the mark must be tested in the actual sidebar, application icon and compact context. It must remain recognisable in each.
- For web navigation, treat the mark as an icon rather than a detailed illustration.

### C.6 Placement

Approved placements:

- Sidebar brand header.
- Sign-in/registration surface.
- Browser/application icon context.
- Wordmark in documents or future marketing surfaces derived from this system.

Avoid placing the logo:

- Over dense data tables or charts.
- On top of agent/workflow execution trails.
- Inside status badges.
- As a watermark behind content.

### C.7 Misuse

Do not:

- Stretch, skew or rotate the mark.
- Add gradients, glows, shadows or outlines.
- Recolour it with the status palette.
- Combine it with AI sparkles, robots, orbit paths beyond the approved motif or cryptographic imagery.
- Reconstruct it with a different geometric system.
- Place it on visually noisy backgrounds.

---

## D. Colour system

### D.1 Approved primary palette

| Semantic token            | Foundational value | Intended use                                                      |
| ------------------------- | ------------------ | ----------------------------------------------------------------- |
| `color.workspace`         | `#F6F7F0`          | Warm ivory main workspace background.                             |
| `color.surface`           | `#FFFFFF`          | Sidebar, cards, dialogs and elevated surfaces.                    |
| `color.emphasis`          | `#1F1F1F`          | Deep ink primary dark surfaces and emphasis.                      |
| `color.text.primary`      | `#202020`          | Main text and primary icons.                                      |
| `color.text.secondary`    | `#777777`          | Approved supporting text value; use with contrast rules below.    |
| `color.border.subtle`     | `#E5E5E5`          | Thin card boundaries and subtle dividers.                         |
| `color.surface.secondary` | `#F5F5F5`          | Subtle secondary backgrounds, hover fills and skeletons.          |
| `color.success`           | Restrained green   | Success states only; use the recommended supporting values below. |
| `color.divider`           | `#EEEEEE`          | Previously recorded divider token for very light separation.      |

The warm ivory, white and deep ink foundation must not be replaced.

### D.2 Required accessibility note on secondary text

The approved `#777777` secondary value has measured contrast of approximately **4.48:1 on white**, **4.15:1 on ivory** and **4.11:1 on `#F5F5F5`**. It is below 4.5:1 for small normal text on those surfaces.

Use:

- `#777777` for large supporting text or non-essential metadata where the contrast requirement is met.
- The recommended accessible supporting shade `#6B6B6B` for small supporting text on white, ivory and `#F5F5F5`.

This does not replace the approved value; it adds an accessible working shade.

### D.3 Recommended supporting shades

| Semantic token                    | Value     | Rationale / use                                                                  |
| --------------------------------- | --------- | -------------------------------------------------------------------------------- |
| `color.text.secondary.accessible` | `#6B6B6B` | Approximately 5.33:1 on white and 4.94:1 on ivory; small supporting text.        |
| `color.text.onEmphasis.muted`     | `#C8CAC3` | Approximately 9.96:1 on deep ink; muted text on dark surfaces.                   |
| `color.border.interactive`        | `#8F8F8F` | Approximately 3.23:1 on white and 3.00:1 on ivory; essential control outlines.   |
| `color.action.hover`              | `#333333` | Darker ink hover state for black primary buttons.                                |
| `color.success.text`              | `#2F7A4F` | Approximately 5.23:1 on white and 4.85:1 on ivory; restrained success text/icon. |
| `color.success.surface`           | `#E8F3EC` | Pale success surface; never a general accent background.                         |
| `color.success.text.onSurface`    | `#1F5F3A` | Approximately 6.70:1 on success surface.                                         |
| `color.warning.text`              | `#8A5A00` | Approximately 5.93:1 on white; restrained warning text.                          |
| `color.warning.surface`           | `#FBF3E5` | Pale warning surface.                                                            |
| `color.danger.text`               | `#A4262C` | Approximately 7.26:1 on white; error/destructive text.                           |
| `color.danger.surface`            | `#FBECEC` | Pale error surface.                                                              |

No blue, purple, orange or multicolour accent system is introduced. Status colours are functional and restrained.

### D.4 Surface hierarchy

| Level     | Surface                     | Use                                                          |
| --------- | --------------------------- | ------------------------------------------------------------ |
| Base      | `#F6F7F0`                   | Application workspace background.                            |
| Raised    | `#FFFFFF`                   | Sidebar, cards, panels, dialogs, popovers.                   |
| Secondary | `#F5F5F5`                   | Subtle hover, inactive chips, skeleton blocks.               |
| Divider   | `#EEEEEE` / `#E5E5E5`       | Low-emphasis separation.                                     |
| Emphasis  | `#1F1F1F`                   | Primary buttons, active dark panels, high-emission surfaces. |
| Overlay   | Ink-based translucent scrim | Dialog and drawer scrims; no gradient.                       |

### D.5 Text hierarchy

- Primary text: `#202020` on ivory/white; `#FFFFFF` or `#F6F7F0` on deep ink.
- Supporting text: accessible shade for small text; approved `#777777` only where contrast is sufficient.
- Disabled text: use a de-emphasised ink tone with an additional non-colour cue such as reduced opacity plus not-allowed interaction state; disabled controls must still be understandable.
- Never use status colours for ordinary body text.

### D.6 Borders and dividers

- Use `#E5E5E5` for subtle card boundaries and table row separation.
- Use `#EEEEEE` for very light separators inside dense surfaces.
- Use `#8F8F8F` for essential interactive control outlines where a 3:1 boundary is required.
- Use deep ink for focus outlines, not colour-only success/warning cues.

### D.7 Interactive states

| State          | Visual expectation                                                                     |
| -------------- | -------------------------------------------------------------------------------------- |
| Rest           | Black primary button; white secondary button with clear border; neutral text button.   |
| Hover          | Slight surface shift only; primary button moves to `#333333`; no glow or colour shift. |
| Active/pressed | Further subtle darkening or inset; no scale bounce.                                    |
| Focus          | Visible 2px deep ink outline with offset; ivory/white outline on dark surfaces.        |
| Selected       | Weight plus a structural marker such as left rule or underline; never colour alone.    |
| Disabled       | Reduced emphasis, no pointer affordance, explicit disabled semantics.                  |
| Loading        | Neutral skeleton/inline progress; preserve layout.                                     |

### D.8 Status colours

| Status                     | Treatment                                                                                     |
| -------------------------- | --------------------------------------------------------------------------------------------- |
| Success                    | Restrained green text/icon or pale green surface; always include status word.                 |
| Warning                    | Amber text/icon on pale amber surface; include explanation and required action.               |
| Error/danger               | Restrained red text/icon on pale red surface; include correlation reference where applicable. |
| Information/neutral        | Ink and secondary text with neutral border; no decorative blue.                               |
| Approval required          | Ink emphasis with explicit label and icon; not a celebratory or success colour.               |
| Unresolved external effect | Warning treatment plus explicit “unresolved” text and reconciliation action where permitted.  |

Status must never rely on colour alone.

---

## E. Typography system

### E.1 Primary typeface

Use **Geist Sans** as the primary typeface direction.

Fallback strategy:

`Geist Sans` → system UI sans-serif stack → generic `sans-serif`.

Fallbacks are for resilience, not competing brand identities. Do not introduce decorative serif fonts, multiple display families or novelty typefaces.

### E.2 Wordmark

- ATLAS in uppercase Geist Sans.
- Weight: 600 or 500 depending on context.
- Letter spacing: restrained and even; no wide luxury tracking.
- Use optical alignment with the logo mark.
- No outlined, shadowed or gradient wordmark.

### E.3 Type scale

| Role            | Size / line height | Weight  | Use                                                                   |
| --------------- | ------------------ | ------- | --------------------------------------------------------------------- |
| Display         | 30 / 36 px         | 600–700 | Rare large headings; marketing or onboarding context only.            |
| Page title      | 24 / 32 px         | 600     | Main application page heading.                                        |
| Section heading | 18 / 24 px         | 600     | Major sections within a page.                                         |
| Card/title      | 16 / 22 px         | 600     | Card headers, record section titles.                                  |
| Body            | 14 / 20 px         | 400     | Default application text and forms.                                   |
| Compact body    | 13 / 18 px         | 400     | Dense tables and secondary content.                                   |
| Label/meta      | 12 / 16 px         | 500–600 | Field labels, timestamps, metadata, badges.                           |
| Numeric data    | 14 / 20 px         | 500     | Table figures, dashboard counts; use tabular figures where available. |

On mobile web, body remains readable at 14 px minimum for application content; reduce density, not legibility.

### E.4 Typography rules

- Keep line lengths comfortable in content areas.
- Use sentence case for interface labels except the ATLAS wordmark and proper nouns.
- Avoid all-caps blocks except short metadata labels.
- Use weight and spacing for hierarchy rather than colour.
- Numeric dashboard values must align cleanly in tables and count groups.
- Use ellipsis only when truncation is unavoidable; provide accessible full text elsewhere.

---

## F. Layout and spatial system

### F.1 Application shell

First-release shell structure:

- White sidebar for primary navigation.
- Slim top context bar for organisation/workspace, breadcrumbs and account controls.
- Ivory workspace canvas.
- White cards and panels.
- Contextual right panels or inline sections for record detail, activity and execution information where needed.

No separate admin shell or second client.

### F.2 Sidebar and navigation

- Sidebar is white with thin right border.
- Brand mark/wordmark sits at the top.
- Navigation groups follow the approved areas: Dashboard, CRM, Pipelines, Tasks & Activities, Agents, Workflows, Audit, Organisation & access.
- Active state uses ink text weight plus a left rule or subtle ivory fill; do not rely on colour alone.
- Navigation labels remain visible at desktop; compact states must preserve accessible names.

### F.3 Spatial scale

Use a 4px base rhythm:

| Token      | Value |
| ---------- | ----- |
| `space.1`  | 4 px  |
| `space.2`  | 8 px  |
| `space.3`  | 12 px |
| `space.4`  | 16 px |
| `space.6`  | 24 px |
| `space.8`  | 32 px |
| `space.12` | 48 px |
| `space.16` | 64 px |

Typical usage:

- Card padding: 16–24 px.
- Page gutters: 24 px desktop, 16 px tablet, 12–16 px mobile.
- Section separation: 24–32 px.
- Dense table cells: 12 px vertical / 8–12 px horizontal.

### F.4 Grid and content width

- Use a flexible content region beside the sidebar.
- Standard forms and record detail: max content width around 1280 px.
- Tables and pipeline boards may use the full available width.
- Align headings, fields, tables and cards to the same underlying columns.
- Avoid centred narrow layouts for operational screens.

### F.5 Density

ATLAS should be information-dense but not cluttered:

- Prefer clear grouping over heavy borders.
- Use whitespace to separate sections.
- Tables may be compact, but row actions must remain reachable.
- Kanban cards must show essential identity and status without becoming miniature dashboards.
- Avoid oversized icons and decorative empty space.

### F.6 Responsive behaviour summary

- Desktop: persistent sidebar, multi-column dashboard and record layouts.
- Tablet: compact or collapsible sidebar, two-column where useful.
- Mobile web: sidebar becomes a navigation control/drawer; content stacks; tables scroll with a clear primary-column strategy; Kanban scrolls horizontally.

No native mobile application is introduced.

---

## G. Component visual language

### G.1 Buttons

- Primary: deep ink/black fill with ivory/white text; restrained radius; no gradient or glow.
- Secondary: white fill, subtle interactive border, ink text.
- Tertiary: text button with ink text and underline or clear hover surface.
- Destructive: restrained red text/border or outline; never a bright saturated block by default.
- Use explicit action labels such as “Approve operation”, not vague “OK”.
- Do not use pill-shaped buttons unless a narrow exception is justified; default radius stays restrained.

### G.2 Inputs and forms

- Labels visible and persistent; placeholder text is not a label.
- White input surface on ivory canvas.
- Essential borders use the interactive border shade.
- Focus uses a visible ink outline.
- Error state shows inline text plus border emphasis; invalid value does not silently persist.
- Required fields are marked textually or with an accessible indicator, not colour alone.
- Group related fields with clear section headings.

### G.3 Selectors

- Checkboxes, radios and switches use monochrome line geometry.
- Selected state uses a visible check/dot plus boundary change.
- Do not use oversized or branded switches.
- Disabled selectors remain understandable and semantically disabled.

### G.4 Cards

- White surface, subtle `#E5E5E5` border, restrained radius.
- Use cards to group related information, not to decorate every label.
- Internal padding follows the spatial scale.
- Card headings use semantic hierarchy; not every card needs a heavy title.
- Avoid layered shadows except where elevation is meaningful, such as dialogs and popovers.

### G.5 Tables

- Dense but readable; ink headings, primary text values, secondary metadata.
- Use tabular figures for numbers.
- Header row stays visually distinct via weight and a subtle divider.
- Row hover uses `#F5F5F5` or equivalent neutral surface.
- Row actions appear on focus/hover and remain keyboard reachable.
- Long tables should support sorting/filtering only where approved flows require it; no invented analytics.
- Missing values use a clear neutral indicator, not zero unless zero is the actual value.

### G.6 Navigation

- Sidebar groups follow application areas.
- Active state uses weight and structural marker.
- Context changes must be visible in the top bar.
- Navigation labels must not rely on icons alone.
- Mobile navigation must expose the same approved areas without adding modules.

### G.7 Tabs

- Use underline tabs with a deep ink active indicator.
- Do not use colourful pill tabs.
- Inactive tabs remain readable.
- Keyboard focus and selection are visually distinct.

### G.8 Badges and status indicators

- Neutral by default: ink text on white/ivory with thin border.
- Status badges include text plus icon/shape; colour is supplementary.
- Success uses restrained green; warning/error use muted amber/red.
- Approval-required and awaiting-approval badges are explicit, not generic “pending”.
- Do not use badges to display large amounts of data.

### G.9 Dialogs and confirmation surfaces

- White surface, clear title, concise body, explicit action labels.
- Consequential operations show target and effect before confirmation.
- Destructive actions use restrained danger treatment and explicit wording.
- Do not pre-select the most consequential action.
- Keyboard focus moves predictably into and out of the dialog.
- Opaque denial references may be shown; internal policy detail is not shown.

### G.10 Dropdowns

- White surface with subtle border and low shadow.
- Menu items use clear hover/focus states.
- Destructive items use restrained danger text and an explicit label.
- Avoid nested mega-menus unless an approved flow requires them.

### G.11 Tooltips

- Ink background with ivory/white text.
- Short, factual, non-essential explanation.
- Never the only way to understand a required field or action.
- No animation flourish.

### G.12 Notifications and feedback

- Prefer inline confirmation near the affected object.
- Non-critical global feedback may be transient; critical or unresolved states persist until acknowledged/resolved.
- Success feedback is plain and factual.
- Permission denial shows opaque correlation reference only.
- Unresolved external outcomes use warning treatment and a named follow-up.

### G.13 Loading skeletons

- Neutral blocks in `#F5F5F5`/`#EEEEEE`.
- Preserve expected layout to reduce shift.
- No shimmer gradients.
- Optional subtle opacity pulse only when motion is permitted; static skeletons under reduced motion.

### G.14 Empty states

- Plain statement that no permitted data exists.
- Small monochrome line icon only if it clarifies meaning.
- Primary next action appears only if the user is permitted to take it.
- Dashboard empty areas stay per-area; no global “no data” claim when only some areas are empty.

### G.15 Error states

- State what failed in plain language.
- Provide recovery action where available.
- Show opaque correlation reference for system/permission errors.
- Never show stack traces, provider internals or policy rules.
- Preserve entered non-sensitive input where safe.

### G.16 Charts

- Monochrome first: ink, secondary text, ivory/white surfaces and subtle dividers.
- Use restrained green only for genuine success states.
- Direct labels over legends where practical.
- No 3D, glow, gradient fills or decorative colour cycling.
- Show clear empty and loading states.
- Do not add invented targets, quota lines or performance claims.

### G.17 Kanban boards

- Columns are neutral, separated by borders/whitespace.
- Cards are white with thin borders and restrained radius.
- Stage header uses ink text and count where permitted.
- Labels are text-based and sparse.
- Overdue or blocked states use text/icon plus restrained status colour, never colour alone.
- Horizontal scrolling on smaller screens must preserve column identity.

### G.18 Activity timelines

- Chronological vertical line with neutral dots/markers.
- Type, actor, timestamp and related record are visually separable.
- Agent/workflow events use distinct monochrome icons and explicit labels.
- Activity history is visually distinct from audit history; do not call it “audit”.

### G.19 Agent execution and approval surfaces

See §H. Visual expectations:

- Execution state is always text-labelled.
- Awaiting approval is prominent but calm.
- Proposed operation details use structured review blocks.
- No decorative AI imagery or chatbot framing.
- Tool calls and results are recorded as operations, not magical actions.

---

## H. ATLAS-specific interface principles

### H.1 CRM records and relationships

- Show typed fields with clear primary/secondary hierarchy.
- Associations are labelled and bidirectional in behaviour; the interface should make the relationship and label obvious.
- Do not present a universal string-slot record model.
- Customer/company identity is visually stable across CRM, Sales and activity contexts.
- Opportunity is the canonical commercial entity; “Deal” appears only as stage/reporting terminology.

### H.2 Pipeline stages and opportunity progress

- Stage is visible as part of the opportunity context.
- Managed lists and filtered views are visually distinguishable.
- Avoid a heavy sales-gamification aesthetic.
- Stage changes show clear before/after state and confirm the persisted outcome.
- Do not imply additional stages not present in the permitted data.

### H.3 Tasks and activity history

- Task status uses explicit Open/Completed text.
- Overdue is shown as text/icon plus restrained status treatment; not red-only.
- Required title is visually prioritised; optional fields remain clearly optional.
- Activity entries appear chronologically with type, summary, actor and timestamp.
- Logged email interactions are labelled as logged, not sent.
- Activity context must not look like or be labelled as immutable audit history.

### H.4 Agent identity and execution status

- Every execution shows the agent identity and version where permitted.
- Status text: queued, running, awaiting approval, completed, failed, halted or unresolved where applicable.
- Agent operations appear alongside relevant business records or in an execution detail surface; they do not replace the application with a chat window.
- Tool calls are displayed as operations with target and result.
- Deterministic paths should not be visually dressed as AI reasoning.

### H.5 Approval-required operations

Approval surfaces must make clear:

- Requesting principal.
- Agent/workflow identity and version.
- Tool or operation identity/version.
- Exact normalized parameters.
- Target resource identity and version.
- Tenant/workspace.
- Authorization reference.
- Expiry/status.
- Decision options and consequences.

Visual rules:

- Use a calm ink-led review surface, not a celebratory confirmation card.
- Do not hide material details behind “more info”.
- Do not pre-check approval.
- Reject, approve and cancel are separate explicit actions.
- Expired or materially changed approvals show an invalid state and require fresh authorization/approval.
- Do not visually trivialise restricted operations.

### H.6 Workflow status and recovery

- Show pinned definition version where permitted.
- State transitions are text-labelled: created, running, waiting, retrying, complete, cancelled, failed/error or unresolved external.
- Approval waits are explicit.
- Retry and failure are factual; no “self-healing” language.
- pg-boss state is never shown as workflow truth.
- Execution history is readable and append-only in meaning.

### H.7 Audit history

- Audit surfaces are visually more formal than activity timelines.
- Events show actor, tenant, action, resource version and correlation reference where permitted.
- Update/delete actions are absent; the immutable nature is stated.
- Do not blend audit into agent traces or operational logs.

---

## I. Dashboard and data visualisation

### I.1 PD-10 areas only

The dashboard presents:

1. Open opportunities grouped by pipeline stage.
2. Open task count.
3. Overdue task count.
4. Latest chronological activity entries.
5. Recent agent/workflow executions with applicable statuses.

No other business metrics, goals, targets, quota lines or KPI claims are introduced.

### I.2 Pipeline display

- Use a simple grouped count or compact horizontal bar treatment.
- Stage labels come from permitted pipeline data.
- Counts use tabular figures.
- Empty stage shows zero only when zero is the true permitted count; otherwise show an accurate empty/unavailable state.
- Selecting a stage navigates to permitted underlying opportunities.

### I.3 Tasks display

- Open and overdue counts are separate, clearly labelled values.
- Overdue uses PD-09 local-date interpretation.
- Do not imply notifications were sent.
- Selecting a count navigates to permitted task records.

### I.4 Recent activity display

- Chronological list with type, actor, timestamp and related record where permitted.
- Related record links are shown only if authorised.
- Activity history does not replace audit history.

### I.5 Agent and workflow outcomes

- Recent executions shown with explicit status text.
- Running, awaiting approval, completed and failed are displayed where applicable.
- Halted and unresolved states should be shown textually when present.
- Selecting an execution opens permitted detail/approval surfaces.

### I.6 Empty and loading states

- Each dashboard area has its own empty state.
- Loading uses neutral skeletons preserving layout.
- Never show placeholder metrics or fake charts.
- Failure state keeps other permitted areas usable where possible.

### I.7 Dashboard visual quality

- Readable at desktop and mobile widths.
- Clear visual hierarchy: page title, area headings, values, supporting metadata.
- Spacious but not sparse.
- Dense data is formatted consistently.
- No decorative background art or generic SaaS dashboard styling.

---

## J. Responsive design

### J.1 Approved requirement

AR-037 requires core record and dashboard pages to be usable at 1440px and 390px widths with no horizontal overflow and reachable primary actions. This brief follows that requirement without introducing a second client.

### J.2 Desktop

- Persistent white sidebar.
- Multi-column dashboard.
- Record detail uses primary content region plus secondary context where useful.
- Tables and pipelines use available width.

### J.3 Tablet

- Sidebar collapses or becomes compact.
- Dashboard areas reduce to two columns or a clear vertical stack.
- Record detail panels stack when needed.
- Primary actions remain reachable without hover-only controls.

### J.4 Mobile web

- Sidebar becomes a navigable drawer or equivalent control.
- Dashboard areas stack.
- Tables use horizontal scrolling with a clear primary identifier column.
- Kanban boards scroll horizontally with stage headings visible.
- Forms stack labels above inputs.
- Approval surfaces show fingerprint details in readable sections, not compressed columns.
- No native mobile or desktop application is designed here.

### J.5 Responsive rules

- Reduce density before reducing font legibility.
- Preserve action reachability.
- Do not hide authorization, approval or error information on smaller screens.
- Test at the approved 1440px and 390px widths.

---

## K. Accessibility

### K.1 Target

Design to WCAG 2.2 AA where applicable. This is a design quality target, not a new product requirement.

### K.2 Colour contrast

- Primary text `#202020` on white/ivory exceeds 4.5:1.
- White/ivory on deep ink exceeds 4.5:1.
- Use `#6B6B6B` for small secondary text on ivory/white; do not rely on `#777777` for small text where it fails 4.5:1.
- Status colours must meet contrast on their chosen surfaces.
- Subtle borders are decorative unless the boundary is essential; essential control boundaries use the interactive border shade.

### K.3 Keyboard focus

- Every interactive element has a visible focus indicator.
- Use a 2px deep ink outline with offset on light surfaces; ivory/white outline on dark surfaces.
- Focus must not be conveyed by colour change alone.
- Skip links and landmarks should allow navigation to main content and primary areas.

### K.4 Navigation accessibility

- Navigation items have text labels, not icons alone.
- Active state uses text weight/structure plus colour.
- Mobile navigation remains keyboard accessible and dismissible.
- Organisation/workspace context changes are announced through accessible status text where applicable.

### K.5 Forms

- Persistent labels.
- Required fields indicated accessibly.
- Error messages identify field and correction.
- Do not rely solely on border colour for invalid state.
- Preserve user input where safe after validation failure.

### K.6 Non-colour status communication

- Status uses text labels and icons/shapes.
- Overdue, failed, awaiting approval and unresolved states never rely on colour alone.
- Charts use labels/patterns where colour is insufficient.

### K.7 Readability and scaling

- Body text remains readable at mobile widths.
- Layout supports zoom/reflow without loss of information or actions.
- Use semantic hierarchy rather than visual-only emphasis.

### K.8 Accessible interaction states

- Hover-only actions must also be available via keyboard.
- Disabled controls are semantically disabled and explained where needed.
- Dialogs manage focus predictably.
- Loading and error states expose accessible text.

---

## L. Motion and interaction

### L.1 Principles

Motion clarifies state changes; it does not decorate the product.

### L.2 Hover and focus

- Hover/focus transitions should be short and subtle.
- Use no bounce, scale flourish or glow.
- Focus transition must not delay visibility of the focus indicator.

### L.3 Transitions

- Use simple opacity/background transitions for rest-to-hover/focus/selected states.
- Avoid large layout animations.
- Dialogs appear directly without elastic effects.

### L.4 Loading

- Prefer neutral skeletons or inline progress.
- Do not use animated gradients.
- Motionless skeletons are acceptable and required under reduced-motion preferences.

### L.5 Skeletons

- Use neutral blocks and preserve layout.
- Optional subtle opacity pulse only if permitted by motion preferences.

### L.6 Dialogs

- No slide-in theatrics by default.
- Focus moves into the dialog and returns predictably.
- Consequential confirmation surfaces should feel calm and deliberate.

### L.7 Status changes

- Status changes use text plus restrained visual treatment.
- Avoid celebratory confetti, pulsing success glows or animated checkmarks.
- Unresolved/failed states should remain visually stable until reconciled.

### L.8 Feedback

- Success feedback appears near the affected object where possible.
- Non-critical global feedback may disappear automatically.
- Critical errors and unresolved states persist until acknowledged or resolved.

### L.9 Reduced motion

Respect reduced-motion preferences: replace optional animations with immediate state changes or static indicators.

---

## M. Design tokens

### M.1 Token principles

- Foundational tokens record approved raw values.
- Semantic tokens describe intended use.
- Component-level applications map semantic tokens to components.
- Components must not invent new raw colour values.
- Status colours are narrowly scoped.
- All tokens must be usable by future implementation without changing product meaning.

### M.2 Foundational colour tokens

| Token                                      | Value     |
| ------------------------------------------ | --------- |
| `foundation.color.ivory`                   | `#F6F7F0` |
| `foundation.color.white`                   | `#FFFFFF` |
| `foundation.color.ink`                     | `#1F1F1F` |
| `foundation.color.text`                    | `#202020` |
| `foundation.color.textSecondary`           | `#777777` |
| `foundation.color.border`                  | `#E5E5E5` |
| `foundation.color.divider`                 | `#EEEEEE` |
| `foundation.color.surfaceSecondary`        | `#F5F5F5` |
| `foundation.color.textSecondaryAccessible` | `#6B6B6B` |
| `foundation.color.textOnInkMuted`          | `#C8CAC3` |
| `foundation.color.borderInteractive`       | `#8F8F8F` |
| `foundation.color.actionHover`             | `#333333` |
| `foundation.color.success`                 | `#2F7A4F` |
| `foundation.color.successSurface`          | `#E8F3EC` |
| `foundation.color.successText`             | `#1F5F3A` |
| `foundation.color.warning`                 | `#8A5A00` |
| `foundation.color.warningSurface`          | `#FBF3E5` |
| `foundation.color.danger`                  | `#A4262C` |
| `foundation.color.dangerSurface`           | `#FBECEC` |

### M.3 Semantic colour tokens

| Token                          | Maps to                 | Use                                                                         |
| ------------------------------ | ----------------------- | --------------------------------------------------------------------------- |
| `color.surface.workspace`      | ivory                   | Main canvas.                                                                |
| `color.surface.raised`         | white                   | Sidebar, cards, dialogs.                                                    |
| `color.surface.secondary`      | surfaceSecondary        | Hover, inactive chips, skeletons.                                           |
| `color.surface.emphasis`       | ink                     | Primary buttons, dark panels.                                               |
| `color.text.primary`           | text                    | Main text.                                                                  |
| `color.text.secondary`         | textSecondaryAccessible | Small supporting text.                                                      |
| `color.text.secondaryLegacy`   | textSecondary           | Approved original value for large/non-critical text where contrast permits. |
| `color.text.onEmphasis`        | white/ivory             | Text on dark surfaces.                                                      |
| `color.text.onEmphasis.muted`  | textOnInkMuted          | Muted text on dark surfaces.                                                |
| `color.border.subtle`          | border                  | Cards and dividers.                                                         |
| `color.border.divider`         | divider                 | Very light separation.                                                      |
| `color.border.interactive`     | borderInteractive       | Essential control outlines.                                                 |
| `color.action.primary`         | ink                     | Primary action fill.                                                        |
| `color.action.primaryHover`    | actionHover             | Primary hover fill.                                                         |
| `color.status.success.text`    | success/successText     | Success text/icon.                                                          |
| `color.status.success.surface` | successSurface          | Success surface.                                                            |
| `color.status.warning.text`    | warning                 | Warning text/icon.                                                          |
| `color.status.warning.surface` | warningSurface          | Warning surface.                                                            |
| `color.status.danger.text`     | danger                  | Error/destructive text/icon.                                                |
| `color.status.danger.surface`  | dangerSurface           | Error surface.                                                              |

### M.4 Typography tokens

| Token                  | Definition                                         |
| ---------------------- | -------------------------------------------------- |
| `font.family.primary`  | Geist Sans, then system sans-serif fallback stack. |
| `font.weight.regular`  | 400                                                |
| `font.weight.medium`   | 500                                                |
| `font.weight.semibold` | 600                                                |
| `font.weight.bold`     | 700 for rare display use.                          |
| `font.size.display`    | 30 px / 36 px line height.                         |
| `font.size.pageTitle`  | 24 / 32.                                           |
| `font.size.section`    | 18 / 24.                                           |
| `font.size.cardTitle`  | 16 / 22.                                           |
| `font.size.body`       | 14 / 20.                                           |
| `font.size.compact`    | 13 / 18.                                           |
| `font.size.meta`       | 12 / 16.                                           |
| `font.numeric`         | Tabular figures for data.                          |

### M.5 Spacing tokens

`space.1` 4 px; `space.2` 8 px; `space.3` 12 px; `space.4` 16 px; `space.6` 24 px; `space.8` 32 px; `space.12` 48 px; `space.16` 64 px.

### M.6 Radius tokens

| Token           | Value            | Use                                              |
| --------------- | ---------------- | ------------------------------------------------ |
| `radius.none`   | 0                | Dividers and structural edges.                   |
| `radius.small`  | 4 px             | Inputs, badges, small controls.                  |
| `radius.medium` | 6 px             | Buttons, cards.                                  |
| `radius.large`  | 8 px             | Dialogs and larger panels.                       |
| `radius.pill`   | Avoid by default | Only if a future approved exception requires it. |

### M.7 Border tokens

| Token                 | Value                        | Use                                      |
| --------------------- | ---------------------------- | ---------------------------------------- |
| `border.hairline`     | 1px solid subtle border      | Cards, dividers.                         |
| `border.interactive`  | 1px solid interactive border | Inputs and essential controls.           |
| `border.focus`        | 2px solid deep ink           | Focus indicator.                         |
| `border.activeMarker` | 2–3px deep ink               | Active navigation/tab structural marker. |

### M.8 Shadow tokens

| Token           | Suggested value                  | Use                            |
| --------------- | -------------------------------- | ------------------------------ |
| `shadow.none`   | none                             | Default surfaces.              |
| `shadow.low`    | `0 1px 2px rgba(31,31,31,0.06)`  | Popovers and subtle elevation. |
| `shadow.medium` | `0 4px 12px rgba(31,31,31,0.08)` | Dialogs and drawers.           |
| `shadow.glow`   | Prohibited                       | No glowing effects.            |

### M.9 Layering tokens

| Token                | Layer order |
| -------------------- | ----------- |
| `z.base`             | 0           |
| `z.sticky`           | 10          |
| `z.dropdown`         | 20          |
| `z.dialogScrim`      | 30          |
| `z.dialog`           | 40          |
| `z.criticalFeedback` | 50          |

### M.10 Motion tokens

| Token                     | Value / rule                                          |
| ------------------------- | ----------------------------------------------------- |
| `motion.duration.short`   | 120 ms                                                |
| `motion.duration.default` | 160–200 ms                                            |
| `motion.easing.default`   | ease-out                                              |
| `motion.reduced`          | immediate/static state                                |
| `motion.prohibited`       | bounce, glow, shimmer gradient, elastic dialog motion |

### M.11 Component-level application examples

| Component      | Semantic tokens                                                                              |
| -------------- | -------------------------------------------------------------------------------------------- |
| Primary button | `color.surface.emphasis`, `color.text.onEmphasis`, `radius.medium`, `motion.duration.short`. |
| Card           | `color.surface.raised`, `color.border.subtle`, `radius.medium`, `space.4/6`.                 |
| Input          | `color.surface.raised`, `color.border.interactive`, `color.text.primary`, `border.focus`.    |
| Success badge  | `color.status.success.surface`, `color.status.success.text`, text label.                     |
| Error banner   | `color.status.danger.surface`, `color.status.danger.text`, opaque reference text.            |
| Dashboard area | `color.surface.raised`, `font.numeric`, `space.6`, no status colour unless genuine status.   |

---

## N. Design quality criteria

A future ATLAS screen or component is acceptable only when:

1. It uses approved semantic tokens; no new raw brand colours.
2. It preserves the warm ivory/white/deep ink foundation.
3. It remains legible and information-dense without clutter.
4. It has clear loading, empty, validation, error, denied and success states.
5. It uses text labels and structure, not colour alone, for status and selection.
6. It respects active organisation and workspace context visibly.
7. It does not expose inaccessible records, fields or policy details.
8. It uses Geist Sans hierarchy consistently.
9. It works at approved desktop and mobile widths without horizontal overflow.
10. It supports keyboard focus and accessible names for every action.
11. It does not add gradients, glows, decorative AI imagery, generic template styling or unnecessary animation.
12. It presents agent and workflow state as operational status, not entertainment.
13. Approval surfaces show exact operation details and do not trivialise consequential actions.
14. Audit history is distinct from activity history and telemetry.
15. It can be verified against NFR-08 token snapshots and the PRD acceptance criteria.

A design that is visually attractive but hides state, weakens hierarchy or invents product behaviour fails these criteria.

---

## O. Explicit exclusions and unresolved matters

### O.1 Ownership boundaries

| Topic                                                                                         | Owner                                                       |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Product capability scope, metrics and behaviour                                               | PRD v1.1 and PD-01–PD-10.                                   |
| Journeys, screens and interaction states                                                      | Application Flow Specification v1.0.                        |
| Brand identity, visual language, tokens and component standards                               | This Brief.                                                 |
| Frontend libraries, packages, component framework, routes, CSS architecture and build tooling | Future Implementation Plan.                                 |
| API contracts, database schemas and migrations                                                | Future Implementation Plan.                                 |
| Final product copy and detailed content design                                                | Future design/content work within this brief's voice rules. |

### O.2 Not selected by this brief

- Component library or UI package.
- CSS framework or styling architecture.
- Icon package.
- Router, data-fetching, form or validation library.
- Charting library.
- Font delivery mechanism or font licence.
- OTel exporter or telemetry backend.
- Any AI provider or IdP product.

### O.3 Unresolved or production assets not yet created

- Final vector logo file for the A/orbital mark direction.
- The BizLink screenshot asset in the repository.
- Final icon set.
- Detailed responsive breakpoints beyond the approved 1440px/390px verification widths.
- Detailed component specifications for future edge cases not covered here.
- Implementation token file format and naming conventions.
- Accessibility test tooling and evidence.

These do not block this brief and are not product-lead decisions already settled elsewhere.

### O.4 Stop

This brief defines design direction and standards only. It does not authorise interface implementation, final screens, assets, packages or the Implementation Plan. Await product-lead review.
