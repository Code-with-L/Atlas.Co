import { resolve } from 'node:path';
import { runner } from 'node-pg-migrate';
import { loadConfig } from '../src/config.js';

const direction = (process.argv[2] ?? 'up') === 'down' ? 'down' : 'up';
const config = loadConfig();
const url = config.DATABASE_MIGRATION_URL;

if (!url) {
  console.error('DATABASE_MIGRATION_URL is required to run migrations.');
  process.exit(1);
}

await runner({
  databaseUrl: url,
  dir: resolve(process.cwd(), 'migrations'),
  migrationsTable: 'atlas_migrations',
  direction,
  verbose: false,
});

console.log(`Migrations ${direction} complete.`);
