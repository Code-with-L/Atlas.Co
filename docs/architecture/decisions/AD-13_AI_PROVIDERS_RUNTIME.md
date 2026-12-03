# AD-13 Decision Dossier — AI Providers and Runtime

**Status:** APPROVED IN PRINCIPLE Phase 3.5 — ATLAS-owned runtime, agent registry, tools, approvals and provider adapters; concrete model provider deferred pending AD-26 verification.
**Date:** 01 Dec 2026; closure 02 Dec 2026

## 1. Problem statement

Separate three concerns: (1) model providers, (2) agent orchestration/runtime, (3) ATLAS-owned agent management, permissions, tools and execution records. Phase 0 §7 and AR-049–060 require agents to be managed resources behind a trust gateway, with deterministic-first execution, approval tiers, budgets, traces and provider portability.

## 2. Requirements

AR-011 identity · AR-012 tool authz · AR-025 semantic metadata · AR-049 managed agents · AR-050 trust gateway · AR-051 deterministic-first · AR-052 purpose-specific tools · AR-053 approvals · AR-054 traces · AR-055 budgets/kill switch · AR-056 untrusted input · AR-057 multi-agent (P2) · AR-058 inventory (P2) · AR-059 governed queries · AR-060 provider portability.

## 3. Alternatives

**Providers:** OpenAI-class, Anthropic-class, Google Gemini-class, self-hosted/open models.
**Runtime:** (a) ATLAS thin runtime over provider APIs; (b) graph orchestration framework (LangGraph-class); (c) vendor managed-agent platform.

## 4. Primary sources and verified facts

- OpenAI function calling docs (`platform.openai.com/docs/guides/function-calling`): [F] tools defined by JSON Schema `parameters` with `strict` mode; tool calls returned to application for execution; tool outputs returned as `function_call_output`; `tool_choice` including `allowed_tools`; parallel calls; streaming; tool definitions consume input tokens; guidance to keep initially available functions under ~20; tool search defers large tool sets; built-in tools can access MCP servers.
- Gemini function calling docs (`ai.google.dev/gemini-api/docs/function-calling`): [F] function declarations with name/description/`parameters` JSON Schema; model returns `function_call` steps; **application executes the function**; results returned as `function_result`; stateless mode requires full history; multiple functions parallel or sequential; tool declarations must be resent each request.
- Anthropic tool use docs (`platform.claude.com/docs/en/agents-and-tools/tool-use/overview`): [F] client tools defined with `input_schema`, application runs them and returns `tool_result`; server tools run on vendor infra; `tool_choice` can disable parallel use; `strict: true` for schema conformance; token cost includes `tools` parameter and tool blocks; MCP connector available.
- MCP architecture: [F] tool schemas via `tools/list` with JSON Schema `inputSchema`; protocol explicitly does not govern LLM use or context; authorization remains application responsibility.

## 5. Technical inferences

[I] All three providers expose a common conceptual shape — declared tool schema, model-emitted call, application-side execution, result returned — but with different field names (`parameters` vs `input_schema`) and turn formats. A normalised internal tool schema plus provider adapters makes switching feasible without rewriting business logic. [I] The application always executes tools; therefore the trust gateway can enforce permissions regardless of provider. [I] Vendor "server tools" that execute on provider infrastructure should be treated as external capabilities requiring explicit approval, not as ATLAS business tools. [I] A framework that owns the orchestration loop risks conflicting with AR-050/053/055; ATLAS should own the loop. [I] Tool definitions cost tokens; keep tool sets small and scoped (supports AR-052).

## 6. Trade-offs

| Criterion                        | Thin ATLAS runtime | Graph framework | Vendor agent platform |
| -------------------------------- | ------------------ | --------------- | --------------------- |
| Control of authz/approval/budget | Full               | Shared          | Limited               |
| Provider portability             | High               | Medium          | Low                   |
| Time to basic agent              | Medium             | Fast            | Fastest               |
| Lock-in                          | Low                | Framework       | Provider              |

## 7. Operational implications

Provider rate limits, residency/retention terms and metering must be researched (AD-26) before provider lock. Execution records must capture retrieved context, chosen tool, arguments, result and actor (AR-054). Deterministic paths must avoid model calls (AR-051). Untrusted tool outputs must be constrained (AR-056).

## 8. Recommendation

**Adopt a three-layer design: provider adapters behind a normalised tool schema; ATLAS-owned orchestration loop and trust gateway; ATLAS-owned agent registry, identity, permissions and execution records.** Do not select a single provider as the platform foundation. Provider and runtime products require product-lead approval after AD-26. Status: **RECOMMENDED ARCHITECTURE — providers open**.

## 9. Migration and lock-in risks

- Provider-specific turn formats must be isolated in adapters.
- Framework adoption later must not move authorization out of the gateway.
- Vendor server tools create data-residency dependencies; require explicit tenant consent.

## 10. Remaining uncertainties

Model quality/cost comparison, data residency and retention terms, evaluation tooling, streaming UX, and exact token budgets (AD-15/AD-26). No provider locked; no numbers invented.
