/**
 * Minimal five-field cron support for first-release schedule triggers.
 * Fields: minute hour day-of-month month day-of-week (0 = Sunday).
 * Evaluated in UTC, consistent with the server-owned calendar date used by
 * existing ATLAS work-management behaviour; timezone remains a product decision.
 */

export interface CronFields {
  minute: Set<number>;
  hour: Set<number>;
  dayOfMonth: Set<number>;
  month: Set<number>;
  dayOfWeek: Set<number>;
}

const RANGES: ReadonlyArray<readonly [number, number]> = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12],
  [0, 6],
];

function parseField(field: string, min: number, max: number): Set<number> {
  const values = new Set<number>();
  for (const part of field.split(',')) {
    const [rangePart, stepPart] = part.split('/');
    if (!rangePart) throw new Error('Invalid cron field.');
    const step = stepPart === undefined ? 1 : Number(stepPart);
    if (!Number.isInteger(step) || step < 1) throw new Error('Invalid cron step.');
    let start: number;
    let end: number;
    if (rangePart === '*') {
      start = min;
      end = max;
    } else if (rangePart.includes('-')) {
      const [left, right] = rangePart.split('-');
      start = Number(left);
      end = Number(right);
    } else {
      start = Number(rangePart);
      end = stepPart === undefined ? start : max;
    }
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < min ||
      end > max ||
      start > end
    ) {
      throw new Error('Cron value out of range.');
    }
    for (let value = start; value <= end; value += step) values.add(value);
  }
  return values;
}

export function parseCron(expression: string): CronFields {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) throw new Error('A five-field cron expression is required.');
  const [minute, hour, dayOfMonth, month, dayOfWeek] = parts.map((field, index) =>
    parseField(field, RANGES[index]?.[0] ?? 0, RANGES[index]?.[1] ?? 0),
  ) as [Set<number>, Set<number>, Set<number>, Set<number>, Set<number>];
  return { minute, hour, dayOfMonth, month, dayOfWeek };
}

export function isValidCron(expression: string): boolean {
  try {
    parseCron(expression);
    return true;
  } catch {
    return false;
  }
}

/** Next matching UTC minute strictly after `from`, capped at one year of search. */
export function nextCronRun(expression: string, from: Date): Date {
  const fields = parseCron(expression);
  const candidate = new Date(from.getTime());
  candidate.setUTCSeconds(0, 0);
  candidate.setUTCMinutes(candidate.getUTCMinutes() + 1);
  const cap = from.getTime() + 366 * 24 * 60 * 60 * 1000;
  while (candidate.getTime() <= cap) {
    if (
      fields.minute.has(candidate.getUTCMinutes()) &&
      fields.hour.has(candidate.getUTCHours()) &&
      fields.dayOfMonth.has(candidate.getUTCDate()) &&
      fields.month.has(candidate.getUTCMonth() + 1) &&
      fields.dayOfWeek.has(candidate.getUTCDay())
    ) {
      return candidate;
    }
    candidate.setUTCMinutes(candidate.getUTCMinutes() + 1);
  }
  throw new Error('Cron expression did not match within a year.');
}

/** Minimum interval validation keeps accidental every-minute schedules out. */
export function minimumIntervalMinutes(expression: string): number {
  const first = nextCronRun(expression, new Date(Date.UTC(2026, 0, 1)));
  const second = nextCronRun(expression, first);
  return Math.round((second.getTime() - first.getTime()) / 60000);
}
