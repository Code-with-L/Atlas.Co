import { Router, type RequestHandler } from 'express';
import { agentCreateSchema, agentRunCreateSchema, agentVersionSchema } from '../agent/schemas.js';
import type { AgentService } from '../agent/service.js';
import type { RunRequest } from '../agent/runtime.js';
import { principalOf, requirePrincipal } from '../http/auth.js';
import { getCorrelationId } from '../http/correlation.js';
import { serviceUnavailable } from '../http/errors.js';
import { parseBody } from '../http/schemas.js';
import { scopeOf } from '../http/scope.js';

export function createAgentsRouter(service: AgentService | undefined): Router {
  const router = Router();
  router.use(requirePrincipal);
  const guard: RequestHandler = (_req, _res, next) => {
    if (!service) {
      next(serviceUnavailable('Agent platform is not configured.'));
      return;
    }
    next();
  };
  router.use(guard);

  function context(res: Parameters<RequestHandler>[1]) {
    const principal = principalOf(res);
    if (!principal) throw serviceUnavailable('Authenticated principal is unavailable.');
    return { principal, scope: scopeOf(res), correlationId: getCorrelationId(res) };
  }

  router.get('/tools', async (_req, res, next) => {
    try {
      res.status(200).json({ tools: await service?.listTools(context(res)) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/runs', async (_req, res, next) => {
    try {
      res.status(200).json({ runs: await service?.listRuns(context(res)) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/runs/:id', async (req, res, next) => {
    try {
      res.status(200).json(await service?.getRun(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.post('/runs/:id/cancel', async (req, res, next) => {
    try {
      res.status(200).json(await service?.cancelRun(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.post('/runs/:id/resume', async (req, res, next) => {
    try {
      const input = parseBody(agentRunCreateSchema, req.body);
      const request: RunRequest = {
        input: input.input,
        tool: input.tool,
        idempotencyKey: input.idempotencyKey,
      };
      res.status(200).json(await service?.resumeRun(context(res), req.params.id ?? '', request));
    } catch (error) {
      next(error);
    }
  });

  router.get('/', async (_req, res, next) => {
    try {
      res.status(200).json({ agents: await service?.listAgents(context(res)) });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const input = parseBody(agentCreateSchema, req.body);
      res.status(201).json(
        await service?.createAgent(context(res), {
          name: input.name,
          description: input.description,
          instructions: input.instructions,
          toolKeys: input.toolKeys,
          budget: input.budget as Record<string, unknown> | undefined,
          providerAdapter: input.providerAdapter,
        }),
      );
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      res.status(200).json(await service?.getAgent(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/versions', async (req, res, next) => {
    try {
      const input = parseBody(agentVersionSchema, req.body);
      res.status(201).json(
        await service?.createVersion(context(res), req.params.id ?? '', {
          instructions: input.instructions,
          description: input.description,
          toolKeys: input.toolKeys,
          budget: input.budget as Record<string, unknown> | undefined,
          providerAdapter: input.providerAdapter,
        }),
      );
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/enable', async (req, res, next) => {
    try {
      res.status(200).json(await service?.setStatus(context(res), req.params.id ?? '', 'enabled'));
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/disable', async (req, res, next) => {
    try {
      res.status(200).json(await service?.setStatus(context(res), req.params.id ?? '', 'disabled'));
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/runs', async (req, res, next) => {
    try {
      const input = parseBody(agentRunCreateSchema, req.body);
      const request: RunRequest = {
        input: input.input,
        tool: input.tool,
        idempotencyKey: input.idempotencyKey,
      };
      res.status(201).json(await service?.startRun(context(res), req.params.id ?? '', request));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
