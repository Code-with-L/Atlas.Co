# AD-11 Decision Dossier — Identity Provider

**Status:** APPROVED IN PRINCIPLE Phase 3.5 — external OIDC IdP boundary + ATLAS-owned authorization; concrete product open pending security/licence/ops review.
**Date:** 01 Dec 2026; closure 02 Dec 2026

## 1. Problem statement

Authenticate users (AR-013) while ATLAS owns business authorization (AR-008/009/015), organisation membership (AR-007), agent identities (AR-011) and service identities (AR-011/063). Must work in SaaS and future customer-controlled deployment (AD-07) without building a full custom IAM.

## 2. Requirements

AR-007 central identity · AR-008 layered authz · AR-009 explicit deny · AR-013 authentication baseline · AR-014 team grants · AR-015 explainability · AR-016 delegated admin · AR-011/012 agent identity/tools · AR-074 encryption · PD-04/05.

## 3. Alternatives

1. **External OIDC IdP + ATLAS authorization service** (Keycloak self-hostable, or managed OIDC provider).
2. **Managed IdP only** with minimal ATLAS identity tables.
3. **Minimal internal identity layer + external IdP** (hybrid: IdP holds credentials, ATLAS holds memberships/policies).
4. **Full in-house IAM** — rejected without compelling reason.

## 4. Primary sources and verified facts

Keycloak (`keycloak.org`): [F] OIDC/OAuth 2.0/SAML 2.0; SSO and single sign-out; identity brokering and social login; LDAP/AD federation; central admin and account consoles; fine-grained authorization services; clustering. CNCF incubation project.
MCP architecture: [F] remote MCP recommends OAuth for token acquisition — relevant to AR-064 later.
Verified competitor evidence: Microsoft Entra/External Client Apps; Zoho Directory; ServiceNow ACLs/role masking; Salesforce shared-account warning (per-user identity propagation).

## 5. Technical inferences

[I] Authentication (proof of identity, MFA, sessions, token lifecycle) is a solved, standards-based problem best delegated. [I] Authorization in ATLAS is tenant-, record-, field- and tool-aware; it cannot be delegated entirely to an IdP without losing explainability and deny semantics (AR-009/015). [I] Agent identities should be first-class principals in ATLAS's authorization system; using an IdP service account for all agents would collapse auditability. [I] A self-hostable IdP preserves AD-07; a managed IdP reduces ops but conflicts with future customer-controlled deployment unless an adapter exists.

## 6. Trade-offs

| Criterion           | Keycloak-class self-hosted | Managed OIDC | Hybrid minimal internal |
| ------------------- | -------------------------- | ------------ | ----------------------- |
| Self-hosting parity | Strong                     | Weak         | Strong                  |
| Operational burden  | High                       | Low          | Medium                  |
| Standards           | OIDC/SAML                  | OIDC/SAML    | Depends on IdP          |
| Business authz      | ATLAS                      | ATLAS        | ATLAS                   |
| Lock-in             | Low                        | Medium       | Medium                  |

## 7. Operational implications

Token lifecycle, session revocation and key rotation must be tested (AR-013). Organisation membership changes must propagate to agent and integration identities. Secrets in managed store (NFR-04).

## 8. Recommendation

**Use an external standards-based IdP for authentication and an ATLAS-owned authorization service for business policy.** Keycloak-class self-hostable IdP is the leading candidate for deployment parity; managed OIDC remains an alternative behind an adapter. Product selection **requires product-lead approval** (AD-11). No custom IAM.

## 9. Migration and lock-in risks

- IdP-specific claims mapping must be abstracted.
- Moving from managed to self-hosted IdP requires identity migration plan.
- Service/agent identities must be portable across IdP changes.

## 10. Remaining uncertainties

Cost/ops comparison, customer-controlled IdP expectations, SCIM/provisioning needs (AR-098 is High), SSO readiness scope. No numeric targets invented.
