import assert from 'node:assert/strict';
import test from 'node:test';
import type { Response } from 'express';
import { loadConfig } from '../config.js';
import { clearCookie, setCookie } from './cookies.js';

function capture() {
  const headers: Record<string, unknown> = {};
  const response = {
    getHeader: (name: string) => headers[name.toLowerCase()],
    setHeader: (name: string, value: unknown) => {
      headers[name.toLowerCase()] = value;
    },
  } as unknown as Response;
  return { response, headers };
}

test('session cookies are HttpOnly, SameSite=Lax, path-scoped and Secure in production', () => {
  const base = loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'silent' });
  const production = { ...base, NODE_ENV: 'production' as const };
  const { response, headers } = capture();
  setCookie(response, production, 'atlas_session', 'session-value', 3600);
  const value = String(headers['set-cookie']);
  assert.match(value, /^atlas_session=session-value/);
  assert.match(value, /HttpOnly/);
  assert.match(value, /SameSite=Lax/);
  assert.match(value, /Path=\//);
  assert.match(value, /Secure/);
  assert.match(value, /Max-Age=3600/);
});

test('non-production cookies omit Secure but keep the protective attributes', () => {
  const config = loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'silent' });
  const { response, headers } = capture();
  setCookie(response, config, 'atlas_session', 'value', 60);
  const value = String(headers['set-cookie']);
  assert.doesNotMatch(value, /Secure/);
  assert.match(value, /HttpOnly/);
  assert.match(value, /SameSite=Lax/);
});

test('clearing a cookie expires it', () => {
  const config = loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'silent' });
  const { response, headers } = capture();
  clearCookie(response, config, 'atlas_session');
  assert.match(String(headers['set-cookie']), /Max-Age=0/);
});
