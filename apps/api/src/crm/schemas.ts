import { z } from 'zod';
import type { RecordType } from './repository.js';

const name = z.string().trim().min(1).max(200);
const email = z.email().max(254);
const phone = z.string().trim().max(50);
const company = z.string().trim().max(200);
const amount = z.number().nonnegative().max(99_999_999_999.99);
const stage = z.string().trim().min(1).max(80);
const closeDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const uuid = z.string().uuid();

export const recordCreateSchema = z.discriminatedUnion('recordType', [
  z.object({
    recordType: z.literal('customer'),
    name,
    email: email.optional(),
    phone: phone.optional(),
  }),
  z.object({
    recordType: z.literal('company'),
    name,
    email: email.optional(),
    phone: phone.optional(),
  }),
  z.object({
    recordType: z.literal('lead'),
    name,
    email: email.optional(),
    phone: phone.optional(),
    company: company.optional(),
  }),
  z.object({
    recordType: z.literal('opportunity'),
    name,
    company: company.optional(),
    amount: amount.optional(),
    stage: stage.optional(),
    closeDate: closeDate.optional(),
  }),
]);

export const recordUpdateSchema = z
  .object({
    name: name.optional(),
    email: email.optional(),
    phone: phone.optional(),
    company: company.optional(),
    amount: amount.optional(),
    stage: stage.optional(),
    closeDate: closeDate.optional(),
    leadStatus: z.enum(['open', 'converted']).optional(),
  })
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: 'At least one field is required.',
  });

export const recordTypes: readonly RecordType[] = ['customer', 'company', 'lead', 'opportunity'];

export const listQuerySchema = z.object({
  recordType: z.enum(recordTypes as [RecordType, ...RecordType[]]).optional(),
  search: z.string().trim().max(120).optional(),
  stage: stage.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  sort: z.enum(['name', 'created_at', 'amount', 'close_date']).default('name'),
});

export const associationSchema = z.object({
  targetRecordId: uuid,
  relationshipType: z.enum([
    'associated_with',
    'customer_to_opportunity',
    'lead_to_opportunity',
    'contact_for',
    'related_to',
  ]),
  label: z.string().trim().min(1).max(80),
});

export const stageCreateSchema = z.object({
  name,
  position: z.number().int().min(0),
});

export const stageMoveSchema = z.object({ stageId: uuid });

export const listCreateSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('managed'), name }),
  z.object({
    kind: z.literal('filtered'),
    name,
    filter: z
      .object({
        recordType: z.enum(recordTypes as [RecordType, ...RecordType[]]).optional(),
        stage: stage.optional(),
        search: z.string().trim().max(120).optional(),
      })
      .default({}),
  }),
]);

export const listFilterUpdateSchema = z.object({
  filter: z.object({
    recordType: z.enum(recordTypes as [RecordType, ...RecordType[]]).optional(),
    stage: stage.optional(),
    search: z.string().trim().max(120).optional(),
  }),
});

export const listEntrySchema = z.object({
  recordId: uuid,
  attributes: z.record(z.string(), z.unknown()).default({}),
});

/** Validate a patch against the persisted record type; reject fields not valid for that type. */
export function validateUpdateForType(
  recordType: RecordType,
  value: z.infer<typeof recordUpdateSchema>,
): string[] {
  const errors: string[] = [];
  const forbiddenByType: Record<RecordType, string[]> = {
    customer: ['amount', 'stage', 'closeDate', 'leadStatus'],
    company: ['amount', 'stage', 'closeDate', 'leadStatus'],
    lead: ['amount', 'stage', 'closeDate'],
    opportunity: ['leadStatus'],
  };
  for (const key of forbiddenByType[recordType]) {
    if (value[key as keyof typeof value] !== undefined) {
      errors.push(`${key} is not valid for ${recordType} records`);
    }
  }
  return errors;
}
