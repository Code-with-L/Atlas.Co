# ATLAS — D.9 Integration and Hardening

**Status:** Hardening evidence recorded. Release-only decisions remain open, so D.9 is not declared fully closed.
**Date:** 08 Dec 2026
**Scope authority:** `docs/product/ATLAS_IMPLEMENTATION_PLAN.md` D.9; NFR-01–NFR-08; AR-001/002/008–013, AR-073–080, AR-082.
**Method:** verify controls already delivered in D.1–D.8; harden cross-cutting gaps found during verification. No feature was rebuilt here and no numeric product value was invented.

## 1. What changed in this phase

| Change | Path | Reason |
| --- | --- | --- |
| Conservative API security headers and `no-store` caching | `apps/api/src/app.ts` | No framing, sniffing, referrer leakage or tenant-response caching. |
| Recursive credential redaction in structured logs | `apps/api/src/logger.ts` | Nested objects and arrays could previously carry tokens into logs. |
| Accessible secondary text token | `apps/web/src/styles/global.css` | Disabled control text now uses the WCAG-safe `#6B6B6B` token. |
| Hot-path indexes | `apps/api/migrations/20261212000000_hardening_indexes.mjs` | Outbox event filtering, due-instance dispatch, pending approvals and recent runs. |
| Append-only privilege restoration | `apps/api/migrations/20261213000000_hardening_append_only_revokes.mjs` | **Finding:** broad default privileges granted UPDATE/DELETE on evidence tables. Revoked, and future tables now require explicit mutation grants. |
| Tenant-table and privilege matrix | `apps/api/src/integration.test.ts` | Every tenant table and every append-only table is asserted, not sampled. |
| Header, redaction, cookie and credential-scan tests | `apps/api/src/app.test.ts`, `logger.test.ts`, `identity/cookies.test.ts`, `security/secret-scan.test.ts` | Automated NFR evidence. |
| Shared-component accessibility tests | `apps/web/src/accessibility.test.tsx` | Table, field, state, dialog and button semantics. |
| Automated axe-core scans (dev-only, MIT) | `apps/web/src/a11y-axe.test.tsx` | Zero violations on the shared primitives, an open dialog and the workflow workspace; colour contrast is disabled because jsdom cannot compute rendered colours and is covered by the token audit. |

## 2. Tenant isolation evidence matrix

Verified from the runtime role (`atlas_app`, non-owner, non-superuser, `NOBYPASSRLS`) against hosted PostgreSQL:

- Forced RLS asserted on all 29 tenant-owned tables across D.2–D.8: membership, workspace, CRM, work management, D.6 durable tables, D.7 agent tables and D.8 workflow tables.
- The runtime role owns zero application tables.
- Transaction-local tenant context is set with `set_config(..., true)`; the existing pooled-connection test proves no context leaks between checkouts.
- Cross-tenant and cross-workspace denials are covered by hosted tests in D.2, D.4, D.5, D.6, D.7 and D.8.
- Composite tenant foreign keys and tenant uniqueness are asserted by the existing database integrity test.

## 3. Permission revalidation evidence

| Boundary | Evidence |
| --- | --- |
| Agent tool execution | D.7 hosted test: per-operation TrustGateway decision, explicit deny, unregistered tool rejection. |
| Approval admission | D.6 and D.8 hosted tests: exact-operation fingerprint, one-time token, changed resource/version rejection, current-permission override. |
| Workflow step execution | D.8 hosted test: principal revalidated per step, revoked `workflow.execute` blocks resume. |
| Worker claims | D.6 lease-fencing tests; workflow single-lease drive test. |
| Session and membership revocation | Existing D.2 tests: revoked membership blocks subsequent requests. |

## 4. Accessibility

- Automated structural tests cover: table caption and scoped headers; label/control association; `aria-live` status panels; modal dialog semantics and Escape close; accessible button names and disabled state; page-level `h1`, primary navigation landmark and main landmark.
- Automated axe-core scans (dev-only dependency, MIT) report zero violations on the shared primitives, an open dialog and the workflow workspace. Rendered colour contrast is disabled in jsdom and remains covered by the design-token audit.
- Manual design review against the Brand & Design Brief: focus rings are 2 px ink with offset; status is conveyed by text as well as colour; the approval operation is selectable text; touch targets and responsive breakpoints follow the existing shell.
- Contrast: small secondary text uses `#6B6B6B`; the remaining `#777777` text token was removed from disabled controls.
- Remaining manual checks (screen-reader passes, zoom/reflow, 390 px device testing) belong to product acceptance and are not claimed as automated.

## 5. Security

- **Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, restrictive CSP, `Permissions-Policy`, `Cache-Control: no-store`, and no `X-Powered-By`.
- **Cookies:** `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age`, and `Secure` in production; asserted by unit tests.
- **Credential scan:** high-confidence signatures (private keys, AWS, GitHub, Slack, OpenAI-style, Google keys, bearer JWTs) are scanned across API source, web source and CI; none found.
- **Logs:** recursive redaction of passwords, secrets, tokens, authorization, API keys, cookies; structured JSON retained with correlation and tenant fields.
- **Append-only evidence:** UPDATE/DELETE revoked from `audit_event`, `wm_activity`, `wf_execution_transition`, `workflow_instance_event` and `ai_agent_trace`; future tables no longer inherit mutation privileges.
- **Untrusted input:** strict request schemas, typed action/tool registries and no dynamic action resolution from data; adversarial D.7/D.8 tests.

## 6. Performance

- Bounded list queries (100 rows maximum) and bounded agent/workflow step loops.
- New indexes for the outbox event-type relay, due-instance dispatch, pending approvals and recent agent runs.
- API is stateless JSON; no caching of tenant data (`no-store`).
- No numeric latency or throughput target exists (AD-15), so no benchmark threshold is claimed. Production load measurements remain for deployment/staging evidence.

## 7. Observability

- Structured pino logs with service/environment metadata, correlation ID and tenant ID on request completion are unit-verified.
- Audit is separate from operational history and telemetry.
- **Blocked:** OpenTelemetry exporter/backend wiring requires the open T3-11 backend decision. No backend was invented; existing code does not claim OTel delivery.

## 8. NFR status

| NFR | Status | Evidence / gap |
| --- | --- | --- |
| NFR-01 automated P0 coverage | Partial | P0 suites pass across all capabilities. Measured API unit coverage (Node built-in coverage): **54.78% lines, 80.25% branches, 27.85% functions**; database-dependent paths are covered by the hosted integration suite and are not counted here. The exact threshold remains an open AD-15 decision, so no target is claimed. |
| NFR-02 no tenant/auth bypass | Verified | Cross-surface hosted suite; forced RLS matrix; non-privileged role. |
| NFR-03 untrusted input | Verified | Adversarial trigger/prompt/tool tests in D.7/D.8 and strict schemas. |
| NFR-04 secrets and rotation | Partial | Static scan passes and no secrets are in source; managed-store adapter and rotation test depend on the open deployment secrets decision (D.10). |
| NFR-05 structured tenant-tagged logs | Verified for mutations | Request logs include tenant and correlation; audit covers mutations. Retention remains open. |
| NFR-06 documented API contract | Verified | OpenAPI `/v1/openapi.json` plus versioned routes; deprecation policy details remain open. |
| NFR-07 graceful degradation | Verified | Agent/workflow budget halt and kill-switch tests; no silent failure states. |
| NFR-08 design-system compliance | Verified | Existing token tests plus accessibility tests; no second visual system. |

## 9. Deliverables not closable in this environment

| Deliverable | Reason | Owner / next step |
| --- | --- | --- |
| PgBouncer policy evidence | Pooling mode is an open operational decision. The code uses transaction-local context, compatible with transaction pooling. | D.10 / product-lead infrastructure decision |
| Backup/restore evidence | No backup target, RPO or RTO exists. | D.10 with product-lead values |
| Worker/database restart evidence | D.6 restart/recovery tests cover ATLAS semantics; a hosted pg-boss restart drill needs the worker deployment. | D.10 deployment rehearsal |
| OTel logs/traces/metrics verification | Exporter/backend not selected (T3-11). | D.10 |
| NFR-01 final sign-off | Coverage threshold open (AD-15). | Product lead |
| Full performance/load measurements | No performance target is approved. | D.10 staging evidence |

## 10. Verification

- `npm run check`: **PASS** — typecheck, lint, format, API unit tests **69 passed**, web unit tests **46 passed**, both production builds.
- Hosted PostgreSQL: **19 tests, 19 passed, 0 failed, 0 skipped**; migrations `20261212000000_hardening_indexes` and `20261213000000_hardening_append_only_revokes` applied; disposable container stopped and removed.
- Workflow: https://github.com/Code-with-L/Atlas.Co/actions/runs/48114737794
- Verified commit: `ba8fbe6bdb21902289aa89f65edc9d27562e052a4e76a40650382c0beb593d7f`
- No local PostgreSQL or Docker was started.

## 11. Remaining decisions

Numeric retry/expiry/retention/budget values, coverage threshold, PgBouncer mode, backup schedule and RPO/RTO, OTel backend/exporter, production secrets adapter and performance targets. These are recorded owners' decisions, not implementation assumptions.
