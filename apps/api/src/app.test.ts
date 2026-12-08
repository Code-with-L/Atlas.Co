import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import test from 'node:test';
import { pino } from 'pino';
import { createApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'silent' });

let server: Server;
let baseUrl: string;

test.before(async () => {
  const app = createApp(config, pino({ level: 'silent' }));
  server = createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

test.after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('GET /v1 reports the versioned API foundation', async () => {
  const response = await fetch(`${baseUrl}/v1`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    name: 'ATLAS',
    apiVersion: 'v1',
    status: 'foundation',
  });
  assert.match(response.headers.get('x-correlation-id') ?? '', /^.+$/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.match(response.headers.get('content-security-policy') ?? '', /default-src 'none'/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-powered-by'), null);
});

test('GET /health/live reports process liveness only', async () => {
  const response = await fetch(`${baseUrl}/health/live`);
  assert.equal(response.status, 200);
  const body = (await response.json()) as { status: string; process: string };
  assert.equal(body.status, 'live');
  assert.equal(body.process, 'running');
});

test('GET /health/ready separates required and optional dependencies', async () => {
  const response = await fetch(`${baseUrl}/health/ready`);
  assert.equal(response.status, 200);
  const body = (await response.json()) as {
    status: string;
    checks: Array<{ name: string; required: boolean; status: string }>;
  };
  assert.equal(body.status, 'ready');
  const database = body.checks.find((check) => check.name === 'database');
  assert.equal(database?.required, false);
  assert.equal(database?.status, 'not_configured');
});

test('GET /v1/openapi.json returns an OpenAPI foundation document', async () => {
  const response = await fetch(`${baseUrl}/v1/openapi.json`);
  assert.equal(response.status, 200);
  const body = (await response.json()) as { openapi: string; info: { title: string } };
  assert.match(body.openapi, /^3\./);
  assert.equal(body.info.title, 'ATLAS API');
});

test('unknown routes use the centralized not-found response', async () => {
  const response = await fetch(`${baseUrl}/v1/does-not-exist`);
  assert.equal(response.status, 404);
  const body = (await response.json()) as { error: string; correlationId: string };
  assert.equal(body.error, 'not_found');
  assert.match(body.correlationId, /^.+$/);
});

test('malformed JSON uses the centralized bad-request response', async () => {
  const response = await fetch(`${baseUrl}/v1`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{',
  });
  assert.equal(response.status, 400);
  const body = (await response.json()) as { error: string };
  assert.equal(body.error, 'bad_request');
});
