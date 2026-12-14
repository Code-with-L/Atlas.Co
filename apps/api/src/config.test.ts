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

const productionBase = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://atlas_app@db:5432/atlas',
  DATABASE_MIGRATION_URL: 'postgresql://atlas_owner@db:5432/atlas',
  OIDC_ISSUER: 'https://issuer.example',
  OIDC_AUDIENCE: 'atlas',
  OIDC_JWKS_URL: 'https://issuer.example/jwks',
  OIDC_CLIENT_ID: 'atlas-client',
  OIDC_REDIRECT_URI: 'https://app.example/auth/callback',
  APP_BASE_URL: 'https://app.example',
};

test('production requires database and OIDC configuration', () => {
  assert.doesNotThrow(() => loadConfig(productionBase));
  for (const key of [
    'DATABASE_URL',
    'DATABASE_MIGRATION_URL',
    'OIDC_ISSUER',
    'OIDC_AUDIENCE',
    'OIDC_JWKS_URL',
    'OIDC_CLIENT_ID',
    'OIDC_REDIRECT_URI',
  ] as const) {
    assert.throws(
      () => loadConfig({ ...productionBase, [key]: undefined }),
      (error: unknown) => error instanceof Error && error.message.includes(key),
      `${key} must be required in production`,
    );
  }
});

test('production rejects insecure transport and test-only static JWKS', () => {
  assert.throws(
    () => loadConfig({ ...productionBase, OIDC_ISSUER: 'http://issuer.example' }),
    /OIDC_ISSUER/,
  );
  assert.throws(
    () => loadConfig({ ...productionBase, APP_BASE_URL: 'http://app.example' }),
    /APP_BASE_URL/,
  );
  assert.throws(
    () =>
      loadConfig({
        ...productionBase,
        OIDC_JWKS_JSON: JSON.stringify({ keys: [] }),
      }),
    /OIDC_JWKS_JSON/,
  );
});
