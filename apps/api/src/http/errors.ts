import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { Logger } from 'pino';
import { getCorrelationId } from './correlation.js';

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: string[] | undefined;

  constructor(status: number, code: string, message: string, details?: string[]) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function badRequest(message: string, details?: string[]): AppError {
  return new AppError(400, 'bad_request', message, details);
}

export function notFound(message: string): AppError {
  return new AppError(404, 'not_found', message);
}

export function createNotFoundHandler(): RequestHandler {
  return (req, res) => {
    const error = notFound(`No route for ${req.method} ${req.originalUrl}.`);
    res.status(error.status).json({
      error: error.code,
      message: error.message,
      correlationId: getCorrelationId(res),
    });
  };
}

function isEntityParseFailed(error: unknown): boolean {
  if (!(error instanceof Error) || !('type' in error)) {
    return false;
  }
  return (error as { type?: unknown }).type === 'entity.parse.failed';
}

export function createErrorHandler(logger: Logger): ErrorRequestHandler {
  return (error, req, res, next) => {
    void next;
    const correlationId = getCorrelationId(res);
    const appError =
      error instanceof AppError
        ? error
        : isEntityParseFailed(error)
          ? new AppError(400, 'bad_request', 'Request body is not valid JSON.')
          : new AppError(500, 'internal_error', 'The request could not be completed.');

    logger.error(
      {
        correlationId,
        method: req.method,
        path: req.originalUrl,
        code: appError.code,
        status: appError.status,
        err: error instanceof Error ? error.message : 'Unknown error',
      },
      'Request failed',
    );

    res.status(appError.status).json({
      error: appError.code,
      message: appError.message,
      correlationId,
      ...(appError.details ? { details: appError.details } : {}),
    });
  };
}
