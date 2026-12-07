# ATLAS — D.7 Agent Platform

**Status:** Implemented and verified against hosted PostgreSQL. D.8 remains unstarted.

## 1. Implemented deliverables and paths

- **Agent registry and immutable versions:** `apps/api/src/agent/repository.ts`, `apps/api/src/agent/service.ts`; tables `ai_agent`, `ai_agent_version` in `apps/api/migrations/20261209000000_agent_platform.mjs`.
- **Named agent principal:** `atlas_user` row with issuer `atlas-agent` and subject `agent:<id>`, active org/workspace member rows but no session; hidden from human membership lists in `apps/api/src/tenancy/repository.ts`.
- **Tool registry:** `apps/api/src/agent/tools.ts` — strict normalized input/output schemas, required action, risk tier, approval flag, handler key and idempotency declaration.
- **Permission-filtered context:** `apps/api/src/agent/context.ts` — reuses CRM and Work services with the requesting human's permissions and records only non-sensitive references.
- **Provider-neutral runtime and mock adapter:** `apps/api/src/agent/runtime.ts`, `apps/api/src/agent/provider.ts`.
- **HTTP contracts:** `apps/api/src/routes/agents.ts`, `apps/api/src/agent/schemas.ts`, `apps/api/src/openapi.ts`; navigation in `apps/api/src/routes/me.ts`; dashboard executions in `apps/api/src/work/service.ts`.
- **Frontend:** `apps/web/src/agent-pages.tsx`, `apps/web/src/api.ts`, `apps/web/src/App.tsx`, `apps/web/src/work-pages.tsx`.

## 2. Agent identity and TrustGateway enforcement

Agent runs use `agent_principal_id` persisted on `ai_agent`, distinct from the authenticated requester (`requested_by` on `ai_agent_run`). No user session, admin credential or standing human permission is reused. The agent principal has least-privilege member membership, no session, and its actions are additionally restricted to the tool allowlist pinned in the immutable agent version. Every tool proposal calls `TrustGateway.authorize` with the actual agent principal, tenant, workspace, required action and resource; explicit denies are evaluated by the same gateway and recorded in `audit_event`. Missing scope fails closed.

## 3. Tool registry and working tools

Registered tools: `crm.record.lookup`, `work.task.list`, `work.activity.list` (read-only), `crm.record.update` (approval-required) and `work.task.create` (low-risk write). Each declares key, version, description, strict Zod input schema, output contract, required action, risk tier, approval requirement, ATLAS handler key and idempotency behaviour. Incomplete declarations are rejected. There is no SQL, HTTP, filesystem, code-execution or provider-owned tool.

## 4. Provider-neutral runtime and mock adapter

`AgentRuntime` owns loading, immutable version pinning, context assembly, deterministic-first orchestration, provider invocation, proposal validation, per-tool authorization, approval interaction, execution, trace persistence and budget halting. Providers implement the `AgentProvider` contract; only provider-specific formats live in adapters. The shipped adapter is explicitly `mock-deterministic@1.0.0` and is recorded in every provider trace event — it is never presented as live AI. Provider failure and malformed output produce inspectable failed outcomes; a replacement adapter can be injected without runtime changes.

## 5. Reuse of D.6 primitives

D.6 remains the sole owner of approvals, execution state and idempotency. Approval-required agent tools call `DurableService.requestApproval` with an exact `OperationIntent` bound to agent id/version, tool key/version, requester, tenant/workspace, resource identity/version and normalized parameters. `DurableService.initiateExecution` consumes the one-time approval token, and `DurableService.claimExecutionById`, `transitionExecution` and `cancelExecution` drive and halt the linked execution. No second approval, fingerprint, token, idempotency or state machine was introduced. A changed operation, replayed approval or revoked permission is rejected.

## 6. Trace, audit and budget behaviour

`ai_agent_trace` is append-only and records context references, provider adapter/path/usage, tool proposals, authorizations and denials, approval requests and consumption, execution results, failures and halts — with sensitive keys redacted. Immutable `audit_event` records registry mutations, run start/resume/halt and outcomes separately. Budgets (`maxSteps`, `maxToolCalls`, `maxProviderCalls`) are server-owned infrastructure defaults configurable per version; exhaustion halts with a persisted reason. The kill-switch endpoint halts a run and prevents resume or further tool calls. Numeric values remain unresolved product decisions (AD-15) and are not presented as approved promises.

### Cumulative budget accounting

`ai_agent_run.budget` keeps configured limits pinned from the immutable version; forward-only migration `20261210000000_agent_budget_consumption.mjs` adds `budget_consumed` with cumulative `steps`, `toolCalls` and `providerCalls`. Counters live on the durable run, so approval waits and resumes never reset them. `consumeBudget()` checks the limit and increments the counter in one PostgreSQL UPDATE restricted to active run statuses; concurrent or repeated resumes therefore cannot overspend, and halted/terminal runs cannot spend further budget. A rejected, malformed or unauthorized tool proposal is not a successful tool call and does not spend the tool-call budget; steps are reserved before proposal handling and provider calls before provider invocation. Limits are enforced before every provider call, tool call and execution step, including the post-approval resume path.

## 7. Security and adversarial coverage

Hosted integration evidence covers authorized CRUD, enable/disable, immutable versions, version pinning, distinct agent principal, cross-tenant and unauthorized denial, permission-filtered CRM context, unregistered-tool proposals from untrusted prompts, exact-approval display and one-time consumption, replay rejection, changed-operation rejection, explicit-deny revocation at execution time, budget exhaustion, kill switch, terminal run protection and trace completeness/redaction. Cumulative-budget evidence additionally proves persistence after initial execution, unchanged consumption across approval waits, monotonic counters across resumes, step/tool/provider limits after resume, concurrent resume attempts that cannot overspend, no tool-call charge for rejected proposals, and an unchanged kill-switch barrier. D.1–D.6 tests remain green.

## 8. Test totals

- `npm run check`: **PASS** — typecheck, lint, format, API unit tests **47 passed**, web unit tests **38 passed**, both production builds.
- Hosted PostgreSQL: **18 tests, 18 passed, 0 failed, 0 skipped**. Migrations `20261209000000_agent_platform` and `20261210000000_agent_budget_consumption` applied. CI container stopped and removed. No local PostgreSQL or Docker was started.

## 9. Hosted workflow and commit

Workflow: https://github.com/Code-with-L/Atlas.Co/actions/runs/47776863712  
Verified implementation commit: `67ba7040caf758d51b92aebd52a51f6765cd94cc0ff5e7881aee0f4e7135f84a`

## 10. Unresolved AD-26 boundary

AD-26 (provider terms, residency, metering) remains open. No live provider is selected, no vendor credentials are added and no live-provider acceptance is claimed. The provider-neutral runtime, normalized tool schema, adapters and mock governance path are complete; live integration remains conditional on product-lead approval.

## 11. Confirmation

D.8 workflow definitions, triggers, builder and engine were not started. No second identity, authorization, approval, audit or execution-state system was introduced.
