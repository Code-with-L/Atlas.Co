import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';
import { runner } from 'node-pg-migrate';
import { randomUUID } from 'node:crypto';

export interface TestDatabase {
  ownerUrl: string;
  appUrl: string;
  version: string;
  close(): Promise<void>;
}

/**
 * Disposable local PostgreSQL for D.2 integration tests.
 *
 * Two modes:
 * - DATABASE_TEST_URL: a superuser/owner URL for an existing disposable server.
 * - PG_BIN_DIR: directory containing initdb/postgres/pg_ctl binaries; a private
 *   cluster is created in a temporary directory and removed on close.
 */
export async function startTestDatabase(): Promise<TestDatabase> {
  const provided = process.env.DATABASE_TEST_URL;
  const binDir = process.env.PG_BIN_DIR;
  if (!provided && !binDir) {
    throw new Error(
      'Database tests require DATABASE_TEST_URL or PG_BIN_DIR pointing to PostgreSQL binaries.',
    );
  }

  let ownerUrl: string;
  let cleanup: (() => Promise<void>) | null = null;

  if (binDir) {
    const dataDir = await mkdtemp(join(tmpdir(), 'atlas-d2-pg-'));
    const bin = (name: string) => join(binDir, process.platform === 'win32' ? `${name}.exe` : name);
    const port = 40000 + Math.floor(Math.random() * 20000);
    const init = spawnSync(
      bin('initdb'),
      ['-D', dataDir, '-U', 'postgres', '--auth=trust', '--encoding=UTF8'],
      {
        encoding: 'utf8',
      },
    );
    if (init.status !== 0) throw new Error(`initdb failed: ${init.stderr ?? ''}`);
    const child = spawn(bin('postgres'), ['-D', dataDir, '-p', String(port), '-h', '127.0.0.1'], {
      stdio: 'ignore',
      detached: true,
    });
    child.unref();
    ownerUrl = `postgresql://postgres@127.0.0.1:${port}/postgres`;
    cleanup = async () => {
      spawnSync(bin('pg_ctl'), ['-D', dataDir, '-m', 'immediate', 'stop'], { encoding: 'utf8' });
      await rm(dataDir, { recursive: true, force: true });
    };
    // Windows x64 PostgreSQL binaries run under ARM64 emulation and start slowly.
    const probe = new pg.Client({ connectionString: ownerUrl, connectionTimeoutMillis: 1000 });
    let ready = false;
    for (let attempt = 0; attempt < 180; attempt++) {
      try {
        await probe.connect();
        await probe.end();
        ready = true;
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
    if (!ready) {
      await cleanup?.();
      throw new Error('Disposable PostgreSQL did not become ready.');
    }
  } else {
    ownerUrl = provided as string;
  }

  const owner = new pg.Client({ connectionString: ownerUrl });
  await owner.connect();
  const versionResult = await owner.query<{ version: string }>('SELECT version() AS version');
  const version = versionResult.rows[0]?.version ?? 'unknown';
  const databaseName = `atlas_d2_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  await owner.query(`CREATE DATABASE ${databaseName}`);
  await owner.end();

  const url = new URL(ownerUrl);
  url.pathname = `/${databaseName}`;
  const migrationUrl = url.toString();
  const appUrl = new URL(migrationUrl);
  appUrl.username = 'atlas_app';
  appUrl.password = '';

  try {
    await runner({
      databaseUrl: migrationUrl,
      dir: join(process.cwd(), 'migrations'),
      migrationsTable: 'atlas_migrations',
      direction: 'up',
    });
  } catch (error) {
    await cleanup?.();
    throw error;
  }

  return {
    ownerUrl: migrationUrl,
    appUrl: appUrl.toString(),
    version,
    close: async () => {
      const client = new pg.Client({ connectionString: ownerUrl });
      await client.connect();
      await client.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1`,
        [databaseName],
      );
      await client.query(`DROP DATABASE IF EXISTS ${databaseName}`);
      await client.end();
      await cleanup?.();
    },
  };
}
