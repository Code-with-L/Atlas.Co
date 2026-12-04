import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { Config } from '../config.js';
import type { Database } from '../db/database.js';
import { clearCookie, readCookie } from '../identity/cookies.js';
import { findActiveSession } from '../identity/repository.js';
import { SYSTEM_PRINCIPAL_ID, type Principal } from '../identity/principal.js';
import { getCorrelationId } from './correlation.js';
import { unauthorized } from './errors.js';

export function principalOf(res: Response): Principal | undefined {
  return res.locals.principal as Principal | undefined;
}

export function createPrincipalMiddleware(config: Config, database?: Database): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    const sessionId = readCookie(req, config.SESSION_COOKIE_NAME);
    if (!sessionId || !database) {
      next();
      return;
    }
    const correlationId = getCorrelationId(res);
    try {
      const record = await database.withActor(
        { actorId: SYSTEM_PRINCIPAL_ID, correlationId },
        (client) => findActiveSession(client, sessionId),
      );
      if (!record) {
        clearCookie(res, config, config.SESSION_COOKIE_NAME);
        next();
        return;
      }
      res.locals.principal = {
        userId: record.user.id,
        sessionId: record.session_id,
        issuer: record.user.issuer,
        subject: record.user.subject,
        email: record.user.email,
        displayName: record.user.display_name,
        credentialVersion: record.credential_version,
      } satisfies Principal;
      next();
    } catch {
      // Invalid or expired credentials are treated as unauthenticated without detail.
      clearCookie(res, config, config.SESSION_COOKIE_NAME);
      next();
    }
  };
}

export const requirePrincipal: RequestHandler = (_req, res, next) => {
  const principal = principalOf(res);
  if (!principal) {
    next(unauthorized(getCorrelationId(res)));
    return;
  }
  next();
};
