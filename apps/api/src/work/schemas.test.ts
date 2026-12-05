import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activityCreateSchema,
  taskCreateSchema,
  taskQuerySchema,
  taskUpdateSchema,
} from './schemas.js';

test('tasks require a title and accept only PD-09 optional fields', () => {
  assert.equal(taskCreateSchema.safeParse({ title: 'Follow up' }).success, true);
  assert.equal(taskCreateSchema.safeParse({ title: '' }).success, false);
  assert.equal(taskCreateSchema.safeParse({ title: 'Bad', status: 'In Progress' }).success, false);
  assert.equal(
    taskCreateSchema.safeParse({ title: 'Bad', assigneeUserId: 'not-a-uuid' }).success,
    false,
  );
});

test('task updates reject empty and invalid mutations', () => {
  assert.equal(taskUpdateSchema.safeParse({}).success, false);
  assert.equal(taskUpdateSchema.safeParse({ dueDate: '31-12-2026' }).success, false);
  assert.equal(taskUpdateSchema.safeParse({ title: 'Renamed' }).success, true);
});

test('activity types are limited to manually recorded PD-09 types', () => {
  for (const activityType of ['note', 'call', 'meeting', 'email_logged']) {
    assert.equal(
      activityCreateSchema.safeParse({ activityType, summary: 'Interaction' }).success,
      true,
    );
  }
  assert.equal(
    activityCreateSchema.safeParse({ activityType: 'email_sent', summary: 'Interaction' }).success,
    false,
  );
  assert.equal(
    activityCreateSchema.safeParse({ activityType: 'note', summary: '' }).success,
    false,
  );
});

test('task query parses boolean overdue filter', () => {
  const parsed = taskQuerySchema.parse({ overdue: 'true', status: 'open' });
  assert.equal(parsed.overdue, true);
  assert.equal(parsed.status, 'open');
});
