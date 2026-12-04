import { Router } from 'express';
import type { Config } from './config.js';
import type { Database } from './db/database.js';

interface ReadinessCheck {
  name: string;
  status: 'ok' | 'not_configured' | 'unavailable';
  required: boolean;
  detail: string;
}

export function createHealthRouter(config: Config, database?: Database): Router {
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

  router.get('/ready', async (_req, res) => {
    let databaseCheck: ReadinessCheck;
    if (!database) {
      databaseCheck = {
        name: 'database',
        status: 'not_configured',
        required: false,
        detail: 'No application database is configured.',
      };
    } else {
      try {
        await database.ping();
        databaseCheck = {
          name: 'database',
          status: 'ok',
          required: true,
          detail: 'Database connection is available.',
        };
      } catch {
        databaseCheck = {
          name: 'database',
          status: 'unavailable',
          required: true,
          detail: 'Database connection is unavailable.',
        };
      }
    }

    const checks: ReadinessCheck[] = [
      {
        name: 'configuration',
        status: 'ok',
        required: true,
        detail: 'Environment configuration is valid.',
      },
      databaseCheck,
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
