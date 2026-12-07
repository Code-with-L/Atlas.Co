import { Router, type RequestHandler } from 'express';
import type { TrustGateway } from '../authorization/gateway.js';
import type { Action } from '../authorization/policy.js';
import { principalOf, requirePrincipal } from '../http/auth.js';
import { getCorrelationId } from '../http/correlation.js';
import { serviceUnavailable } from '../http/errors.js';
import { scopeOf } from '../http/scope.js';

interface NavCheck {
  id: string;
  label: string;
  path: string;
  action: Action;
}

/** Navigation is derived server-side; the browser never decides permissions. */
const ORGANISATION_NAV: NavCheck[] = [
  { id: 'context', label: 'Context', path: '/context', action: 'organization.read' },
  { id: 'crm', label: 'CRM', path: '/crm', action: 'crm.read' },
  { id: 'pipelines', label: 'Pipelines', path: '/pipelines', action: 'crm.read' },
  { id: 'tasks', label: 'Tasks & Activities', path: '/tasks', action: 'work.read' },
  { id: 'dashboard', label: 'Dashboard', path: '/dashboard', action: 'dashboard.read' },
  { id: 'agents', label: 'Agents', path: '/agents', action: 'agent.run.read' },
  { id: 'workflows', label: 'Workflows', path: '/workflows', action: 'workflow.read' },
  { id: 'workspaces', label: 'Workspaces', path: '/workspaces', action: 'workspace.read' },
  {
    id: 'organization-access',
    label: 'Organisation & access',
    path: '/organization/access',
    action: 'membership.read',
  },
];

export function createMeRouter(gateway: TrustGateway | undefined): Router {
  const router = Router();
  router.use(requirePrincipal);

  const guard: RequestHandler = (_req, _res, next) => {
    if (!gateway) {
      next(serviceUnavailable('Application authorisation is not configured.'));
      return;
    }
    next();
  };
  router.use(guard);

  router.get('/access', async (_req, res, next) => {
    try {
      const principal = principalOf(res);
      if (!principal || !gateway) {
        throw serviceUnavailable('Authorisation context is unavailable.');
      }
      const trust = gateway;
      const scope = scopeOf(res);
      const correlationId = getCorrelationId(res);
      const areas: Array<{ id: string; label: string; path: string }> = [];

      if (!scope.organizationId) {
        areas.push({
          id: 'onboarding',
          label: 'Register organisation',
          path: '/onboarding/organization',
        });
      } else {
        for (const check of ORGANISATION_NAV) {
          if (await trust.can(principal, scope, check.action, correlationId)) {
            areas.push({ id: check.id, label: check.label, path: check.path });
          }
        }
      }

      areas.push({ id: 'account', label: 'Account', path: '/account' });
      res.status(200).json({
        areas,
        scope: {
          organizationId: scope.organizationId ?? null,
          workspaceId: scope.workspaceId ?? null,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
