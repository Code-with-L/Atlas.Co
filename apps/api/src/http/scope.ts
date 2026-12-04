import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { Scope, TrustGateway } from '../authorization/gateway.js';
import { getCorrelationId } from './correlation.js';
import { principalOf } from './auth.js';

export function scopeOf(res: Response): Scope {
  return (res.locals.scope as Scope | undefined) ?? {};
}

export function createScopeMiddleware(gateway: TrustGateway): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    const principal = principalOf(res);
    if (!principal) {
      next();
      return;
    }
    try {
      res.locals.scope = await gateway.resolveScope(
        principal,
        req.header('x-atlas-organization') ?? undefined,
        req.header('x-atlas-workspace') ?? undefined,
        getCorrelationId(res),
      );
      next();
    } catch (error) {
      next(error);
    }
  };
}
