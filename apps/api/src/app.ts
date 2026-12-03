import express, { type Express } from 'express';
import type { Logger } from 'pino';
import type { Config } from './config.js';
import { createHealthRouter } from './health.js';
import { correlationMiddleware, getCorrelationId } from './http/correlation.js';
import { createErrorHandler, createNotFoundHandler } from './http/errors.js';
import { createV1Router } from './routes.js';

export function createApp(config: Config, logger: Logger): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(correlationMiddleware);

  app.use((req, res, next) => {
    logger.info(
      {
        correlationId: getCorrelationId(res),
        method: req.method,
        path: req.originalUrl,
      },
      'Request received',
    );
    res.on('finish', () => {
      logger.info(
        {
          correlationId: getCorrelationId(res),
          method: req.method,
          path: req.originalUrl,
          status: res.statusCode,
        },
        'Request completed',
      );
    });
    next();
  });

  app.use(express.json());
  app.use('/health', createHealthRouter(config));
  app.use('/v1', createV1Router());
  app.use(createNotFoundHandler());
  app.use(createErrorHandler(logger));

  return app;
}
