import { Router } from 'express';
import { openApiDocument } from './openapi.js';

export function createV1Router(): Router {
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

  return router;
}
