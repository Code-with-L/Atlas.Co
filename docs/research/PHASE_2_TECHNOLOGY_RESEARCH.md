# ATLAS Phase 2 — Technology Research Log

**Date:** 01 Dec 2026
**Status:** Research only. No technology is locked. This log records what was checked, what is verified, and what remains open.
**Evidence legend:** `[FACT]` documented in primary/official sources · `[INFERENCE]` our reasoning from facts · `[REC]` ATLAS recommendation requiring approval

---

## 1. Databases and tenancy

### PostgreSQL row-level security — [FACT]

Source: https://www.postgresql.org/docs/current/ddl-rowsecurity.html (PostgreSQL 19 docs, accessed 01 Dec 2026)

- RLS restricts per-user row visibility/insert/update/delete in addition to SQL privileges. Tables have no policies by default; enabling RLS with no policy yields default-deny.
- Policies can be command- and role-specific; multiple policies combine with **OR** (permissive, default) or **AND** (restrictive). Restrictive policies provide a genuine deny-style primitive.
- **Superusers and roles with `BYPASSRLS` always bypass RLS.** Table owners normally bypass RLS unless `FORCE ROW LEVEL SECURITY` is set.
- Referential-integrity checks (unique/PK/FK) bypass RLS; docs warn of "covert channel" leaks and require care in schema/policy design.
- Policy expressions using sub-SELECTs can create race conditions and information leakage; docs suggest `FOR SHARE`, security-definer functions or locking strategies.
- For backups, `row_security = off` throws an error rather than silently filtering rows — a useful safety property.

### PostgreSQL JSON/JSONB — [FACT]

Source: https://www.postgresql.org/docs/current/datatype-json.html

- `jsonb` stores decomposed binary format, supports indexing; `json` preserves exact text and is reparsed per use. Docs recommend `jsonb` for most applications.
- GIN indexes support key-exists, containment (`@>`) and jsonpath operators; `jsonb_path_ops` is smaller/more specific but cannot answer key-existence queries. Expression indexes can target specific keys.
- Docs warn: any update to a JSON document takes a **row-level lock on the whole row**; keep documents small and atomic.
- Docs recommend that even flexible JSON documents have a somewhat fixed structure for useful queries.

**[INFERENCE]** Postgres can support both typed core tables and tenant-scoped custom attributes in one portable engine, but RLS bypass roles and JSONB lock behaviour are real design risks that need explicit controls (no superuser app role, small JSON documents, indexed expression strategy).

---

## 2. Workflow and durable execution

### Temporal — [FACT]

Source: https://docs.temporal.io/ (accessed 01 Dec 2026)

- Open-source durable execution platform; guarantees applications resume exactly where they left off after crashes, network failures or outages, including long delays.
- Supports self-hosting or Temporal Cloud.

### BullMQ — [FACT]

Source: https://docs.bullmq.io/ (accessed 01 Dec 2026)

- Distributed job/message queue; natively TypeScript/JS, Python, Elixir, Rust, .NET, Go, PHP.
- Runs on Redis 6.2+ (or Valkey/Dragonfly) **or PostgreSQL 13+** using the same API.
- At-least-once delivery: jobs may be reprocessed after worker crash/lock loss; processors must be idempotent.
- State transitions atomic (Lua scripts on Redis, transactional SQL functions on Postgres).
- Features: FIFO/LIFO, priorities, delayed jobs, cron/repeat schedulers, retries with backoff, deduplication, rate limiting, global concurrency, parent-child flows, cancellation, stalled-job recovery, OpenTelemetry support.

**[INFERENCE]** Temporal directly satisfies durable-execution requirements (AR-038/039/042) but adds an operational service; BullMQ with a Postgres backend reduces deployment complexity but requires ATLAS to implement workflow-level durability, versioning and approval semantics itself. This is a genuine trade-off, not a feature-list decision.

---

## 3. AI agents and tool protocols

### MCP — [FACT]

Source: https://modelcontextprotocol.io/docs/concepts/architecture (MCP architecture overview, 2026-07-28 spec)

- MCP is a client-server protocol; hosts create one client per server. Local servers use stdio; remote servers use Streamable HTTP with bearer/API-key auth; OAuth is recommended for token acquisition.
- Data layer is JSON-RPC 2.0 with discovery (`server/discover`), tools (`tools/list`, `tools/call`), resources and prompts; client elicitation supported.
- Protocol is **stateless**: each request carries version, capabilities and identity in `_meta`.
- Tool definitions include `name`, human-readable `title`, `description` and JSON Schema `inputSchema`.
- Change notifications are opt-in and **best effort**; clients should still poll for freshness.
- MCP explicitly "does not dictate how AI applications use LLMs or manage the provided context" — authorization remains ATLAS's responsibility.
- Tasks extension allows durable handles for long-running requests.

**[INFERENCE]** MCP is a suitable _interop surface_ for AR-064, but because it does not define authorization, every MCP tool must route through the ATLAS trust gateway and operation layer (AR-050/063).

### LangGraph — [FACT]

Source: https://langchain-ai.github.io/langgraph/ (documentation moved to docs.langchain.com/oss/python/langgraph/overview) — location verified; detailed claims not relied upon.

### Identity provider — Keycloak [FACT]

Source: https://www.keycloak.org/ (accessed 01 Dec 2026)

- Open-source IAM; SSO/SLO, identity brokering, social login, LDAP/AD federation, standard protocols (OIDC, OAuth 2.0, SAML 2.0), fine-grained authorization services, central admin and account consoles, clustering.

**[INFERENCE]** An external IdP can satisfy authentication/session portions of AR-013, but ATLAS must still own business authorization (AR-008/009) inside the platform.

---

## 4. Frontend and observability

### Vite — [FACT]

Source: https://vite.dev/guide/ (accessed 01 Dec 2026)

- Build tool: dev server with HMR over native ES modules, production build via Rolldown producing static assets.
- Extensible via plugin/JS API; supports multi-page apps; framework-agnostic templates (React, Vue, etc.).
- Requires Node 20.19+/22.12+; production target defaults to widely available browsers.

### Tauri — [FACT]

Source: https://tauri.app/ (accessed 01 Dec 2026)

- Cross-platform app framework: frontend-independent (any web stack), Rust application logic, builds for Linux/macOS/Windows/Android/iOS from one codebase; uses OS native web renderer; apps as small as ~600 KB.

**[INFERENCE]** A web SPA with a framework-agnostic build is compatible with a later Tauri shell; this supports PD-06 (web-first, desktop later) without building desktop now.

### OpenTelemetry — [FACT]

Source: https://opentelemetry.io/docs/what-is-opentelemetry/

- Vendor-agnostic observability framework/toolkit for traces, metrics and logs; **not** a backend.
- Specification, OTLP protocol, semantic conventions, language SDKs, auto-instrumentation, Collector.
- Explicit goal: "You own the data that you generate. There's no vendor lock-in."

**[INFERENCE]** OTel fits AR-075 and PD-04 portability: instrumentation stays portable across SaaS and self-hosted backends.

---

## 5. Deliberately unresolved research

No primary research was completed for: database product final selection benchmarks, exact RLS performance under ATLAS workload, workflow engine operational cost at ATLAS scale, specific LLM provider contracts/pricing, React state-management options, CSS/design-system tooling, backup/RPO tooling, container orchestration comparison, webhook journal patterns, and search engine comparison. These remain **pending**; any choice made now would be premature.

---

## Sources consulted (primary)

1. PostgreSQL RLS — https://www.postgresql.org/docs/current/ddl-rowsecurity.html
2. PostgreSQL JSON types — https://www.postgresql.org/docs/current/datatype-json.html
3. Temporal Platform docs — https://docs.temporal.io/
4. BullMQ docs — https://docs.bullmq.io/
5. MCP architecture — https://modelcontextprotocol.io/docs/concepts/architecture
6. LangGraph docs location — https://langchain-ai.github.io/langgraph/
7. Keycloak — https://www.keycloak.org/
8. Vite guide — https://vite.dev/guide/
9. Tauri — https://tauri.app/
10. OpenTelemetry — https://opentelemetry.io/docs/what-is-opentelemetry/

Earlier competitor research remains in `docs/research/company-studies/`; external ChatGPT research is in `docs/research/external/` and is not authority over product decisions.

---

## 6. Phase 2.1 additional sources

11. Temporal documentation index (`llms.txt`) — https://docs.temporal.io/llms.txt — [F] workflow versioning, patching, signals/queries/updates, event history, Continue-As-New, Worker Versioning, Schedule, self-hosting guide.
12. pg-boss README — https://github.com/timgit/pg-boss — [F] `SKIP LOCKED`, jobs in existing DB transaction, dependency workflow orchestration, cron/RRule, DLQ redrive, exponential backoff, OTel, MIT licence, PG13+.
13. PgBouncer feature map — https://www.pgbouncer.org/features.html — [F] transaction pooling breaks `SET`/`RESET`, `LISTEN`, prepared statements; session pooling supports all features.
14. OpenAI function calling — https://platform.openai.com/docs/guides/function-calling — [F] JSON Schema tools, strict mode, `tool_choice` allowed tools, parallel calls, streaming, tool token cost, <20 initial functions guidance.
15. Gemini function calling — https://ai.google.dev/gemini-api/docs/function-calling — [F] function declarations, application-side execution, stateless history requirement, parallel/sequential calls.
16. Anthropic tool use — https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview — [F] `input_schema`, client vs server tools, `tool_choice`, strict mode, token accounting, MCP connector.

These sources support the AD-09–AD-13 dossiers in `docs/architecture/decisions/`. No provider or product was selected by this research.
