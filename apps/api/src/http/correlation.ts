import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

export const CORRELATION_ID_HEADER = 'x-correlation-id';

export const correlationMiddleware: RequestHandler = (req, res, next) => {
  const incoming = req.header(CORRELATION_ID_HEADER);
  const correlationId = incoming && incoming.trim().length > 0 ? incoming : randomUUID();
  res.locals.correlationId = correlationId;
  res.setHeader(CORRELATION_ID_HEADER, correlationId);
  next();
};

export function getCorrelationId(res: { locals: Record<string, unknown> }): string {
  const value = res.locals.correlationId;
  return typeof value === 'string' ? value : 'unknown';
}
