import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidCron, minimumIntervalMinutes, nextCronRun, parseCron } from './cron.js';

test('valid five-field cron expressions parse and invalid ones fail', () => {
  assert.equal(isValidCron('*/10 * * * *'), true);
  assert.equal(isValidCron('0 9 * * 1-5'), true);
  assert.equal(isValidCron('* * * *'), false);
  assert.equal(isValidCron('61 * * * *'), false);
  assert.equal(isValidCron('not a cron'), false);
  assert.throws(() => parseCron('0 0 0 0 0'));
});

test('next run is computed strictly after the given UTC time', () => {
  const from = new Date(Date.UTC(2026, 11, 7, 10, 3, 25));
  const next = nextCronRun('*/15 * * * *', from);
  assert.equal(next.toISOString(), '2026-12-07T10:15:00.000Z');
});

test('daily schedules honour the UTC server calendar', () => {
  const from = new Date(Date.UTC(2026, 11, 7, 10, 0, 0));
  const next = nextCronRun('0 9 * * *', from);
  assert.equal(next.toISOString(), '2026-12-08T09:00:00.000Z');
});

test('minimum interval keeps accidental every-minute schedules out', () => {
  assert.equal(minimumIntervalMinutes('* * * * *'), 1);
  assert.equal(minimumIntervalMinutes('*/10 * * * *'), 10);
  assert.equal(minimumIntervalMinutes('0 * * * *'), 60);
});
