import { z } from 'zod';

const uuid = z.string().uuid();
const text = (max: number) => z.string().trim().min(1).max(max);

export const budgetSchema = z
  .object({
    maxSteps: z.number().int().min(1).max(20).optional(),
    maxToolCalls: z.number().int().min(0).max(20).optional(),
    maxProviderCalls: z.number().int().min(0).max(10).optional(),
  })
  .strict();

export const agentCreateSchema = z
  .object({
    name: text(120),
    description: z.string().trim().max(500).optional(),
    instructions: text(4000),
    toolKeys: z.array(text(120)).max(20),
    budget: budgetSchema.optional(),
    providerAdapter: z.literal('mock-deterministic').optional(),
  })
  .strict();

export const agentVersionSchema = z
  .object({
    instructions: text(4000),
    description: z.string().trim().max(500).optional(),
    toolKeys: z.array(text(120)).max(20),
    budget: budgetSchema.optional(),
    providerAdapter: z.literal('mock-deterministic').optional(),
  })
  .strict();

export const toolProposalSchema = z
  .object({
    key: text(120),
    parameters: z.record(z.string(), z.unknown()),
  })
  .strict();

export const agentRunCreateSchema = z
  .object({
    input: z.string().trim().min(1).max(4000),
    tool: toolProposalSchema.optional(),
    idempotencyKey: text(200),
  })
  .strict();

export const decisionReasonSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export const haltReasonSchema = z
  .object({
    reason: text(500),
  })
  .strict();

export { uuid };
