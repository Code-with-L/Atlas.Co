import { createServer } from 'node:http';
import { createApp } from './app.js';
import { formatConfigError, loadConfig } from './config.js';
import { z } from 'zod';
import { createLogger } from './logger.js';
import { createServices } from './services/index.js';

async function main(): Promise<void> {
  let config;
  try {
    config = loadConfig();
  } catch (error) {
    const message = error instanceof z.ZodError ? formatConfigError(error) : String(error);
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
    return;
  }

  const logger = createLogger(config);
  const services = createServices(config);
  const app = createApp(config, logger, services);
  const server = createServer(app);

  server.on('error', (error) => {
    logger.fatal({ err: error.message }, 'HTTP server error');
    process.exitCode = 1;
  });

  server.listen(config.PORT, config.HOST, () => {
    logger.info(
      {
        host: config.HOST,
        port: config.PORT,
        apiVersion: config.API_VERSION,
        pid: process.pid,
      },
      'ATLAS API started',
    );
  });

  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    logger.info({ signal }, 'Shutdown requested');
    server.close(async () => {
      if (services.database) await services.database.close();
      logger.info('ATLAS API stopped');
      process.exitCode = 0;
    });
  };

  process.on('SIGTERM', () => {
    shutdown('SIGTERM');
  });
  process.on('SIGINT', () => {
    shutdown('SIGINT');
  });
}

void main();
