import type { Request, Response } from 'express';
import { appendAudit } from '../authorization/audit.js';
import type { Config } from '../config.js';
import type { Database } from '../db/database.js';
import {
  AUTH_STATE_COOKIE,
  PKCE_COOKIE,
  clearCookie,
  readCookie,
  setCookie,
} from '../identity/cookies.js';
import {
  revokeAllSessions,
  revokeSession,
  upsertUser,
  createSession,
} from '../identity/repository.js';
import {
  buildAuthorizationUrl,
  createPkceChallenge,
  exchangeCode,
  OidcError,
  randomOpaqueValue,
  verifyOidcToken,
} from '../identity/oidc.js';
import type { Principal } from '../identity/principal.js';
import { invalidCredentials, serviceUnavailable, unauthorized } from '../http/errors.js';
import { listOrganizationsForUser, listWorkspacesForUser } from '../tenancy/repository.js';

const OIDC_TIMEOUT_MS = 8000;

export interface AuthContext {
  hasOrganization: boolean;
  organizations: Array<{
    id: string;
    name: string;
    workspaces: Array<{ id: string; name: string }>;
  }>;
}

export class AuthService {
  constructor(
    private readonly config: Config,
    private readonly database: Database,
  ) {}

  async beginLogin(res: Response): Promise<{ authorizeUrl: string }> {
    const state = randomOpaqueValue();
    const verifier = randomOpaqueValue() + randomOpaqueValue();
    setCookie(res, this.config, AUTH_STATE_COOKIE, state, 600);
    setCookie(res, this.config, PKCE_COOKIE, verifier, 600);
    try {
      return {
        authorizeUrl: await buildAuthorizationUrl(
          this.config,
          state,
          await createPkceChallenge(verifier),
        ),
      };
    } catch (error) {
      clearCookie(res, this.config, AUTH_STATE_COOKIE);
      clearCookie(res, this.config, PKCE_COOKIE);
      throw toAuthError(error);
    }
  }

  async completeLogin(req: Request, res: Response, correlationId: string): Promise<AuthContext> {
    const state = readCookie(req, AUTH_STATE_COOKIE);
    const verifier = readCookie(req, PKCE_COOKIE);
    const queryState = typeof req.query.state === 'string' ? req.query.state : '';
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    clearCookie(res, this.config, AUTH_STATE_COOKIE);
    clearCookie(res, this.config, PKCE_COOKIE);
    if (!state || !verifier || !queryState || state !== queryState || !code) {
      throw invalidCredentials(correlationId);
    }

    let claims;
    try {
      const idToken = await withTimeout(exchangeCode(this.config, code, verifier));
      claims = await verifyOidcToken(idToken, this.config);
    } catch (error) {
      throw toAuthError(error);
    }

    const result = await this.database.withActor(
      { actorId: '00000000-0000-0000-0000-000000000000', correlationId },
      async (client) => {
        const user = await upsertUser(client, claims);
        // Before an organisation exists, the authenticated user is the actor
        // for their own sign-in audit event. Rebind the transaction-local
        // actor context to the resolved principal; no tenant context is set.
        await client.query(`SELECT set_config('app.actor_id', $1, true)`, [user.id]);
        const sessionId = await createSession(
          client,
          user.id,
          user.credential_version,
          this.config.SESSION_TTL_SECONDS,
        );
        await appendAudit(client, {
          actorUserId: user.id,
          action: 'auth.signed_in',
          resourceType: 'session',
          resourceId: sessionId,
          correlationId,
          detail: { outcome: 'authenticated' },
        });
        const organizations = await listOrganizationsForUser(client, user.id);
        const enriched: AuthContext['organizations'] = [];
        for (const organization of organizations) {
          const workspaces = await listWorkspacesForUser(client, organization.id, user.id);
          enriched.push({
            id: organization.id,
            name: organization.name,
            workspaces: workspaces.map((workspace) => ({ id: workspace.id, name: workspace.name })),
          });
        }
        return {
          sessionId,
          context: { hasOrganization: enriched.length > 0, organizations: enriched },
        };
      },
    );

    setCookie(
      res,
      this.config,
      this.config.SESSION_COOKIE_NAME,
      result.sessionId,
      this.config.SESSION_TTL_SECONDS,
    );
    return result.context;
  }

  async logout(principal: Principal | undefined, correlationId: string): Promise<void> {
    if (!principal) throw unauthorized(correlationId);
    await this.database.withActor({ actorId: principal.userId, correlationId }, async (client) => {
      await revokeSession(client, principal.sessionId);
      await appendAudit(client, {
        actorUserId: principal.userId,
        action: 'auth.signed_out',
        resourceType: 'session',
        resourceId: principal.sessionId,
        correlationId,
        detail: { outcome: 'signed_out' },
      });
    });
  }

  /** Revoke every session and invalidate outstanding credentials for a user. */
  async revokeUser(userId: string, correlationId: string): Promise<void> {
    await this.database.withActor({ actorId: userId, correlationId }, async (client) => {
      await revokeAllSessions(client, userId);
      await appendAudit(client, {
        actorUserId: userId,
        action: 'auth.sessions_revoked',
        resourceType: 'user',
        resourceId: userId,
        correlationId,
        detail: { outcome: 'revoked' },
      });
    });
  }
}

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(
        () => reject(new OidcError('Identity provider timed out.', 'provider')),
        OIDC_TIMEOUT_MS,
      ),
    ),
  ]);
}

function toAuthError(error: unknown): never {
  if (error instanceof OidcError) {
    if (error.kind === 'provider') throw serviceUnavailable('Identity provider is unavailable.');
    throw invalidCredentials();
  }
  throw invalidCredentials();
}
