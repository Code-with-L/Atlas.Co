# Phase 3 — AI Provider and Runtime Evaluation (AD-13 / AD-26)

**Status:** Phase 3.5 **APPROVED IN PRINCIPLE**: ATLAS-owned thin runtime + provider adapters. Concrete provider choice remains UNRESOLVED pending AD-26.

## Problem and criteria

Separate model providers, orchestration runtime and ATLAS-owned governance. Requirements: AR-011/012, AR-049–060, AR-063. ATLAS must retain agent identity, permissions, tool authorization, approvals, execution history, budgets and audit — the model is never the authority.

## Provider facts (verified 01 Dec 2026)

### OpenAI

- [F] Function calling: JSON Schema `parameters`, `strict` mode, `tool_choice` incl. allowed tools, parallel calls, streaming, tool definitions consume input tokens, guidance to keep initial functions under ~20 (`platform.openai.com/docs/guides/function-calling`).
- [F] Data controls: API data not used for training since 2023-03-01 unless opted in; abuse-monitoring logs up to 30 days by default; Zero Data Retention / Modified Abuse Monitoring require approval and have endpoint eligibility limits; regional data-residency guide; Enterprise Key Management with customer KMS for supported endpoints (`platform.openai.com/docs/guides/your-data.md`).
- Pricing: **not verified in this phase** — do not assume figures.

### Google Gemini

- [F] Function calling: JSON Schema declarations, application-side execution, stateless mode requires full history replay, parallel/sequential calls (`ai.google.dev/gemini-api/docs/function-calling`).
- [F] Pricing page (`ai.google.dev/gemini-api/docs/pricing`): paid tier examples — Gemini 4 Hydrogen $1.50 input / $7.50 output per 1M tokens standard; Batch/Flex cheaper; free-tier content may be used to improve products, paid tier not. **Volatile — re-verify at selection.**
- [F] Context windows: several models document up to 1M tokens.

### Anthropic Claude

- [F] Tool use: `input_schema`, client tools run in application, server tools run on vendor infrastructure, `strict: true` conformance, tool definitions and tool blocks count as tokens, MCP connector (`platform.claude.com/docs/en/agents-and-tools/tool-use/overview`).
- Pricing: **not verified in this phase** — do not assume figures.

### Cross-provider inference

[I] All three expose the same conceptual loop (declare tool schema → model emits call → application executes → result returned) but differ in field names and turn formats. A normalized internal tool schema plus adapters makes substitution feasible. [I] Vendor server tools execute outside ATLAS trust boundary and must be treated as external capabilities with explicit approval, not as ATLAS business tools.

## Runtime approaches

### 1. ATLAS-owned thin runtime + adapters — RECOMMENDED

- [I] Control of authorization, approval binding, budgets, ledger and crash recovery stays in ATLAS (blueprint §7).
- [I] Lowest provider lock-in; requires building orchestration and adapter layer.
- **Condition:** must be challenged against framework evidence below before final lock.

### 2. Framework-assisted orchestration (LangGraph-class) — CONDITIONAL

- [F] LangGraph documentation exists (location moved to docs.langchain.com/oss/python/langgraph/overview); no detailed capability claims relied upon.
- [I] Faster orchestration features; framework may own the loop, risking conflict with trust gateway and approval binding. Acceptable only if ATLAS retains gateway authority and can swap providers.

### 3. Vendor-specific agent platform — NOT RECOMMENDED

- [I] Conflicts with AR-060 provider portability and AD-07 deployment portability; model provider becomes platform foundation.

## AD-26 treatment

Question: provider terms, residency, metering. Affects provider choice, not architecture. Designable without: adapters, normalized tools, ATLAS-owned orchestration/approval/ledger/budgets. **Recommendation:** resolve before any provider lock; no figures invented for OpenAI/Anthropic.

## Verification approach

Adapter swap test; tool schema normalization test; prompt-injection adversarial test; approval fingerprint change test; provider failure/fallback; data-residency review; token-cost accounting.

## Conclusion

ATLAS-owned thin runtime + provider adapters — **RECOMMENDED**; specific providers **UNRESOLVED** pending AD-26 and product-lead approval. No provider integrated or selected.
