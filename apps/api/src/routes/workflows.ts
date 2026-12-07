import { Router, type RequestHandler } from 'express';
import {
  workflowCancelSchema,
  workflowCreateSchema,
  workflowDraftSchema,
  workflowReconcileSchema,
  workflowReplaySchema,
  workflowRunSchema,
  workflowUpdateSchema,
} from '../workflow/http-schemas.js';
import type { WorkflowService } from '../workflow/service.js';
import { principalOf, requirePrincipal } from '../http/auth.js';
import { getCorrelationId } from '../http/correlation.js';
import { serviceUnavailable } from '../http/errors.js';
import { parseBody } from '../http/schemas.js';
import { scopeOf } from '../http/scope.js';

export function createWorkflowsRouter(service: WorkflowService | undefined): Router {
  const router = Router();
  router.use(requirePrincipal);
  const guard: RequestHandler = (_req, _res, next) => {
    if (!service) {
      next(serviceUnavailable('Workflow platform is not configured.'));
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

  router.get('/', async (_req, res, next) => {
    try {
      res.status(200).json({ workflows: await service?.listDefinitions(context(res)) });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const input = parseBody(workflowCreateSchema, req.body);
      res.status(201).json(
        await service?.createDefinition(context(res), {
          name: input.name,
          description: input.description,
          draft: {
            triggerType: input.draft.triggerType,
            triggerConfig: input.draft.triggerConfig,
            steps: input.draft.steps.map((step) => ({
              stepKey: step.stepKey,
              stepType: step.stepType,
              actionKey: step.actionKey,
              config: step.config,
              condition: step.condition,
            })),
          },
        }),
      );
    } catch (error) {
      next(error);
    }
  });

  router.get('/actions', async (_req, res, next) => {
    try {
      res.status(200).json({ actions: await service?.listActions(context(res)) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/executions', async (_req, res, next) => {
    try {
      res.status(200).json({ executions: await service?.listExecutions(context(res)) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/executions/:id', async (req, res, next) => {
    try {
      res.status(200).json(await service?.getExecution(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.post('/executions/:id/resume', async (req, res, next) => {
    try {
      res.status(200).json(await service?.resumeExecution(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.post('/executions/:id/cancel', async (req, res, next) => {
    try {
      parseBody(workflowCancelSchema, req.body ?? {});
      res.status(200).json(await service?.cancelInstance(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.post('/executions/:id/replay', async (req, res, next) => {
    try {
      const input = parseBody(workflowReplaySchema, req.body);
      res.status(200).json(
        await service?.replayInstance(context(res), req.params.id ?? '', {
          idempotencyKey: input.idempotencyKey,
          reason: input.reason,
        }),
      );
    } catch (error) {
      next(error);
    }
  });

  router.post('/executions/:id/reconcile', async (req, res, next) => {
    try {
      const input = parseBody(workflowReconcileSchema, req.body);
      res.status(200).json(
        await service?.reconcileInstance(context(res), req.params.id ?? '', {
          resolution: input.resolution,
          externalKey: input.externalKey,
          detail: input.detail,
        }),
      );
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      res.status(200).json(await service?.getDefinition(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const input = parseBody(workflowUpdateSchema, req.body);
      res.status(200).json(
        await service?.updateDefinition(context(res), req.params.id ?? '', {
          name: input.name,
          description: input.description,
        }),
      );
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id/draft', async (req, res, next) => {
    try {
      const input = parseBody(workflowDraftSchema, req.body);
      res.status(200).json(
        await service?.saveDraft(context(res), req.params.id ?? '', {
          triggerType: input.triggerType,
          triggerConfig: input.triggerConfig,
          steps: input.steps.map((step) => ({
            stepKey: step.stepKey,
            stepType: step.stepType,
            actionKey: step.actionKey,
            config: step.config,
            condition: step.condition,
          })),
        }),
      );
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/versions/:versionId/publish', async (req, res, next) => {
    try {
      res
        .status(200)
        .json(
          await service?.publish(context(res), req.params.id ?? '', req.params.versionId ?? ''),
        );
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/enable', async (req, res, next) => {
    try {
      res.status(200).json(await service?.setEnabled(context(res), req.params.id ?? '', true));
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/disable', async (req, res, next) => {
    try {
      res.status(200).json(await service?.setEnabled(context(res), req.params.id ?? '', false));
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/run', async (req, res, next) => {
    try {
      const input = parseBody(workflowRunSchema, req.body);
      res.status(201).json(
        await service?.runManual(context(res), req.params.id ?? '', {
          parameters: input.parameters,
          idempotencyKey: input.idempotencyKey,
        }),
      );
    } catch (error) {
      next(error);
    }
  });

  return router;
}
