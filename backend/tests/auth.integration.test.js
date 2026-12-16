import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/config/db.js';
import { env, parseEnv } from '../src/config/env.js';
import { createAuthRateLimiter } from '../src/middleware/rateLimit.js';
import { hashRefreshToken } from '../src/utils/tokens.js';

const testDbUrl = env.testDatabaseUrl;
const normalizeEndpoint = (u) => new URL(u).hostname.toLowerCase().replace('-pooler.', '.');

function extractCookieValue(setCookieHeaders, name) {
  const header = (setCookieHeaders || []).find((c) => c.startsWith(`${name}=`));
  if (!header) return null;
  return header.split(';')[0].slice(name.length + 1);
}

describe('Authentication Integration Tests (Isolated Neon TEST_DATABASE_URL)', { skip: !testDbUrl }, () => {
  let pool;
  let app;
  let testConfig;
  const createdEmails = [];

  function uniqueEmail(prefix) {
    const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@auth-test.stylevault.local`;
    createdEmails.push(email);
    return email;
  }

  before(async () => {
    assert.notEqual(
      normalizeEndpoint(testDbUrl),
      normalizeEndpoint(env.databaseUrl),
      'TEST_DATABASE_URL must target a different Neon branch from DATABASE_URL'
    );

    pool = createPool(testDbUrl, { max: 5, connectionTimeoutMillis: 15000 });
    testConfig = parseEnv({
      NODE_ENV: 'test',
      ALLOWED_ORIGINS: 'http://localhost:5173',
      JWT_ACCESS_SECRET: 'z'.repeat(64),
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_DAYS: '7',
      BCRYPT_COST: '4',
      COOKIE_SAMESITE: 'lax',
      AUTH_RATE_LIMIT_WINDOW_MS: '60000',
      AUTH_RATE_LIMIT_MAX: '50',
    });
    app = createApp(testConfig, {
      dbPool: pool,
      authRateLimiter: createAuthRateLimiter(testConfig),
    });
  });

  after(async () => {
    if (pool && createdEmails.length > 0) {
      await pool.query('DELETE FROM users WHERE email = ANY($1::text[])', [createdEmails]);
    }
    if (pool) {
      await pool.end();
    }
  });

  it('registers a user, hashes password, sets HttpOnly cookies, and excludes secrets', async () => {
    const email = uniqueEmail('reg');
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Avery Mercer', email: `  ${email.toUpperCase()}  `, password: 'StrongPassword1' });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.email, email);
    assert.equal(res.body.data.user.password_hash, undefined);
    assert.equal(res.body.data.user.password, undefined);

    const setCookies = res.headers['set-cookie'] || [];
    const accessCookie = setCookies.find((c) => c.startsWith('access_token='));
    const refreshCookie = setCookies.find((c) => c.startsWith('refresh_token='));
    assert.ok(accessCookie && accessCookie.includes('HttpOnly') && accessCookie.includes('Path=/api/v1'));
    assert.ok(refreshCookie && refreshCookie.includes('HttpOnly') && refreshCookie.includes('Path=/api/v1/auth'));

    const dbUser = await pool.query('SELECT password_hash FROM users WHERE email = $1', [email]);
    assert.equal(dbUser.rows.length, 1);
    assert.ok(dbUser.rows[0].password_hash.startsWith('$2b$'));
  });

  it('rejects invalid registration input, duplicate emails, and concurrent duplicate registrations', async () => {
    const badRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });
    assert.equal(badRes.status, 400);
    assert.equal(badRes.body.error.code, 'VALIDATION_ERROR');

    const over72 = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Long Pass', email: uniqueEmail('long'), password: 'A'.repeat(73) });
    assert.equal(over72.status, 400);

    const dupEmail = uniqueEmail('dup');
    const [r1, r2] = await Promise.all([
      request(app).post('/api/v1/auth/register').send({
        name: 'User One',
        email: dupEmail,
        password: 'ValidPassphrase12',
      }),
      request(app).post('/api/v1/auth/register').send({
        name: 'User Two',
        email: dupEmail,
        password: 'ValidPassphrase12',
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 409]);
  });

  it('handles login, invalid credentials, SQL injection payloads, and /auth/me', async () => {
    const email = uniqueEmail('login');
    await request(app).post('/api/v1/auth/register').send({
      name: 'Login User',
      email,
      password: 'correct horse battery staple',
    });

    const wrongPw = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'wrong-password' });
    assert.equal(wrongPw.status, 401);
    assert.equal(wrongPw.body.error.code, 'INVALID_CREDENTIALS');

    const unknown = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@auth-test.stylevault.local', password: 'wrong-password' });
    assert.equal(unknown.status, 401);
    assert.equal(unknown.body.error.message, wrongPw.body.error.message);

    const sqli = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: "' OR '1'='1", password: 'password123' });
    assert.equal(sqli.status, 400);

    const okLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'correct horse battery staple' });
    assert.equal(okLogin.status, 200);
    const accessToken = extractCookieValue(okLogin.headers['set-cookie'], 'access_token');

    const meOk = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`access_token=${accessToken}`]);
    assert.equal(meOk.status, 200);
    assert.equal(meOk.body.data.user.email, email);

    const meMissing = await request(app).get('/api/v1/auth/me');
    assert.equal(meMissing.status, 401);

    const meTampered = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`access_token=${accessToken.slice(0, -3)}abc`]);
    assert.equal(meTampered.status, 401);
  });

  it('rotates refresh tokens atomically, detects reuse, handles concurrency, and rejects expired tokens', async () => {
    const email = uniqueEmail('refresh');
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Refresh User',
      email,
      password: 'ValidPassphrase12',
    });

    const refresh1 = extractCookieValue(reg.headers['set-cookie'], 'refresh_token');
    const access1 = extractCookieValue(reg.headers['set-cookie'], 'access_token');

    // Rotate once
    const rot1 = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`refresh_token=${refresh1}`]);
    assert.equal(rot1.status, 200);
    const refresh2 = extractCookieValue(rot1.headers['set-cookie'], 'refresh_token');
    assert.notEqual(refresh1, refresh2);

    // Concurrent refresh with refresh2 -> one succeeds, one fails
    const [c1, c2] = await Promise.all([
      request(app).post('/api/v1/auth/refresh').set('Cookie', [`refresh_token=${refresh2}`]),
      request(app).post('/api/v1/auth/refresh').set('Cookie', [`refresh_token=${refresh2}`]),
    ]);
    assert.deepEqual([c1.status, c2.status].sort(), [200, 401]);
    const refresh3 = extractCookieValue(
      (c1.status === 200 ? c1 : c2).headers['set-cookie'],
      'refresh_token'
    );

    // Replay old refresh1 -> reuse detected, revokes ALL user sessions!
    const reuse = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`refresh_token=${refresh1}`]);
    assert.equal(reuse.status, 401);

    const afterReuse = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`refresh_token=${refresh3}`]);
    assert.equal(afterReuse.status, 401);

    // Old access1 is also rejected because session was revoked
    const meRevoked = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`access_token=${access1}`]);
    assert.equal(meRevoked.status, 401);

    // Expired refresh token test
    const login2 = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'ValidPassphrase12',
    });
    const expRefresh = extractCookieValue(login2.headers['set-cookie'], 'refresh_token');
    await pool.query(
      `UPDATE sessions SET expires_at = NOW() - INTERVAL '1 hour' WHERE refresh_token_hash = $1`,
      [hashRefreshToken(expRefresh)]
    );
    const expRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`refresh_token=${expRefresh}`]);
    assert.equal(expRes.status, 401);
  });

  it('logs out idempotently, clears cookies, and rejects refresh/me afterwards', async () => {
    const email = uniqueEmail('logout');
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Logout User',
      email,
      password: 'ValidPassphrase12',
    });
    const access = extractCookieValue(reg.headers['set-cookie'], 'access_token');
    const refresh = extractCookieValue(reg.headers['set-cookie'], 'refresh_token');

    const out1 = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [`access_token=${access}`, `refresh_token=${refresh}`]);
    assert.equal(out1.status, 200);
    assert.ok((out1.headers['set-cookie'] || []).some((c) => c.startsWith('access_token=;')));

    // Repeated logout is safe
    const out2 = await request(app).post('/api/v1/auth/logout');
    assert.equal(out2.status, 200);

    const meAfter = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`access_token=${access}`]);
    assert.equal(meAfter.status, 401);

    const refreshAfter = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`refresh_token=${refresh}`]);
    assert.equal(refreshAfter.status, 401);
  });

  it('changes password, revokes other active sessions, and rejects old credentials', async () => {
    const email = uniqueEmail('pwchange');
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'PW User',
      email,
      password: 'InitialPassword1',
    });
    const session1Access = extractCookieValue(reg.headers['set-cookie'], 'access_token');

    // Second login creates another active session
    const login2 = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'InitialPassword1',
    });
    const session2Access = extractCookieValue(login2.headers['set-cookie'], 'access_token');
    const session2Refresh = extractCookieValue(login2.headers['set-cookie'], 'refresh_token');

    // Wrong current password
    const badCurrent = await request(app)
      .patch('/api/v1/users/me/password')
      .set('Cookie', [`access_token=${session1Access}`])
      .send({
        currentPassword: 'WrongCurrentPassword',
        newPassword: 'UpdatedPassphrase99',
        confirmPassword: 'UpdatedPassphrase99',
      });
    assert.equal(badCurrent.status, 401);

    // Invalid new password
    const badNew = await request(app)
      .patch('/api/v1/users/me/password')
      .set('Cookie', [`access_token=${session1Access}`])
      .send({
        currentPassword: 'InitialPassword1',
        newPassword: 'weak',
        confirmPassword: 'weak',
      });
    assert.equal(badNew.status, 400);

    // Successful password change from session 1
    const okChange = await request(app)
      .patch('/api/v1/users/me/password')
      .set('Cookie', [`access_token=${session1Access}`])
      .send({
        currentPassword: 'InitialPassword1',
        newPassword: 'UpdatedPassphrase99',
        confirmPassword: 'UpdatedPassphrase99',
      });
    assert.equal(okChange.status, 200);

    // Session 2 is revoked
    const s2Me = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`access_token=${session2Access}`]);
    assert.equal(s2Me.status, 401);

    const s2Refresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`refresh_token=${session2Refresh}`]);
    assert.equal(s2Refresh.status, 401);

    // Old password rejected, new password accepted
    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'InitialPassword1',
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'UpdatedPassphrase99',
    });
    assert.equal(newLogin.status, 200);
  });

  it('enforces rate limiting on authentication endpoints', async () => {
    const strictConfig = parseEnv({
      ...testConfig,
      NODE_ENV: 'test',
      AUTH_RATE_LIMIT_MAX: '2',
      AUTH_RATE_LIMIT_WINDOW_MS: '60000',
    });
    const limitedApp = createApp(strictConfig, {
      dbPool: pool,
      authRateLimiter: createAuthRateLimiter(strictConfig),
    });

    await request(limitedApp).post('/api/v1/auth/login').send({ email: 'a@b.com', password: 'x' });
    await request(limitedApp).post('/api/v1/auth/login').send({ email: 'a@b.com', password: 'x' });
    const third = await request(limitedApp)
      .post('/api/v1/auth/login')
      .send({ email: 'a@b.com', password: 'x' });

    assert.equal(third.status, 429);
    assert.equal(third.body.error.code, 'TOO_MANY_REQUESTS');
  });
});
