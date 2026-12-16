import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';
import { AppError } from '../src/utils/AppError.js';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import { redactSensitive } from '../src/utils/redact.js';
import {
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
  verifyAccessToken,
} from '../src/utils/tokens.js';

const testConfig = parseEnv({
  NODE_ENV: 'test',
  ALLOWED_ORIGINS: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'b'.repeat(64),
  JWT_ACCESS_EXPIRES_IN: '15m',
  JWT_ISSUER: 'stylevault-api',
  JWT_AUDIENCE: 'stylevault-client',
  BCRYPT_COST: '4',
});

describe('Password Hashing Utilities', () => {
  it('hashes passwords with unique per-password salts and verifies matches', async () => {
    const hash1 = await hashPassword('CorrectHorseBatteryStaple', 4);
    const hash2 = await hashPassword('CorrectHorseBatteryStaple', 4);

    assert.notEqual(hash1, 'CorrectHorseBatteryStaple');
    assert.notEqual(hash1, hash2);
    assert.equal(await verifyPassword('CorrectHorseBatteryStaple', hash1), true);
    assert.equal(await verifyPassword('WrongPassword', hash1), false);
    assert.equal(await verifyPassword('AnyPassword', null), false);
  });
});

describe('JWT & Refresh Token Utilities', () => {
  it('signs and verifies valid HS256 access tokens with required claims', () => {
    const token = signAccessToken(
      { userId: 'user-1', sessionId: 'sess-1', email: 'a@example.com' },
      testConfig
    );
    const decoded = verifyAccessToken(token, testConfig);
    assert.equal(decoded.userId, 'user-1');
    assert.equal(decoded.sessionId, 'sess-1');
    assert.equal(decoded.email, 'a@example.com');
  });

  it('rejects expired, tampered, wrong-algorithm, and wrong-claim tokens', () => {
    const expired = jwt.sign(
      { sid: 'sess-1', email: 'a@example.com' },
      testConfig.jwtAccessSecret,
      {
        algorithm: 'HS256',
        expiresIn: '-10s',
        issuer: testConfig.jwtIssuer,
        audience: testConfig.jwtAudience,
        subject: 'user-1',
      }
    );
    assert.throws(() => verifyAccessToken(expired, testConfig), AppError);

    const valid = signAccessToken(
      { userId: 'user-1', sessionId: 'sess-1', email: 'a@example.com' },
      testConfig
    );
    const tampered = `${valid.slice(0, -4)}xxxx`;
    assert.throws(() => verifyAccessToken(tampered, testConfig), AppError);

    const wrongAlg = jwt.sign(
      { sid: 'sess-1', email: 'a@example.com' },
      testConfig.jwtAccessSecret,
      {
        algorithm: 'HS384',
        expiresIn: '15m',
        issuer: testConfig.jwtIssuer,
        audience: testConfig.jwtAudience,
        subject: 'user-1',
      }
    );
    assert.throws(() => verifyAccessToken(wrongAlg, testConfig), AppError);

    const missingSid = jwt.sign(
      { email: 'a@example.com' },
      testConfig.jwtAccessSecret,
      {
        algorithm: 'HS256',
        expiresIn: '15m',
        issuer: testConfig.jwtIssuer,
        audience: testConfig.jwtAudience,
        subject: 'user-1',
      }
    );
    assert.throws(() => verifyAccessToken(missingSid, testConfig), AppError);
  });

  it('generates opaque refresh tokens and deterministic 64-char SHA-256 hashes', () => {
    const t1 = generateRefreshToken();
    const t2 = generateRefreshToken();
    assert.notEqual(t1, t2);
    const h1 = hashRefreshToken(t1);
    assert.equal(h1.length, 64);
    assert.equal(h1, hashRefreshToken(t1));
  });
});

describe('CSRF & Origin Protection Middleware', () => {
  it('blocks mutating requests from disallowed Referer headers', async () => {
    const app = createApp(testConfig);
    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Referer', 'https://attacker.example.com/form');

    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'CSRF_FORBIDDEN');
  });

  it('requires matching X-CSRF-Token header for cookie-authenticated requests in SameSite=None mode', async () => {
    const crossSiteConfig = parseEnv({
      NODE_ENV: 'production',
      ALLOWED_ORIGINS: 'https://app.stylevault.com',
      DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
      DIRECT_DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
      JWT_ACCESS_SECRET: 'c'.repeat(64),
      COOKIE_SAMESITE: 'none',
      CLOUDINARY_CLOUD_NAME: 'demo',
      CLOUDINARY_API_KEY: 'key',
      CLOUDINARY_API_SECRET: 'secret',
    });

    const app = createApp(crossSiteConfig);

    const missingCsrf = await request(app)
      .post('/api/v1/auth/logout')
      .set('Origin', 'https://app.stylevault.com')
      .set('Cookie', ['access_token=abc', 'csrf_token=secret123']);
    assert.equal(missingCsrf.status, 403);
    assert.equal(missingCsrf.body.error.code, 'CSRF_FORBIDDEN');

    const validCsrf = await request(app)
      .post('/api/v1/auth/logout')
      .set('Origin', 'https://app.stylevault.com')
      .set('Cookie', ['access_token=abc', 'csrf_token=secret123'])
      .set('X-CSRF-Token', 'secret123');
    assert.equal(validCsrf.status, 200);
  });

  it('issues a CSRF token via GET /api/v1/auth/csrf for cross-domain SPAs', async () => {
    const app = createApp(testConfig);
    const res = await request(app).get('/api/v1/auth/csrf');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(typeof res.body.data.csrfToken, 'string');
    assert.equal(res.body.data.csrfToken.length, 64);
    assert.ok((res.headers['set-cookie'] || []).some((c) => c.startsWith('csrf_token=')));
  });
});

describe('Sensitive Log Redaction', () => {
  it('redacts database URLs, auth cookies, bearer tokens, and passwords', () => {
    const raw =
      'Failed postgresql://admin:supersecret@ep-x.neon.tech/db with access_token=jwt123; refresh_token=ref456 and Bearer tok789 "password":"mySecret123"';
    const clean = redactSensitive(raw);

    assert.equal(clean.includes('supersecret'), false);
    assert.equal(clean.includes('jwt123'), false);
    assert.equal(clean.includes('ref456'), false);
    assert.equal(clean.includes('tok789'), false);
    assert.equal(clean.includes('mySecret123'), false);
    assert.ok(clean.includes('[REDACTED_DATABASE_URL]'));
    assert.ok(clean.includes('[REDACTED]'));
  });
});
