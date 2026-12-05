/**
 * pg-boss is a transport only. ATLAS outbox rows remain the durable source of
 * truth; job IDs are derived from outbox event IDs so duplicate publication is
 * suppressed by the transport as well as by the inbox.
 */
export const D6_QUEUE = 'atlas.d6.outbox';

export interface D6Publisher {
  send(name: string, data: object | null, options?: { id?: string }): Promise<string | null>;
}

export interface D6Envelope {
  eventId: string;
  aggregateType: string;
  aggregateId: string;
  eventType: string;
  payload: Record<string, unknown>;
}

export function createD6Transport(publisher: D6Publisher) {
  return {
    queue: D6_QUEUE,
    async publish(envelope: D6Envelope): Promise<string | null> {
      return publisher.send(
        D6_QUEUE,
        {
          eventId: envelope.eventId,
          aggregateType: envelope.aggregateType,
          aggregateId: envelope.aggregateId,
          eventType: envelope.eventType,
          payload: envelope.payload,
        },
        { id: envelope.eventId },
      );
    },
  };
}
