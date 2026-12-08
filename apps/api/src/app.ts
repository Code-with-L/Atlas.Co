import express, { type Express } from 'express';
import type { Logger } from 'pino';
import type { Config } from './config.js';
import { createHealthRouter } from './health.js';
import { correlationMiddleware, getCorrelationId } from './http/correlation.js';
import { createPrincipalMiddleware } from './http/auth.js';
import { createErrorHandler, createNotFoundHandler } from './http/errors.js';
import { createScopeMiddleware } from './http/scope.js';
import { createV1Router } from './routes.js';
import { createServices, type Services } from './services/index.js';

export function createApp(config: Config, logger: Logger, services?: Services): Express {
  const app = express();
  const resolved = services ?? createServices(config);

  app.disable('x-powered-by');
  // Conservative defaults for a JSON API: no framing, no sniffing, no
  // referrer leakage, no caching of tenant data, and no active content.
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    );
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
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
          tenantId: res.locals.scope?.organizationId ?? null,
        },
        'Request completed',
      );
    });
    next();
  });

  app.use(express.json());
  app.use(createPrincipalMiddleware(config, resolved.database));
  app.use('/health', createHealthRouter(config, resolved.database));
  if (resolved.gateway) app.use(createScopeMiddleware(resolved.gateway));
  app.use('/v1', createV1Router(config, resolved));
  app.use(createNotFoundHandler());
  app.use(createErrorHandler(logger));

  return app;
}
