import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    ALLOWED_ORIGINS: z.string().optional(),
    JSON_BODY_LIMIT: z.string().trim().min(1).default('100kb'),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && (!data.ALLOWED_ORIGINS || !data.ALLOWED_ORIGINS.trim())) {
      ctx.addIssue({
        code: 'custom',
        path: ['ALLOWED_ORIGINS'],
        message: 'ALLOWED_ORIGINS is required in production.',
      });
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
    isProduction: parsed.data.NODE_ENV === 'production',
    isDevelopment: parsed.data.NODE_ENV === 'development',
    isTest: parsed.data.NODE_ENV === 'test',
  });
}

export const env = parseEnv(process.env);
