import { z } from 'zod';

const optionalUrl = z
  .string()
  .url()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const configSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().min(1).default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    API_VERSION: z.literal('v1').default('v1'),

    // PostgreSQL. The runtime URL must use a non-privileged, non-owner role.
    DATABASE_URL: optionalUrl,
    DATABASE_MIGRATION_URL: optionalUrl,

    // Provider-independent OIDC boundary. No provider-specific claim logic is used.
    OIDC_ISSUER: optionalUrl,
    OIDC_AUDIENCE: z.string().min(1).optional(),
    OIDC_JWKS_URL: optionalUrl,
    OIDC_CLIENT_ID: z.string().min(1).optional(),
    OIDC_REDIRECT_URI: optionalUrl,
    APP_BASE_URL: z.string().url().default('http://127.0.0.1:5173'),

    // Test-only static JWKS; rejected in production by the refinement below.
    OIDC_JWKS_JSON: z.string().min(1).optional(),

    SESSION_COOKIE_NAME: z.string().min(1).default('atlas_session'),
    SESSION_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(28800),
  })
  .superRefine((value, ctx) => {
    const require = (name: keyof typeof value, message: string): void => {
      if (value[name] === undefined || value[name] === '') {
        ctx.addIssue({ code: 'custom', path: [name], message });
      }
    };
    if (value.NODE_ENV === 'production') {
      require('DATABASE_URL', 'is required in production');
      require('DATABASE_MIGRATION_URL', 'is required in production');
      require('OIDC_ISSUER', 'is required in production');
      require('OIDC_AUDIENCE', 'is required in production');
      require('OIDC_JWKS_URL', 'is required in production');
      require('OIDC_CLIENT_ID', 'is required in production');
      require('OIDC_REDIRECT_URI', 'is required in production');
      if (value.OIDC_JWKS_JSON !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['OIDC_JWKS_JSON'],
          message: 'test-only static JWKS is not permitted in production',
        });
      }
      if (value.OIDC_ISSUER && !value.OIDC_ISSUER.startsWith('https://')) {
        ctx.addIssue({
          code: 'custom',
          path: ['OIDC_ISSUER'],
          message: 'must use https in production',
        });
      }
      if (value.OIDC_JWKS_URL && !value.OIDC_JWKS_URL.startsWith('https://')) {
        ctx.addIssue({
          code: 'custom',
          path: ['OIDC_JWKS_URL'],
          message: 'must use https in production',
        });
      }
      if (value.APP_BASE_URL.startsWith('http://')) {
        ctx.addIssue({
          code: 'custom',
          path: ['APP_BASE_URL'],
          message: 'must use https in production',
        });
      }
    }
    if (value.OIDC_JWKS_JSON !== undefined) {
      try {
        JSON.parse(value.OIDC_JWKS_JSON);
      } catch {
        ctx.addIssue({
          code: 'custom',
          path: ['OIDC_JWKS_JSON'],
          message: 'must be valid JSON',
        });
      }
    }
  });

export type Config = z.infer<typeof configSchema>;

export function formatConfigError(error: z.ZodError): string {
  const issues = error.issues.map((issue) => {
    const path = issue.path.join('.') || 'environment';
    return `${path}: ${issue.message}`;
  });
  return `Invalid environment configuration: ${issues.join('; ')}`;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = configSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(formatConfigError(parsed.error));
  }
  return parsed.data;
}

export function oidcConfigured(config: Config): boolean {
  return Boolean(
    config.OIDC_ISSUER && config.OIDC_AUDIENCE && config.OIDC_JWKS_URL && config.OIDC_CLIENT_ID,
  );
}
