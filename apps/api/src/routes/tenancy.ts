import { Router, type RequestHandler } from 'express';
import { forbidden, serviceUnavailable } from '../http/errors.js';
import { getCorrelationId } from '../http/correlation.js';
import { principalOf, requirePrincipal } from '../http/auth.js';
import { parseBody } from '../http/schemas.js';
import { scopeOf } from '../http/scope.js';
import {
  denyCreateSchema,
  membershipChangeSchema,
  organizationCreateSchema,
  organizationUpdateSchema,
  workspaceCreateSchema,
  workspaceUpdateSchema,
} from '../http/schemas.js';
import type {
  AuditService,
  MembershipService,
  OrganizationService,
  WorkspaceService,
} from '../services/tenant-services.js';
import type { TrustGateway } from '../authorization/gateway.js';

interface TenancyRoutes {
  organizations: OrganizationService | undefined;
  workspaces: WorkspaceService | undefined;
  memberships: MembershipService | undefined;
  audit: AuditService | undefined;
  gateway: TrustGateway | undefined;
}

export function createTenancyRouter(routes: TenancyRoutes): Router {
  const router = Router();

  const protectedPaths = ['/organizations', '/workspaces'];
  router.use(protectedPaths, requirePrincipal);

  const guard: RequestHandler = (_req, _res, next) => {
    if (!routes.organizations || !routes.workspaces || !routes.memberships || !routes.gateway) {
      next(serviceUnavailable('Application database is not configured.'));
      return;
    }
    next();
  };
  router.use(protectedPaths, guard);

  function ensureOrganizationMatch(
    req: Parameters<RequestHandler>[0],
    res: Parameters<RequestHandler>[1],
  ): void {
    const requested = req.params.id ?? req.params.organizationId;
    if (scopeOf(res).organizationId !== requested) {
      throw forbidden(getCorrelationId(res));
    }
  }

  router.get('/organizations', async (_req, res, next) => {
    try {
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      res.status(200).json({
        organizations: await routes.organizations?.list(principal, getCorrelationId(res)),
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/organizations', async (req, res, next) => {
    try {
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      const input = parseBody(organizationCreateSchema, req.body);
      const result = await routes.organizations?.create(principal, input, getCorrelationId(res));
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/organizations/:id', async (req, res, next) => {
    try {
      ensureOrganizationMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      res
        .status(200)
        .json(await routes.organizations?.get(principal, scopeOf(res), getCorrelationId(res)));
    } catch (error) {
      next(error);
    }
  });

  router.patch('/organizations/:id', async (req, res, next) => {
    try {
      ensureOrganizationMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      const input = parseBody(organizationUpdateSchema, req.body);
      res
        .status(200)
        .json(
          await routes.organizations?.update(
            principal,
            scopeOf(res),
            input.name,
            getCorrelationId(res),
          ),
        );
    } catch (error) {
      next(error);
    }
  });

  router.get('/organizations/:id/workspaces', async (req, res, next) => {
    try {
      ensureOrganizationMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      res.status(200).json({
        workspaces: await routes.workspaces?.list(principal, scopeOf(res), getCorrelationId(res)),
      });
    } catch (error) {
      next(error);
    }
  });

  // Scope-selected aliases used by the web client. The organisation comes from
  // the verified request context, never from the body.
  router.get('/workspaces', async (_req, res, next) => {
    try {
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      res.status(200).json({
        workspaces: await routes.workspaces?.list(principal, scopeOf(res), getCorrelationId(res)),
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/workspaces', async (req, res, next) => {
    try {
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      const input = parseBody(workspaceCreateSchema, req.body);
      res
        .status(201)
        .json(
          await routes.workspaces?.create(principal, scopeOf(res), input, getCorrelationId(res)),
        );
    } catch (error) {
      next(error);
    }
  });

  router.post('/organizations/:id/workspaces', async (req, res, next) => {
    try {
      ensureOrganizationMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      const input = parseBody(workspaceCreateSchema, req.body);
      res
        .status(201)
        .json(
          await routes.workspaces?.create(principal, scopeOf(res), input, getCorrelationId(res)),
        );
    } catch (error) {
      next(error);
    }
  });

  router.get('/workspaces/:id', async (req, res, next) => {
    try {
      ensureWorkspaceMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      res
        .status(200)
        .json(
          await routes.workspaces?.get(
            principal,
            scopeOf(res),
            req.params.id ?? '',
            getCorrelationId(res),
          ),
        );
    } catch (error) {
      next(error);
    }
  });

  router.patch('/workspaces/:id', async (req, res, next) => {
    try {
      ensureWorkspaceMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      const input = parseBody(workspaceUpdateSchema, req.body);
      res
        .status(200)
        .json(
          await routes.workspaces?.update(
            principal,
            scopeOf(res),
            req.params.id ?? '',
            input.name,
            getCorrelationId(res),
          ),
        );
    } catch (error) {
      next(error);
    }
  });

  router.get('/organizations/:id/memberships', async (req, res, next) => {
    try {
      ensureOrganizationMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      res.status(200).json({
        memberships: await routes.memberships?.listOrganization(
          principal,
          scopeOf(res),
          getCorrelationId(res),
        ),
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/workspaces/:id/memberships', async (req, res, next) => {
    try {
      ensureWorkspaceMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      res.status(200).json({
        memberships: await routes.memberships?.listWorkspace(
          principal,
          scopeOf(res),
          getCorrelationId(res),
        ),
      });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/organizations/:id/memberships/:userId', async (req, res, next) => {
    try {
      ensureOrganizationMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      const input = parseBody(membershipChangeSchema, req.body);
      res
        .status(200)
        .json(
          await routes.memberships?.change(
            principal,
            scopeOf(res),
            req.params.userId ?? '',
            input,
            getCorrelationId(res),
          ),
        );
    } catch (error) {
      next(error);
    }
  });

  router.post('/organizations/:id/denies', async (req, res, next) => {
    try {
      ensureOrganizationMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      const input = parseBody(denyCreateSchema, req.body);
      await routes.memberships?.addDeny(
        principal,
        scopeOf(res),
        {
          action: input.action,
          workspaceId: input.workspaceId,
          userId: input.userId,
          reasonCode: input.reasonCode,
        },
        getCorrelationId(res),
      );
      res.status(201).json({ status: 'created' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/organizations/:id/audit', async (req, res, next) => {
    try {
      ensureOrganizationMatch(req, res);
      const principal = principalOf(res);
      if (!principal) throw forbidden(getCorrelationId(res));
      res.status(200).json({
        events: await routes.audit?.list(principal, scopeOf(res), getCorrelationId(res)),
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

function ensureWorkspaceMatch(
  req: Parameters<RequestHandler>[0],
  res: Parameters<RequestHandler>[1],
): void {
  if (scopeOf(res).workspaceId !== req.params.id) {
    throw forbidden(getCorrelationId(res));
  }
}
