/**
 * Background workflow worker process.
 *
 * pg-boss is transport only: jobs request that an ATLAS instance be advanced.
 * The worker never treats job acknowledgement as workflow completion.
 */
import { PgBoss } from 'pg-boss';
import { loadConfig } from '../config.js';
import { createLogger } from '../logger.js';
import { createServices } from '../services/index.js';
import { WorkflowWorker, type WorkflowBoss } from './worker.js';

async function main(): Promise<void> {
  const config = loadConfig();
  if (!config.DATABASE_URL) throw new Error('DATABASE_URL is required for the workflow worker.');
  const logger = createLogger(config);
  const services = createServices(config);
  if (!services.database || !services.gateway || !services.durable || !services.workflows) {
    throw new Error('Workflow worker services are unavailable.');
  }

  const boss = new PgBoss(config.DATABASE_URL);
  boss.on('error', (error: Error) => logger.error({ err: error }, 'pg-boss error'));

  const adapter: WorkflowBoss = {
    createQueue: async (name) => {
      await boss.createQueue(name);
    },
    send: (name, data, options) => boss.send(name, data, options),
    work: (name, handler) =>
      boss.work(name, async (jobs) =>
        handler(
          jobs.map((job) => ({
            id: job.id,
            data: job.data as Record<string, unknown>,
          })),
        ),
      ),
  };

  const worker = new WorkflowWorker({
    database: services.database,
    gateway: services.gateway,
    durable: services.durable,
    workflows: services.workflows,
    boss: adapter,
  });

  await boss.start();
  await worker.start('workflow-worker-start');
  logger.info({ queue: 'atlas.workflow.instance' }, 'workflow worker started');

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'workflow worker stopping');
    await boss.stop({ graceful: true });
    await services.database?.close();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
