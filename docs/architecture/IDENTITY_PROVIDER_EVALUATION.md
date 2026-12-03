# Phase 3 — Identity Provider Evaluation (AD-11)

**Status:** Phase 3.5 boundary **APPROVED**: external OIDC IdP + ATLAS-owned authorization. Specific product remains open.

## Problem and criteria

AR-007/013–016 require central identity, SSO readiness, MFA, sessions, token lifecycle, invitations and revocation. ATLAS must own business authorization, scoped decisions and agent/integration identities (AD-03/05). No custom IAM.

## Candidates

### Keycloak-class self-hostable OIDC — RECOMMENDED (CONDITIONAL)

- [F] Apache 2.0 licence (`github.com/keycloak/keycloak/main/LICENSE.txt`).
- [F] SSO/SLO, OIDC/OAuth 2.0/SAML 2.0, identity brokering, social login, LDAP/AD federation, central admin/account consoles, fine-grained authorization services, clustering (`keycloak.org`).
- [I] Strongest deployment parity with future customer-controlled environments; no per-user licence fee verified here.
- [I] Operational burden: ATLAS must run/patch/backup an identity service; requires ops capability.
- **Conditions:** team capacity to operate IAM; security review before selection.

### Managed OIDC provider — CONDITIONAL

- [I] Lower operational burden, strong availability; but customer-controlled deployment parity is weaker and vendor pricing/lock-in require verification.
- [I] Acceptable if behind an adapter and if enterprise SSO requirements demand it.

### Minimal internal identity layer + external IdP — CONDITIONAL

- [I] IdP holds credentials; ATLAS holds memberships/policies. This is effectively the recommended architecture, not a separate product choice.

### Custom IAM — NOT RECOMMENDED

- [I] MFA, recovery, session revocation and SSO are solved problems; building them is out of scope for 12 capabilities.

## Authorization boundary (unchanged)

Authentication is delegated; authorization stays in ATLAS: org → app → object → record → field → action → tool, explicit deny, opaque external denial references, scoped decisions for internal calls, execution-time revalidation, agent/service/integration principals (blueprint §6).

## Verification approach

Token validation and expiry; MFA/session policy; revocation propagation to queued jobs/agent runs; SSO brokering test; no business policy delegated to IdP; self-hosted trial if Keycloak chosen.

## Conclusion

External OIDC IdP + ATLAS authorization — **RECOMMENDED**; Keycloak-class is leading candidate; product choice requires product-lead approval and security review. No service provisioned.
