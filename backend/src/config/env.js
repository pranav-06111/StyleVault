import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const postgresUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => val.startsWith('postgresql://') || val.startsWith('postgres://'),
    'Must be a valid PostgreSQL connection string (postgres:// or postgresql://).'
  );

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    ALLOWED_ORIGINS: z.string().optional(),
    JSON_BODY_LIMIT: z.string().trim().min(1).default('100kb'),
    DATABASE_URL: postgresUrlSchema.optional(),
    DIRECT_DATABASE_URL: postgresUrlSchema.optional(),
    TEST_DATABASE_URL: z.preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
      postgresUrlSchema.optional()
    ),
    DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
    DB_IDLE_TIMEOUT_MS: z.coerce.number().int().min(1000).max(300000).default(30000),
    DB_CONNECTION_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(5000),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && (!data.ALLOWED_ORIGINS || !data.ALLOWED_ORIGINS.trim())) {
      ctx.addIssue({
        code: 'custom',
        path: ['ALLOWED_ORIGINS'],
        message: 'ALLOWED_ORIGINS is required in production.',
      });
    }

    if (data.NODE_ENV !== 'test') {
      if (!data.DATABASE_URL) {
        ctx.addIssue({
          code: 'custom',
          path: ['DATABASE_URL'],
          message: 'DATABASE_URL is required in development and production.',
        });
      }
      if (!data.DIRECT_DATABASE_URL) {
        ctx.addIssue({
          code: 'custom',
          path: ['DIRECT_DATABASE_URL'],
          message: 'DIRECT_DATABASE_URL is required in development and production.',
        });
      }
    }
  });

/**
 * Validates and normalizes environment variables.
 * Exported separately so configuration validation can be unit-tested.
 */
export function parseEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const rawOrigins = parsed.data.ALLOWED_ORIGINS?.trim() || 'http://localhost:5173';
  const allowedOrigins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  for (const origin of allowedOrigins) {
    try {
      new URL(origin);
    } catch {
      throw new Error(`Invalid environment configuration: ALLOWED_ORIGINS contains invalid URL "${origin}"`);
    }
  }

  return Object.freeze({
    nodeEnv: parsed.data.NODE_ENV,
    port: parsed.data.PORT,
    allowedOrigins,
    jsonBodyLimit: parsed.data.JSON_BODY_LIMIT,
    databaseUrl: parsed.data.DATABASE_URL ?? null,
    directDatabaseUrl: parsed.data.DIRECT_DATABASE_URL ?? null,
    testDatabaseUrl: parsed.data.TEST_DATABASE_URL ?? null,
    dbPoolMax: parsed.data.DB_POOL_MAX,
    dbIdleTimeoutMs: parsed.data.DB_IDLE_TIMEOUT_MS,
    dbConnectionTimeoutMs: parsed.data.DB_CONNECTION_TIMEOUT_MS,
    isProduction: parsed.data.NODE_ENV === 'production',
    isDevelopment: parsed.data.NODE_ENV === 'development',
    isTest: parsed.data.NODE_ENV === 'test',
  });
}

export const env = parseEnv(process.env);
