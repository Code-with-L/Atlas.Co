import { z } from 'zod';

const title = z.string().trim().min(1).max(200);
const description = z.string().trim().max(2000);
const uuid = z.string().uuid();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const taskCreateSchema = z
  .object({
    title,
    description: description.optional(),
    assigneeUserId: uuid.optional(),
    dueDate: date.optional(),
    relatedRecordId: uuid.optional(),
  })
  .strict();

export const taskUpdateSchema = z
  .object({
    title: title.optional(),
    description: description.optional(),
    assigneeUserId: uuid.optional(),
    dueDate: date.optional(),
    relatedRecordId: uuid.optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: 'At least one field is required.',
  });

export const taskQuerySchema = z.object({
  status: z.enum(['open', 'completed']).optional(),
  overdue: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  assigneeUserId: uuid.optional(),
  relatedRecordId: uuid.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  sort: z.enum(['due_date', 'created_at', 'title']).default('due_date'),
});

export const activityCreateSchema = z.object({
  activityType: z.enum(['note', 'call', 'meeting', 'email_logged']),
  summary: z.string().trim().min(1).max(500),
  relatedRecordId: uuid.optional(),
});

export const activityQuerySchema = z.object({
  relatedRecordId: uuid.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
