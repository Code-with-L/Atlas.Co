import { Router } from 'express';
import type { Config } from './config.js';

interface ReadinessCheck {
  name: string;
  status: 'ok' | 'not_configured' | 'unavailable';
  required: boolean;
  detail: string;
}

export function createHealthRouter(config: Config): Router {
  const router = Router();
  const startedAt = Date.now();

  router.get('/live', (_req, res) => {
    res.status(200).json({
      status: 'live',
      process: 'running',
      uptimeMs: Date.now() - startedAt,
      apiVersion: config.API_VERSION,
    });
  });

  router.get('/ready', (_req, res) => {
    const checks: ReadinessCheck[] = [
      {
        name: 'configuration',
        status: 'ok',
        required: true,
        detail: 'Environment configuration is valid.',
      },
      {
        name: 'database',
        status: 'not_configured',
        required: false,
        detail: 'No application database is required by the D.1 foundation.',
      },
    ];
    const ready = checks.every((check) => !check.required || check.status === 'ok');

    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      checks,
      note: 'Readiness is dependency status only; it is not production-approval evidence.',
    });
  });

  return router;
}
