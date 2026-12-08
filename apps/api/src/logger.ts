import { pino, type DestinationStream, type Logger } from 'pino';
import type { Config } from './config.js';

const SENSITIVE_KEY =
  /^(password|secret|token|authorization|api_?key|access_?token|refresh_?token|id_?token|cookie|set-cookie)$/i;

/** Recursively drop credential-shaped values, including inside arrays. */
function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => !SENSITIVE_KEY.test(key))
        .map(([key, item]) => [key, sanitize(item)]),
    );
  }
  return value;
}

export function createLogger(config: Config, destination?: DestinationStream): Logger {
  return pino(
    {
      level: config.LOG_LEVEL,
      base: {
        service: 'atlas-api',
        environment: config.NODE_ENV,
      },
      formatters: {
        log(object) {
          return sanitize(object) as Record<string, unknown>;
        },
      },
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'res.headers["set-cookie"]',
          'password',
          'secret',
          'token',
          'authorization',
          'apiKey',
          'accessToken',
          'refreshToken',
          'idToken',
          '*.password',
          '*.secret',
          '*.token',
          '*.authorization',
          '*.apiKey',
          '*.accessToken',
          '*.refreshToken',
          '*.idToken',
          '[*].token',
          '[*].secret',
        ],
        remove: true,
      },
    },
    destination,
  );
}
