import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseEnv, requireDirectDatabaseUrl } from '../src/config/env.js';

const VALID_DB = 'postgresql://user:pass@localhost:5432/stylevault_dev';
const VALID_JWT = 'a'.repeat(32);
const VALID_CLOUD = {
  CLOUDINARY_CLOUD_NAME: 'demo-cloud',
  CLOUDINARY_API_KEY: '123456789',
  CLOUDINARY_API_SECRET: 'demo-secret',
};

describe('Environment Configuration (parseEnv)', () => {
  it('parses valid development defaults with database URLs', () => {
    const config = parseEnv({
      NODE_ENV: 'development',
      DATABASE_URL: VALID_DB,
      DIRECT_DATABASE_URL: VALID_DB,
      JWT_ACCESS_SECRET: VALID_JWT,
      ...VALID_CLOUD,
    });
    assert.equal(config.nodeEnv, 'development');
    assert.equal(config.port, 5000);
    assert.deepEqual(config.allowedOrigins, ['http://localhost:5173']);
    assert.equal(config.jsonBodyLimit, '100kb');
    assert.equal(config.databaseUrl, VALID_DB);
    assert.equal(config.directDatabaseUrl, VALID_DB);
    assert.equal(config.testDatabaseUrl, null);
    assert.equal(config.dbPoolMax, 10);
    assert.equal(config.bcryptCost, 12);
    assert.equal(config.cookieSameSite, 'lax');
    assert.equal(config.isDevelopment, true);
    assert.equal(config.isProduction, false);
  });

  it('allows omitted database URLs in test mode', () => {
    const config = parseEnv({ NODE_ENV: 'test', TEST_DATABASE_URL: '' });
    assert.equal(config.isTest, true);
    assert.equal(config.databaseUrl, null);
    assert.equal(config.testDatabaseUrl, null);
    assert.ok(config.jwtAccessSecret.length >= 32);
  });

  it('parses comma-separated ALLOWED_ORIGINS and pool settings in production', () => {
    const config = parseEnv({
      NODE_ENV: 'production',
      PORT: '8080',
      ALLOWED_ORIGINS: 'https://stylevault.app, https://www.stylevault.app',
      DATABASE_URL: VALID_DB,
      DIRECT_DATABASE_URL: VALID_DB,
      JWT_ACCESS_SECRET: VALID_JWT,
      ...VALID_CLOUD,
      DB_POOL_MAX: '20',
      DB_IDLE_TIMEOUT_MS: '15000',
      DB_CONNECTION_TIMEOUT_MS: '3000',
    });
    assert.equal(config.port, 8080);
    assert.deepEqual(config.allowedOrigins, [
      'https://stylevault.app',
      'https://www.stylevault.app',
    ]);
    assert.equal(config.dbPoolMax, 20);
    assert.equal(config.dbIdleTimeoutMs, 15000);
    assert.equal(config.dbConnectionTimeoutMs, 3000);
    assert.equal(config.isProduction, true);
  });

  it('throws if DATABASE_URL is missing in development or production, and requires DIRECT_DATABASE_URL only for migrations', () => {
    assert.throws(
      () => parseEnv({ NODE_ENV: 'development' }),
      /DATABASE_URL is required/
    );
    const runtimeOnlyProd = parseEnv({
      NODE_ENV: 'production',
      ALLOWED_ORIGINS: 'https://app.stylevault.com',
      DATABASE_URL: VALID_DB,
      JWT_ACCESS_SECRET: 'a'.repeat(32),
      CLOUDINARY_CLOUD_NAME: 'demo',
      CLOUDINARY_API_KEY: 'key',
      CLOUDINARY_API_SECRET: 'secret',
    });
    assert.equal(runtimeOnlyProd.directDatabaseUrl, null);
    assert.throws(
      () => requireDirectDatabaseUrl(runtimeOnlyProd),
      /DIRECT_DATABASE_URL is required for database migrations/
    );
  });

  it('throws if DATABASE_URL has an invalid protocol', () => {
    assert.throws(
      () =>
        parseEnv({
          NODE_ENV: 'development',
          DATABASE_URL: 'mysql://localhost:3306/db',
          DIRECT_DATABASE_URL: VALID_DB,
        }),
      /Must be a valid PostgreSQL connection string/
    );
  });

  it('throws if ALLOWED_ORIGINS is missing in production', () => {
    assert.throws(
      () =>
        parseEnv({
          NODE_ENV: 'production',
          PORT: '5000',
          DATABASE_URL: VALID_DB,
          DIRECT_DATABASE_URL: VALID_DB,
          JWT_ACCESS_SECRET: VALID_JWT,
          ...VALID_CLOUD,
        }),
      /ALLOWED_ORIGINS is required in production/
    );
  });

  it('throws if Cloudinary credentials are missing in development or production', () => {
    assert.throws(
      () =>
        parseEnv({
          NODE_ENV: 'development',
          DATABASE_URL: VALID_DB,
          DIRECT_DATABASE_URL: VALID_DB,
          JWT_ACCESS_SECRET: VALID_JWT,
        }),
      /CLOUDINARY_CLOUD_NAME/
    );
  });

  it('throws if JWT_ACCESS_SECRET is missing in development or too short', () => {
    assert.throws(
      () =>
        parseEnv({
          NODE_ENV: 'development',
          DATABASE_URL: VALID_DB,
          DIRECT_DATABASE_URL: VALID_DB,
        }),
      /JWT_ACCESS_SECRET is required/
    );
    assert.throws(
      () =>
        parseEnv({
          NODE_ENV: 'test',
          JWT_ACCESS_SECRET: 'too-short',
        }),
      /JWT_ACCESS_SECRET must be at least 32 characters/
    );
  });

  it('throws if ALLOWED_ORIGINS contains an invalid URL', () => {
    assert.throws(
      () =>
        parseEnv({
          NODE_ENV: 'development',
          ALLOWED_ORIGINS: 'not-a-url',
          DATABASE_URL: VALID_DB,
          DIRECT_DATABASE_URL: VALID_DB,
          JWT_ACCESS_SECRET: VALID_JWT,
          ...VALID_CLOUD,
        }),
      /ALLOWED_ORIGINS contains invalid URL/
    );
  });

  it('throws on invalid PORT or NODE_ENV', () => {
    assert.throws(() => parseEnv({ NODE_ENV: 'test', PORT: '99999' }), /Invalid environment configuration/);
    assert.throws(() => parseEnv({ NODE_ENV: 'staging' }), /Invalid environment configuration/);
  });
});
