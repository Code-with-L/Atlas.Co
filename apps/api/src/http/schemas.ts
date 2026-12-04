import { z } from 'zod';
import { ACTIONS } from '../authorization/policy.js';
import { unprocessable } from './errors.js';

export const organizationCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(2).max(63).optional(),
});

export const organizationUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120),
});

export const workspaceCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(2).max(63).optional(),
});

export const workspaceUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120),
});

export const membershipChangeSchema = z
  .object({
    role: z.enum(['owner', 'admin', 'member']).optional(),
    status: z.enum(['active', 'revoked']).optional(),
  })
  .refine((value) => value.role !== undefined || value.status !== undefined, {
    message: 'At least one change is required.',
  });

export const denyCreateSchema = z.object({
  action: z.enum(ACTIONS),
  workspaceId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  reasonCode: z.string().trim().min(1).max(120),
});

export function parseBody<T extends z.ZodTypeAny>(
  schema: T,
  body: unknown,
  detailsPrefix = '',
): z.infer<T> {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const details = parsed.error.issues.map(
      (issue) => `${detailsPrefix}${issue.path.join('.') || 'body'}: ${issue.message}`,
    );
    throw unprocessable('Request validation failed.', details);
  }
  return parsed.data;
}
