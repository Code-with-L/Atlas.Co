import assert from 'node:assert/strict';
import test from 'node:test';
import { createD6Transport, D6_QUEUE, type D6Publisher } from './transport.js';

test('pg-boss publishes outbox envelopes with deterministic job IDs', async () => {
  const calls: Array<{
    name: string;
    data: object | null;
    options?: { id?: string | undefined } | undefined;
  }> = [];
  const publisher: D6Publisher = {
    async send(name, data, options) {
      calls.push({ name, data, options });
      return data && 'eventId' in data ? String((data as { eventId: string }).eventId) : null;
    },
  };
  const transport = createD6Transport(publisher);
  const result = await transport.publish({
    eventId: 'event-1',
    aggregateType: 'execution',
    aggregateId: '11111111-1111-4111-8111-111111111111',
    eventType: 'execution.queued',
    payload: { status: 'queued' },
  });
  assert.equal(result, 'event-1');
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.name, D6_QUEUE);
  assert.equal(calls[0]?.options?.id, 'event-1');
});
