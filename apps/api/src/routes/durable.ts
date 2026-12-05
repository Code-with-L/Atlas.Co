import { Router, type RequestHandler } from 'express';
import type { OperationIntent } from '../d6/fingerprint.js';
import {
  approvalCreateSchema,
  approvalDecisionSchema,
  executionCreateSchema,
  reconciliationResolveSchema,
} from '../d6/schemas.js';
import type { DurableService } from '../d6/service.js';
import { principalOf, requirePrincipal } from '../http/auth.js';
import { getCorrelationId } from '../http/correlation.js';
import { serviceUnavailable } from '../http/errors.js';
import { parseBody } from '../http/schemas.js';
import { scopeOf } from '../http/scope.js';

export function createDurableRouter(service: DurableService | undefined): Router {
  const router = Router();
  router.use(requirePrincipal);
  const guard: RequestHandler = (_req, _res, next) => {
    if (!service) {
      next(serviceUnavailable('Durable execution service is not configured.'));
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

  router.get('/approvals', async (_req, res, next) => {
    try {
      res.status(200).json({ approvals: await service?.listApprovals(context(res)) });
    } catch (error) {
      next(error);
    }
  });

  router.post('/approvals', async (req, res, next) => {
    try {
      const input = parseBody(approvalCreateSchema, req.body);
      res.status(201).json(
        await service?.requestApproval(context(res), {
          operation: input.operation as OperationIntent,
          idempotencyKey: input.idempotencyKey,
          reason: input.reason,
        }),
      );
    } catch (error) {
      next(error);
    }
  });

  router.get('/approvals/:id', async (req, res, next) => {
    try {
      res.status(200).json(await service?.getApproval(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.post('/approvals/:id/decide', async (req, res, next) => {
    try {
      const input = parseBody(approvalDecisionSchema, req.body);
      res
        .status(200)
        .json(
          await service?.decideApproval(
            context(res),
            req.params.id ?? '',
            input.decision,
            input.reason,
          ),
        );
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

  router.post('/executions', async (req, res, next) => {
    try {
      const input = parseBody(executionCreateSchema, req.body);
      res.status(201).json(
        await service?.initiateExecution(context(res), {
          operation: input.operation as OperationIntent,
          idempotencyKey: input.idempotencyKey,
          approvalId: input.approvalId,
        }),
      );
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

  router.post('/executions/:id/cancel', async (req, res, next) => {
    try {
      res.status(200).json(await service?.cancelExecution(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.post('/executions/:id/reconcile', async (req, res, next) => {
    try {
      const input = parseBody(reconciliationResolveSchema, req.body);
      res
        .status(200)
        .json(
          await service?.reconcile(
            context(res),
            req.params.id ?? '',
            input.resolution,
            input.detail,
          ),
        );
    } catch (error) {
      next(error);
    }
  });

  return router;
}
