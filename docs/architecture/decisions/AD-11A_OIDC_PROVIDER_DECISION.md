# AD-11A — Concrete OIDC Provider Decision (D.2)

**Status:** DECIDED under D.2 authorisation; implementation boundary is provider-independent.
**Date:** 03 Dec 2026
**Predecessors:** AD-11 (`AD-11_IDENTITY_PROVIDER.md`), `IDENTITY_PROVIDER_EVALUATION.md`, `PHASE_3_5_TECHNOLOGY_DECISIONS.md`, PD-04/PD-05.
**Scope:** Select the external OIDC provider for ATLAS authentication. Authorization remains ATLAS-owned; this decision does not delegate business policy to the provider.

## 1. Decision

**Selected provider: Keycloak (self-hosted/open-source distribution), used strictly as an external OIDC identity provider behind an ATLAS-owned OIDC integration boundary.**

- Authentication (credential verification, MFA, session policy at the IdP, SSO/SLO, identity brokering) is delegated to Keycloak.
- ATLAS validates the OIDC authentication result, establishes its own application principal and its own application session, and owns all organisation, workspace, membership, role, permission and explicit-deny decisions.
- No Keycloak service, realm or commercial account is provisioned by D.2. This is a product decision plus a provider-independent integration boundary; a real local Keycloak instance is required for live end-to-end sign-in (see §8).
- No custom IAM, password store, or second identity system is introduced.

## 2. Evidence classification

`[F]` = verified from a primary source fetched on 03 Dec 2026. `[I]` = inference; not a verified vendor commitment.

### 2.1 Keycloak (selected)

- `[F]` OpenID Connect, OAuth 2.0 and SAML 2.0 based on standard protocols — `https://www.keycloak.org/` (fetched 03 Dec 2026).
- `[F]` Single sign-on and single sign-out; identity brokering and social login; LDAP/Active Directory user federation; admin console for users, applications, sessions and fine-grained authorization policies; account console for profile, password, two-factor authentication, session management and account history — `https://www.keycloak.org/`.
- `[F]` Local development guides for Docker, Podman, ZIP, Kubernetes and OpenShift; current guides list 26.8.2/nightly; OIDC, DPoP, token exchange, MCP authorization-server and OpenTelemetry tracing guides — `https://www.keycloak.org/guides` (fetched 03 Dec 2026).
- `[F]` Source licence is Apache License 2.0 — `https://raw.githubusercontent.com/keycloak/keycloak/main/LICENSE.txt` (fetched 03 Dec 2026). Permissive: no copyleft obligation on ATLAS, no per-user licence restriction in the licence text.
- `[F]` CNCF incubation project — `https://www.keycloak.org/`.
- `[F]` A vendor news item on the same site announces planned removal of Fine-Grained Admin Permissions V1 in Keycloak 27 — `https://www.keycloak.org/` (03 Dec 2026). D.2 does not depend on that feature; it is recorded as a version-upgrade caveat.
- `[I]` No per-user SaaS fee applies to the self-hosted distribution; there is no Keycloak-hosted commercial MAU price list analogous to the managed providers below. This is an inference from the Apache 2.0 licence and the absence of a per-user price, not a vendor contract.
- `[I]` Operating cost is shifted to ATLAS: the team must run, patch, back up and monitor an identity service. This is the principal trade-off versus managed providers.

### 2.2 Managed alternatives (comparison evidence)

| Provider | Verified primary evidence (03 Dec 2026) | Material restriction for ATLAS |
| -------- | ---------------------------------------- | ------------------------------ |
| Auth0 (Okta) | Public pricing: Free $0 up to 25,000 MAU but only 5 Organizations; B2B Essentials from $150/month at 500 MAU, B2B Professional from $800/month at 500 MAU, Enterprise "Contact us". "Private Deployment" is an Enterprise add-on only. Log retention 1/5/10/30 days by tier. — `https://auth0.com/pricing` | `[F]` Per-MAU billing and `[F]` private deployment only at Enterprise add-on weaken the future customer-controlled deployment direction (PD-05) and introduce usage-based operating cost. |
| Zitadel | Pricing: Free $0 with 100 Daily Active Users; Pro US$100/month with 25,000 DAU; Enterprise self-hosted or cloud "Custom" with a **commercial licence** — `https://zitadel.com/pricing`. Repository licence: GNU AGPL-3.0 — `https://raw.githubusercontent.com/zitadel/zitadel/main/LICENSE` | `[F]` AGPL-3.0 network-use copyleft and `[F]` commercial licence for the enterprise/self-hosted tier are material commercial restrictions for a proprietary SaaS product. |
| Authentik | Core repository licence MIT, with `authentik/enterprise/` under a separate licence and `website/` under CC BY-SA 4.0 — `https://raw.githubusercontent.com/goauthentik/authentik/main/LICENSE` | `[I]` Permissive core, but a separately licensed enterprise directory means feature parity across tiers must be verified before relying on it; weaker ecosystem/adoption evidence than Keycloak in the approved architecture record. |
| Microsoft Entra External ID / Azure AD B2C | Microsoft CIAM documentation confirms social/enterprise/local accounts, OIDC/OAuth2/SAML identity providers, SSO, custom policies, MSAL libraries and Azure-hosted operation — `https://learn.microsoft.com/en-us/azure/active-directory-b2c/` (fetched 03 Dec 2026) | `[I]` Managed/Azure-hosted only; no customer-controlled self-hosted parity. Pricing was not verified from a primary pricing page (the attempted URL resolved to product documentation), so no commercial terms are claimed here. |

## 3. Evaluation against D.2 criteria

| Criterion | Keycloak (selected) | Managed alternative |
| --------- | ------------------- | ------------------- |
| OIDC standards compliance | `[F]` OIDC/OAuth 2.0/SAML 2.0; OIDC/DPoP/token-exchange guides | `[F]` Comparable OIDC support documented for managed providers |
| Secure browser auth and sessions | `[F]` SSO/SLO, account-console 2FA and session management; `[I]` ATLAS still owns its application session and must validate tokens | `[F]` Provider-managed sessions; `[I]` ATLAS still owns authorization |
| Organisation/membership integration | `[I]` Org membership stays in ATLAS by design; no IdP org feature becomes authoritative | `[F]` Auth0/Zitadel offer org constructs, but using them as authority would duplicate ATLAS ownership |
| SaaS suitability and cost | `[I]` No per-user licence; operational staff required | `[F]` Usage-based MAU/DAU pricing; enterprise tiers for private deployment |
| Customer-controlled deployment parity | `[F]` Self-hosted, Apache 2.0, Docker/Podman/Kubernetes guides — strongest parity | `[F]` Auth0 private deployment is an Enterprise add-on; `[I]` no self-host parity for managed Entra |
| Developer experience / local dev | `[F]` Docker, Podman, ZIP and Kubernetes getting-started guides | `[I]` Usually a hosted tenant and network access |
| Security capabilities: MFA, revocation | `[F]` 2FA/session management in account console, SSO/SLO, admin session control; `[I]` revocation propagation must be tested by ATLAS on every request | `[F]` Comparable managed features, often tier-gated |
| Portability / lock-in | `[F]` Standard OIDC claims + Apache 2.0; `[F]` AD-11 requires IdP claim mapping to be abstracted | `[I]` Greater dependency on vendor-specific org/session APIs |
| Licensing / commercial restrictions | `[F]` Apache 2.0, permissive | `[F]` Auth0 per-MAU + Enterprise-only private deployment; `[F]` Zitadel AGPL-3.0 + commercial enterprise licence |

## 4. Why Keycloak is the strongest fit

1. It is the leading candidate in the approved architecture (`AD-11`, `IDENTITY_PROVIDER_EVALUATION.md`); this decision resolves the open product question **without redesigning the approved boundary**.
2. `[F]` Apache 2.0 imposes no copyleft or per-user commercial restriction on ATLAS, unlike Zitadel's AGPL-3.0/commercial split.
3. `[F]` Self-hosting guides and permissive licensing give the strongest parity with the approved future customer-controlled deployment direction (PD-04/PD-05).
4. `[F]` OIDC/OAuth2/SAML, SSO/SLO, MFA and session control are available without per-MAU billing; `[F]` local Docker/Podman development is documented.
5. It keeps ATLAS-owned authorization clean: Keycloak supplies identity claims only; org → app → object → record → field → action → tool, explicit deny and opaque denials stay in ATLAS.

## 5. Consequences and accepted trade-offs

- ATLAS must operate, patch, back up and monitor Keycloak when moving beyond local development. This capability is **not** provided in D.2.
- Claim mapping is abstracted behind an ATLAS `OidcProvider` boundary; issuer, audience, JWKS and claim names are configuration, not code assumptions.
- Session revocation is enforced in ATLAS on every request (DB-backed sessions + user status/version), independently of the IdP session.
- No production Keycloak deployment, enterprise SSO administration, SCIM, or customer-controlled self-hosting is implemented in D.2.
- Managed providers remain an alternative behind the same adapter; switching must not require changes to business modules.

## 6. Verified facts vs assumptions

- All licence text, pricing figures and feature lists in §2 marked `[F]` were read from the named primary URLs on 03 Dec 2026.
- Cost/ops estimates, adoption judgements and deployment-parity conclusions marked `[I]` are inferences and are not vendor commitments.
- No commercial terms were invented; where primary pricing was not obtained (Entra), no numbers are claimed.

## 7. Relationship to D.2 implementation

- D.2 implements a **provider-independent OIDC boundary** (issuer/audience/JWKS validation, claim mapping, ATLAS session, sign-in/callback/sign-out and session-expiry handling).
- Live sign-in requires a locally running Keycloak realm and client configured through environment variables documented in `docs/product/D2_IMPLEMENTATION_REPORT.md`.
- Automated tests use an isolated in-process mock OIDC issuer with locally generated keys. This is a test fixture, not a production authentication mechanism, and is never available when `NODE_ENV=production`.

## 8. Migration runner decision (recorded with this decision gate)

**Selected: `node-pg-migrate` 9.0.0** (verified from `npm view node-pg-migrate version` on 03 Dec 2026).

- Rationale: Node/TypeScript-native, versioned up/down SQL migrations, transactional execution, no separate service or JVM, and reproducibility through `package-lock.json`.
- Migration artifacts are plain SQL via the `pgm.sql()` API; `node-pg-migrate` is a development tool, not a runtime dependency.
- D.2 creates the **first** application migration with this runner after this decision is recorded.
- The runtime PostgreSQL role is non-privileged, does not own business tables and does not have `BYPASSRLS`; migrations run under a separate owner role.
