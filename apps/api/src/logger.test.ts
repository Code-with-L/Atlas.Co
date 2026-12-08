import assert from 'node:assert/strict';
import test from 'node:test';
import { loadConfig } from './config.js';
import { createLogger } from './logger.js';

test('structured logs redact credentials at every common nesting level', () => {
  const chunks: string[] = [];
  const logger = createLogger(loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'info' }), {
    write: (message: string) => void chunks.push(message),
  });
  logger.info(
    {
      token: 'top-secret-token',
      authorization: 'Bearer top-secret',
      nested: { secret: 'nested-secret', safe: 'nested-safe' },
      list: [{ token: 'list-secret' }],
      password: 'password-value',
      safe: 'kept',
    },
    'redaction check',
  );
  const output = chunks.join('');
  assert.ok(output.includes('kept'));
  assert.ok(output.includes('nested-safe'));
  for (const secret of [
    'top-secret-token',
    'Bearer top-secret',
    'nested-secret',
    'list-secret',
    'password-value',
  ]) {
    assert.equal(output.includes(secret), false, `log leaked ${secret}`);
  }
});

test('logs stay structured JSON with service and environment metadata', () => {
  const chunks: string[] = [];
  const logger = createLogger(loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'info' }), {
    write: (message: string) => void chunks.push(message),
  });
  logger.info({ correlationId: 'corr-1', tenantId: 'org-1' }, 'Request completed');
  const parsed = JSON.parse(chunks.join('')) as Record<string, unknown>;
  assert.equal(parsed.service, 'atlas-api');
  assert.equal(parsed.environment, 'test');
  assert.equal(parsed.correlationId, 'corr-1');
  assert.equal(parsed.tenantId, 'org-1');
});
