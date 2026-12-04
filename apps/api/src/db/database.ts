import pg from 'pg';

export type Queryable = Pick<pg.PoolClient, 'query'>;

export interface ExecutionContext {
  actorId: string;
  correlationId: string;
  tenantId?: string | undefined;
  workspaceId?: string | undefined;
}

/**
 * PostgreSQL access for D.2.
 *
 * - The runtime role is non-privileged (no ownership, no superuser, no BYPASSRLS).
 * - Tenant context is transaction-local via set_config(..., true); never SET/RESET
 *   on the session, so transaction-pooled connections cannot leak it.
 * - Every tenant-owned query must run through withTenant().
 */
export class Database {
  private readonly pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 10_000,
      allowExitOnIdle: true,
    });
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  async ping(): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('SELECT 1');
    } finally {
      client.release();
    }
  }

  private async run<T>(
    context: ExecutionContext,
    fn: (client: pg.PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT set_config($1, $2, true)', ['app.actor_id', context.actorId]);
      await client.query('SELECT set_config($1, $2, true)', [
        'app.correlation_id',
        context.correlationId,
      ]);
      await client.query('SELECT set_config($1, $2, true)', [
        'app.tenant_id',
        context.tenantId ?? '',
      ]);
      await client.query('SELECT set_config($1, $2, true)', [
        'app.workspace_id',
        context.workspaceId ?? '',
      ]);
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      // set_config(..., true) is reverted at transaction end. No session state remains.
      client.release();
    }
  }

  /** Tenant-scoped unit of work. RLS, application predicates and FK design all apply. */
  async withTenant<T>(
    tenantId: string,
    context: ExecutionContext,
    fn: (client: pg.PoolClient) => Promise<T>,
  ): Promise<T> {
    if (!isUuid(tenantId)) {
      throw new Error('A valid tenant identifier is required.');
    }
    return this.run({ ...context, tenantId }, fn);
  }

  /** Actor-only unit of work for global tables (users, sessions, organisation discovery). */
  async withActor<T>(
    context: ExecutionContext,
    fn: (client: pg.PoolClient) => Promise<T>,
  ): Promise<T> {
    return this.run(context, fn);
  }

  /** Narrowly scoped system work; still uses the non-privileged runtime role. */
  async withSystem<T>(
    actorId: string,
    correlationId: string,
    fn: (client: pg.PoolClient) => Promise<T>,
  ): Promise<T> {
    return this.run({ actorId, correlationId }, fn);
  }
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
