import { Router } from 'express';
import type { Config } from './config.js';
import { openApiDocument } from './openapi.js';
import { createAuthRouter } from './routes/auth.js';
import { createCrmRouter } from './routes/crm.js';
import { createMeRouter } from './routes/me.js';
import { createTenancyRouter } from './routes/tenancy.js';
import { createDashboardRouter, createWorkRouter } from './routes/work.js';
import { createDurableRouter } from './routes/durable.js';
import { createAgentsRouter } from './routes/agents.js';
import { createWorkflowsRouter } from './routes/workflows.js';
import type { Services } from './services/index.js';

export function createV1Router(config: Config, services: Services = {}): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.status(200).json({
      name: 'ATLAS',
      apiVersion: 'v1',
      status: 'foundation',
    });
  });

  router.get('/openapi.json', (_req, res) => {
    res
      .status(200)
      .type('application/json')
      .send(JSON.stringify(openApiDocument, null, 2));
  });

  router.use('/auth', createAuthRouter(config, services.auth));
  router.use('/me', createMeRouter(services.gateway));
  router.use('/crm', createCrmRouter(services.crm));
  router.use('/work', createWorkRouter(services.work));
  router.use('/dashboard', createDashboardRouter(services.work));
  router.use('/durable', createDurableRouter(services.durable));
  router.use('/agents', createAgentsRouter(services.agents));
  router.use('/workflows', createWorkflowsRouter(services.workflows));
  router.use(
    '/',
    createTenancyRouter({
      organizations: services.organizations,
      workspaces: services.workspaces,
      memberships: services.memberships,
      audit: services.audit,
      gateway: services.gateway,
    }),
  );

  return router;
}
