import { Router, type RequestHandler } from 'express';
import type { Scope } from '../authorization/gateway.js';
import { principalOf, requirePrincipal } from '../http/auth.js';
import { getCorrelationId } from '../http/correlation.js';
import { serviceUnavailable, unprocessable } from '../http/errors.js';
import { parseBody } from '../http/schemas.js';
import { scopeOf } from '../http/scope.js';
import {
  activityCreateSchema,
  activityQuerySchema,
  taskCreateSchema,
  taskQuerySchema,
  taskUpdateSchema,
} from '../work/schemas.js';
import type { WorkService } from '../work/service.js';

function createGuard(work: WorkService | undefined): RequestHandler {
  return (_req, _res, next) => {
    if (!work) {
      next(serviceUnavailable('Work Management service is not configured.'));
      return;
    }
    next();
  };
}

function context(res: Parameters<RequestHandler>[1]) {
  const principal = principalOf(res);
  if (!principal) throw serviceUnavailable('Authenticated principal is unavailable.');
  return { principal, scope: scopeOf(res) as Scope, correlationId: getCorrelationId(res) };
}

export function createWorkRouter(work: WorkService | undefined): Router {
  const router = Router();
  router.use(requirePrincipal, createGuard(work));

  router.get('/tasks', async (req, res, next) => {
    try {
      const query = taskQuerySchema.safeParse(req.query);
      if (!query.success) throw unprocessable('Invalid task query.');
      res.status(200).json(await work?.listTasks(context(res), query.data));
    } catch (error) {
      next(error);
    }
  });

  router.post('/tasks', async (req, res, next) => {
    try {
      res
        .status(201)
        .json(await work?.createTask(context(res), parseBody(taskCreateSchema, req.body)));
    } catch (error) {
      next(error);
    }
  });

  router.get('/tasks/:id', async (req, res, next) => {
    try {
      res.status(200).json(await work?.getTask(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.patch('/tasks/:id', async (req, res, next) => {
    try {
      res
        .status(200)
        .json(
          await work?.updateTask(
            context(res),
            req.params.id ?? '',
            parseBody(taskUpdateSchema, req.body),
          ),
        );
    } catch (error) {
      next(error);
    }
  });

  router.post('/tasks/:id/complete', async (req, res, next) => {
    try {
      res.status(200).json(await work?.completeTask(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.get('/activities', async (req, res, next) => {
    try {
      const query = activityQuerySchema.safeParse(req.query);
      if (!query.success) throw unprocessable('Invalid activity query.');
      res.status(200).json({ activities: await work?.listActivities(context(res), query.data) });
    } catch (error) {
      next(error);
    }
  });

  router.post('/activities', async (req, res, next) => {
    try {
      res
        .status(201)
        .json(await work?.createActivity(context(res), parseBody(activityCreateSchema, req.body)));
    } catch (error) {
      next(error);
    }
  });

  router.get('/records/:id/activities', async (req, res, next) => {
    try {
      res.status(200).json({
        activities: await work?.listActivities(context(res), {
          relatedRecordId: req.params.id,
          limit: 50,
        }),
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

export function createDashboardRouter(work: WorkService | undefined): Router {
  const router = Router();
  router.use(requirePrincipal, createGuard(work));
  router.get('/', async (_req, res, next) => {
    try {
      res.status(200).json(await work?.dashboard(context(res)));
    } catch (error) {
      next(error);
    }
  });
  return router;
}
