import assert from 'node:assert/strict';
import test from 'node:test';
import { formatConfigError, loadConfig } from './config.js';
import { z } from 'zod';

test('loadConfig applies D.1 foundation defaults', () => {
  const config = loadConfig({});

  assert.equal(config.NODE_ENV, 'development');
  assert.equal(config.HOST, '127.0.0.1');
  assert.equal(config.PORT, 3000);
  assert.equal(config.LOG_LEVEL, 'info');
  assert.equal(config.API_VERSION, 'v1');
});

test('loadConfig rejects an invalid port with a readable message', () => {
  assert.throws(
    () => loadConfig({ PORT: 'not-a-port' }),
    (error: unknown) => error instanceof Error && error.message.includes('PORT'),
  );

  const parsed = z.object({ PORT: z.coerce.number().int() }).safeParse({ PORT: 'x' });
  assert.equal(parsed.success, false);
  if (!parsed.success) {
    assert.match(formatConfigError(parsed.error), /Invalid environment configuration: PORT/);
  }
});
