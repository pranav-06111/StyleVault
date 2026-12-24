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
    DB_CONNECTION_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(15000),
    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters.').optional(),
    JWT_ACCESS_EXPIRES_IN: z.string().trim().min(1).default('15m'),
    JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    JWT_ISSUER: z.string().trim().min(1).default('stylevault-api'),
    JWT_AUDIENCE: z.string().trim().min(1).default('stylevault-client'),
    BCRYPT_COST: z.coerce.number().int().min(4).max(14).default(12),
    COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    ALLOW_REGISTRATION: z
      .enum(['true', 'false'])
      .optional()
      .transform((val) => (val === undefined ? undefined : val === 'true')),
    TRUST_PROXY: z
      .union([z.literal('false'), z.coerce.number().int().min(0).max(5)])
      .optional(),
    AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).max(3600000).default(900000),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1000).default(10),
    UPLOAD_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(5000).default(60),
    CLOUDINARY_CLOUD_NAME: z.string().trim().min(1).optional(),
    CLOUDINARY_API_KEY: z.string().trim().min(1).optional(),
    CLOUDINARY_API_SECRET: z.string().trim().min(1).optional(),
    CLOUDINARY_ASSET_PREFIX: z
      .string()
      .trim()
      .regex(/^[a-z0-9][a-z0-9/_-]{1,63}$/, 'CLOUDINARY_ASSET_PREFIX must be a lowercase path prefix (e.g. stylevault/production).')
      .refine((val) => !val.includes('..') && !val.includes('//') && !val.endsWith('/'), 'CLOUDINARY_ASSET_PREFIX cannot contain "..", "//", or a trailing slash.')
      .optional(),
    MAX_IMAGE_SIZE_MB: z.coerce.number().int().min(1).max(20).default(5),
    CLOUDINARY_SIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(900),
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
      if (!data.JWT_ACCESS_SECRET) {
        ctx.addIssue({
          code: 'custom',
          path: ['JWT_ACCESS_SECRET'],
          message: 'JWT_ACCESS_SECRET is required in development and production.',
        });
      }
      if (!data.CLOUDINARY_CLOUD_NAME || !data.CLOUDINARY_API_KEY || !data.CLOUDINARY_API_SECRET) {
        ctx.addIssue({
          code: 'custom',
          path: ['CLOUDINARY_CLOUD_NAME'],
          message: 'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are required in development and production.',
        });
      }
    }

    if (data.CLOUDINARY_ASSET_PREFIX) {
      const p = data.CLOUDINARY_ASSET_PREFIX;
      if (data.NODE_ENV === 'production' && p !== 'stylevault/production' && !p.startsWith('stylevault/production/')) {
        ctx.addIssue({
          code: 'custom',
          path: ['CLOUDINARY_ASSET_PREFIX'],
          message: 'In production, CLOUDINARY_ASSET_PREFIX must be within stylevault/production.',
        });
      }
      if (data.NODE_ENV === 'test' && p !== 'stylevault/test' && !p.startsWith('stylevault/test/')) {
        ctx.addIssue({
          code: 'custom',
          path: ['CLOUDINARY_ASSET_PREFIX'],
          message: 'In test mode, CLOUDINARY_ASSET_PREFIX must be within stylevault/test.',
        });
      }
      if (
        data.NODE_ENV === 'development' &&
        (p === 'stylevault/production' ||
          p.startsWith('stylevault/production/') ||
          p === 'stylevault/test' ||
          p.startsWith('stylevault/test/'))
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['CLOUDINARY_ASSET_PREFIX'],
          message: 'In development mode, CLOUDINARY_ASSET_PREFIX cannot target production or test namespaces.',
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
    jwtAccessSecret:
      parsed.data.JWT_ACCESS_SECRET ??
      (parsed.data.NODE_ENV === 'test' ? 'test-only-jwt-access-secret-minimum-32-chars' : null),
    jwtAccessExpiresIn: parsed.data.JWT_ACCESS_EXPIRES_IN,
    jwtRefreshExpiresDays: parsed.data.JWT_REFRESH_EXPIRES_DAYS,
    jwtIssuer: parsed.data.JWT_ISSUER,
    jwtAudience: parsed.data.JWT_AUDIENCE,
    bcryptCost: parsed.data.BCRYPT_COST,
    cookieSameSite: parsed.data.COOKIE_SAMESITE,
    allowRegistration:
      parsed.data.ALLOW_REGISTRATION ?? parsed.data.NODE_ENV !== 'production',
    trustProxy:
      parsed.data.TRUST_PROXY === 'false' || parsed.data.TRUST_PROXY === 0
        ? false
        : (parsed.data.TRUST_PROXY ?? (parsed.data.NODE_ENV === 'production' ? 1 : false)),
    authRateLimitWindowMs: parsed.data.AUTH_RATE_LIMIT_WINDOW_MS,
    authRateLimitMax: parsed.data.AUTH_RATE_LIMIT_MAX,
    uploadRateLimitMax: parsed.data.UPLOAD_RATE_LIMIT_MAX,
    cloudinaryCloudName: parsed.data.CLOUDINARY_CLOUD_NAME ?? null,
    cloudinaryApiKey: parsed.data.CLOUDINARY_API_KEY ?? null,
    cloudinaryApiSecret: parsed.data.CLOUDINARY_API_SECRET ?? null,
    cloudinaryAssetPrefix:
      parsed.data.CLOUDINARY_ASSET_PREFIX ?? `stylevault/${parsed.data.NODE_ENV}`,
    maxImageSizeBytes: parsed.data.MAX_IMAGE_SIZE_MB * 1024 * 1024,
    cloudinarySignedUrlTtlSeconds: parsed.data.CLOUDINARY_SIGNED_URL_TTL_SECONDS,
    isProduction: parsed.data.NODE_ENV === 'production',
    isDevelopment: parsed.data.NODE_ENV === 'development',
    isTest: parsed.data.NODE_ENV === 'test',
  });
}

export const env = parseEnv(process.env);

/**
 * Enforces that DIRECT_DATABASE_URL is configured for migration and DB-admin commands
 * without requiring migration credentials on the Express runtime server.
 */
export function requireDirectDatabaseUrl(config = env) {
  if (!config?.directDatabaseUrl) {
    throw new Error(
      'Invalid environment configuration: DIRECT_DATABASE_URL is required for database migrations.'
    );
  }
  return config.directDatabaseUrl;
}
