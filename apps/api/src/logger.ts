import { pino, type Logger } from 'pino';
import type { Config } from './config.js';

export function createLogger(config: Config): Logger {
  return pino({
    level: config.LOG_LEVEL,
    base: {
      service: 'atlas-api',
      environment: config.NODE_ENV,
    },
    redact: {
      paths: ['req.headers.authorization', 'req.headers.cookie', 'password', 'secret'],
      remove: true,
    },
  });
}
