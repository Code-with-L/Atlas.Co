import { Router, type RequestHandler } from 'express';
import {
  associationSchema,
  listCreateSchema,
  listEntrySchema,
  listFilterUpdateSchema,
  listQuerySchema,
  recordCreateSchema,
  recordUpdateSchema,
  stageCreateSchema,
  stageMoveSchema,
  validateUpdateForType,
} from '../crm/schemas.js';
import type { CrmService } from '../crm/service.js';
import type { Scope } from '../authorization/gateway.js';
import { principalOf, requirePrincipal } from '../http/auth.js';
import { getCorrelationId } from '../http/correlation.js';
import { serviceUnavailable, unprocessable } from '../http/errors.js';
import { parseBody } from '../http/schemas.js';
import { scopeOf } from '../http/scope.js';

export function createCrmRouter(crm: CrmService | undefined): Router {
  const router = Router();
  router.use(requirePrincipal);
  const guard: RequestHandler = (_req, _res, next) => {
    if (!crm) {
      next(serviceUnavailable('CRM service is not configured.'));
      return;
    }
    next();
  };
  router.use(guard);

  function context(res: Parameters<RequestHandler>[1]) {
    const principal = principalOf(res);
    if (!principal) throw serviceUnavailable('Authenticated principal is unavailable.');
    return { principal, scope: scopeOf(res) as Scope, correlationId: getCorrelationId(res) };
  }

  router.get('/records', async (_req, res, next) => {
    try {
      const query = listQuerySchema.safeParse(_req.query);
      if (!query.success) throw unprocessable('Invalid list query.');
      res.status(200).json(await crm?.listRecords(context(res), query.data));
    } catch (error) {
      next(error);
    }
  });

  router.post('/records', async (req, res, next) => {
    try {
      const input = parseBody(recordCreateSchema, req.body);
      res.status(201).json(await crm?.createRecord(context(res), input));
    } catch (error) {
      next(error);
    }
  });

  router.get('/records/:id', async (req, res, next) => {
    try {
      res.status(200).json(await crm?.getRecord(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.patch('/records/:id', async (req, res, next) => {
    try {
      const input = parseBody(recordUpdateSchema, req.body);
      const ctx = context(res);
      const existing = await crm?.getRecord(ctx, req.params.id ?? '');
      if (!existing) throw serviceUnavailable('CRM service is not configured.');
      const errors = validateUpdateForType(existing.record.record_type, input);
      if (errors.length) throw unprocessable('Invalid field for record type.', errors);
      res.status(200).json(await crm?.updateRecord(ctx, req.params.id ?? '', input));
    } catch (error) {
      next(error);
    }
  });

  router.post('/records/:id/associations', async (req, res, next) => {
    try {
      const input = parseBody(associationSchema, req.body);
      await crm?.createAssociation(context(res), req.params.id ?? '', input);
      res.status(201).json({ status: 'created' });
    } catch (error) {
      next(error);
    }
  });

  router.post('/records/:id/convert-to-opportunity', async (req, res, next) => {
    try {
      res.status(201).json(await crm?.convertLead(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  router.post('/records/:id/stage', async (req, res, next) => {
    try {
      const input = parseBody(stageMoveSchema, req.body);
      res.status(200).json(await crm?.moveStage(context(res), req.params.id ?? '', input.stageId));
    } catch (error) {
      next(error);
    }
  });

  router.get('/pipeline-stages', async (_req, res, next) => {
    try {
      res.status(200).json({ stages: await crm?.listStages(context(res)) });
    } catch (error) {
      next(error);
    }
  });

  router.post('/pipeline-stages', async (req, res, next) => {
    try {
      const input = parseBody(stageCreateSchema, req.body);
      res.status(201).json(await crm?.createStage(context(res), input));
    } catch (error) {
      next(error);
    }
  });

  router.get('/lists', async (_req, res, next) => {
    try {
      res.status(200).json({ lists: await crm?.listLists(context(res)) });
    } catch (error) {
      next(error);
    }
  });

  router.post('/lists', async (req, res, next) => {
    try {
      const input = parseBody(listCreateSchema, req.body);
      res.status(201).json(
        await crm?.createList(context(res), {
          name: input.name,
          kind: input.kind,
          filter: input.kind === 'filtered' ? input.filter : undefined,
        }),
      );
    } catch (error) {
      next(error);
    }
  });

  router.patch('/lists/:id/filter', async (req, res, next) => {
    try {
      const input = parseBody(listFilterUpdateSchema, req.body);
      res
        .status(200)
        .json(await crm?.updateListFilter(context(res), req.params.id ?? '', input.filter));
    } catch (error) {
      next(error);
    }
  });

  router.post('/lists/:id/entries', async (req, res, next) => {
    try {
      const input = parseBody(listEntrySchema, req.body);
      await crm?.addListEntry(context(res), req.params.id ?? '', input);
      res.status(201).json({ status: 'created' });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/lists/:id/entries/:recordId', async (req, res, next) => {
    try {
      await crm?.removeListEntry(context(res), req.params.id ?? '', req.params.recordId ?? '');
      res.status(200).json({ status: 'removed' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/lists/:id/records', async (req, res, next) => {
    try {
      res.status(200).json(await crm?.getListRecords(context(res), req.params.id ?? ''));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
