import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/config/db.js';
import { parseEnv } from '../src/config/env.js';
import { provisionOwnerAccount } from '../src/scripts/provisionOwner.js';

const baseProdEnv = {
  NODE_ENV: 'production',
  ALLOWED_ORIGINS: 'https://app.stylevault.test',
  DATABASE_URL: 'postgresql://u:p@ep-test-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require',
  DIRECT_DATABASE_URL: 'postgresql://u:p@ep-test.ap-southeast-1.aws.neon.tech/neondb?sslmode=require',
  JWT_ACCESS_SECRET: 'a'.repeat(64),
  CLOUDINARY_CLOUD_NAME: 'demo',
  CLOUDINARY_API_KEY: 'key',
  CLOUDINARY_API_SECRET: 'secret',
};

describe('Production Deployment Safeguards (Phase 10.4)', () => {
  const poolsToClose = [];

  after(async () => {
    for (const p of poolsToClose) {
      await p.end();
    }
  });

  it('defaults ALLOW_REGISTRATION to false in production and true in dev/test, rejecting invalid values', () => {
    const prodDefault = parseEnv(baseProdEnv);
    assert.equal(prodDefault.allowRegistration, false);
    assert.equal(prodDefault.trustProxy, 1);

    const prodExplicitTrue = parseEnv({ ...baseProdEnv, ALLOW_REGISTRATION: 'true' });
    assert.equal(prodExplicitTrue.allowRegistration, true);

    const testDefault = parseEnv({ NODE_ENV: 'test' });
    assert.equal(testDefault.allowRegistration, true);
    assert.equal(testDefault.trustProxy, false);

    assert.throws(() => parseEnv({ ...baseProdEnv, ALLOW_REGISTRATION: 'yes' }));
    assert.throws(() => parseEnv({ ...baseProdEnv, TRUST_PROXY: '99' }));
  });

  it('starts Express app with exact Render production runtime env (pooled DATABASE_URL only, no DIRECT_DATABASE_URL)', async () => {
    const renderRuntimeEnv = {
      NODE_ENV: 'production',
      PORT: '10000',
      DATABASE_URL: baseProdEnv.DATABASE_URL,
      JWT_ACCESS_SECRET: baseProdEnv.JWT_ACCESS_SECRET,
      CLOUDINARY_CLOUD_NAME: baseProdEnv.CLOUDINARY_CLOUD_NAME,
      CLOUDINARY_API_KEY: baseProdEnv.CLOUDINARY_API_KEY,
      CLOUDINARY_API_SECRET: baseProdEnv.CLOUDINARY_API_SECRET,
      CLOUDINARY_ASSET_PREFIX: 'stylevault/production',
      ALLOW_REGISTRATION: 'false',
      TRUST_PROXY: '1',
      COOKIE_SAMESITE: 'lax',
      ALLOWED_ORIGINS: 'https://placeholder-vercel-app.vercel.app',
    };

    const config = parseEnv(renderRuntimeEnv);
    assert.equal(config.directDatabaseUrl, null);
    assert.equal(config.allowRegistration, false);
    assert.equal(config.trustProxy, 1);

    const app = createApp(config);
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
  });

  it('rejects POST /api/v1/auth/register with 403 REGISTRATION_DISABLED when allowRegistration is false', async () => {
    const prodConfig = parseEnv(baseProdEnv);
    const app = createApp(prodConfig);

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Blocked User',
      email: 'blocked@example.com',
      password: 'ValidPassword123',
    });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'REGISTRATION_DISABLED');
  });

  it('configures Express trust proxy per environment and respects TRUST_PROXY=false', async () => {
    const prodApp = createApp(parseEnv(baseProdEnv));
    assert.equal(prodApp.get('trust proxy'), 1);

    const noProxyApp = createApp(parseEnv({ ...baseProdEnv, TRUST_PROXY: 'false' }));
    assert.equal(noProxyApp.get('trust proxy'), false);
  });

  it('validates owner provisioning inputs and refuses provisioning when a user already exists', async () => {
    const testConfig = parseEnv({ NODE_ENV: 'test', BCRYPT_COST: '4' });

    await assert.rejects(
      () =>
        provisionOwnerAccount(
          { name: 'Owner', email: 'owner@example.com', password: 'weak' },
          { pool: null, config: testConfig }
        ),
      (err) => err.statusCode === 400 && err.code === 'VALIDATION_ERROR'
    );

    if (!process.env.TEST_DATABASE_URL) {
      return;
    }

    const pool = createPool(process.env.TEST_DATABASE_URL, { max: 2, connectionTimeoutMillis: 15000 });
    poolsToClose.push(pool);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("DELETE FROM users WHERE email = 'owner-prov-test@example.com'");
      await client.query('COMMIT');
    } finally {
      client.release();
    }

    // Mock pool with isolated single-row count=1 check to verify OWNER_ALREADY_EXISTS guard
    const nonEmptyPool = {
      async connect() {
        return {
          async query(sql) {
            if (sql.includes('COUNT(*)')) return { rows: [{ count: 1 }] };
            return { rows: [] };
          },
          release() {},
        };
      },
    };

    await assert.rejects(
      () =>
        provisionOwnerAccount(
          { name: 'Owner', email: 'owner-prov-test@example.com', password: 'StrongPassword123' },
          { pool: nonEmptyPool, config: testConfig }
        ),
      (err) => err.statusCode === 409 && err.code === 'OWNER_ALREADY_EXISTS'
    );

    // Mock empty DB pool to verify bcrypt hashing and sanitized return object (no password/hash)
    let insertedHash = null;
    const emptyPool = {
      async connect() {
        return {
          async query(sql, params) {
            if (sql.includes('COUNT(*)')) return { rows: [{ count: 0 }] };
            if (sql.includes('INSERT INTO users')) {
              insertedHash = params[2];
              return {
                rows: [
                  {
                    id: '00000000-0000-4000-8000-000000000001',
                    name: params[0],
                    email: params[1],
                    created_at: new Date().toISOString(),
                  },
                ],
              };
            }
            return { rows: [] };
          },
          release() {},
        };
      },
    };

    const created = await provisionOwnerAccount(
      { name: 'Owner User', email: 'Owner@Example.com', password: 'StrongPassword123' },
      { pool: emptyPool, config: testConfig }
    );
    assert.equal(created.email, 'owner@example.com');
    assert.equal('passwordHash' in created, false);
    assert.equal('password' in created, false);
    assert.ok(insertedHash && insertedHash.startsWith('$2'));
  });
});
