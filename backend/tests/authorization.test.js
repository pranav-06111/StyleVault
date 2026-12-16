import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool, normalizeConnectionStringSsl, withTransaction } from '../src/config/db.js';
import { env, parseEnv } from '../src/config/env.js';
import { getMigrationStatus, runMigrations } from '../src/db/migrate.js';
import { createAuthRateLimiter } from '../src/middleware/rateLimit.js';
import {
  createClothingItem,
  deleteClothingItemForUser,
  findClothingItemByIdForUser,
  updateClothingItemForUser,
} from '../src/repositories/clothing.repo.js';
import {
  createOutfitForUser,
  deleteOutfitForUser,
  findOutfitByIdForUser,
  setOutfitItemsForUser,
} from '../src/repositories/outfit.repo.js';
import {
  attachTagToClothingForUser,
  createOrGetTagForUser,
  findTagByIdForUser,
} from '../src/repositories/tag.repo.js';
import { AppError } from '../src/utils/AppError.js';
import { assertAllOwnedIds, assertOwnedResource } from '../src/utils/ownership.js';
import { updateProfileSchema } from '../src/validators/user.validator.js';

const testDbUrl = env.testDatabaseUrl;
const normalizeEndpoint = (u) => new URL(u).hostname.toLowerCase().replace('-pooler.', '.');

function extractCookieValue(setCookieHeaders, name) {
  const header = (setCookieHeaders || []).find((c) => c.startsWith(`${name}=`));
  if (!header) return null;
  return header.split(';')[0].slice(name.length + 1);
}

describe('Authorization & TLS Unit Tests', () => {
  it('upgrades remote sslmode=require to sslmode=verify-full while keeping localhost intact', () => {
    const neonUrl = normalizeConnectionStringSsl(
      'postgresql://u:p@ep-example.ap-southeast-1.aws.neon.tech/neondb?sslmode=require'
    );
    assert.ok(neonUrl.includes('sslmode=verify-full'));

    const localUrl = normalizeConnectionStringSsl('postgresql://u:p@localhost:5432/stylevault');
    assert.equal(localUrl, 'postgresql://u:p@localhost:5432/stylevault');
  });

  it('assertOwnedResource throws 404 NOT_FOUND on missing/unowned records', () => {
    assert.deepEqual(assertOwnedResource({ id: '123' }, 'Clothing item'), { id: '123' });
    assert.throws(
      () => assertOwnedResource(null, 'Clothing item'),
      (err) => err instanceof AppError && err.statusCode === 404 && err.code === 'NOT_FOUND'
    );
    assert.throws(
      () => assertAllOwnedIds(['a', 'b'], [{ id: 'a' }], 'Clothing item'),
      (err) => err instanceof AppError && err.statusCode === 404
    );
  });

  it('updateProfileSchema rejects mass-assignment fields and empty payloads', () => {
    const massAssign = updateProfileSchema.body.safeParse({
      name: 'Valid Name',
      id: '00000000-0000-0000-0000-000000000000',
      password_hash: 'hacked',
    });
    assert.equal(massAssign.success, false);

    const empty = updateProfileSchema.body.safeParse({});
    assert.equal(empty.success, false);
  });
});

describe('Authorization & Ownership Integration Tests (Isolated Neon TEST_DATABASE_URL)', { skip: !testDbUrl }, () => {
  let pool;
  let app;
  const createdEmails = [];

  function uniqueEmail(prefix) {
    const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@authz-test.stylevault.local`;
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
    const testConfig = parseEnv({
      NODE_ENV: 'test',
      ALLOWED_ORIGINS: 'http://localhost:5173',
      JWT_ACCESS_SECRET: 'k'.repeat(64),
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_DAYS: '7',
      BCRYPT_COST: '4',
      COOKIE_SAMESITE: 'lax',
      AUTH_RATE_LIMIT_WINDOW_MS: '60000',
      AUTH_RATE_LIMIT_MAX: '100',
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

  it('enforces auth, validation, mass-assignment rejection, and session revocation on PATCH /api/v1/users/me', async () => {
    const emailA = uniqueEmail('usera');
    const emailB = uniqueEmail('userb');
    const updatedEmailA = uniqueEmail('usera-new');

    const regA = await request(app).post('/api/v1/auth/register').send({
      name: 'User Alpha',
      email: emailA,
      password: 'ValidPassphrase12',
    });
    assert.equal(regA.status, 201);
    const tokenA = extractCookieValue(regA.headers['set-cookie'], 'access_token');

    const loginA2 = await request(app).post('/api/v1/auth/login').send({
      email: emailA,
      password: 'ValidPassphrase12',
    });
    const tokenA2 = extractCookieValue(loginA2.headers['set-cookie'], 'access_token');

    const regB = await request(app).post('/api/v1/auth/register').send({
      name: 'User Beta',
      email: emailB,
      password: 'ValidPassphrase12',
    });
    assert.equal(regB.status, 201);
    const idB = regB.body.data.user.id;

    // Unauthenticated rejected
    const unauth = await request(app).patch('/api/v1/users/me').send({ name: 'No Auth' });
    assert.equal(unauth.status, 401);

    // Mass-assignment rejected (400)
    const massAssign = await request(app)
      .patch('/api/v1/users/me')
      .set('Cookie', [`access_token=${tokenA}`])
      .send({ name: 'Alpha', id: idB, password_hash: 'hacked' });
    assert.equal(massAssign.status, 400);

    // Invalid profile data rejected
    const badName = await request(app)
      .patch('/api/v1/users/me')
      .set('Cookie', [`access_token=${tokenA}`])
      .send({ name: 'A' });
    assert.equal(badName.status, 400);

    // Valid name update succeeds and excludes sensitive fields
    const okName = await request(app)
      .patch('/api/v1/users/me')
      .set('Cookie', [`access_token=${tokenA}`])
      .send({ name: 'User Alpha Updated' });
    assert.equal(okName.status, 200);
    assert.equal(okName.body.data.user.name, 'User Alpha Updated');
    assert.equal(okName.body.data.user.password_hash, undefined);

    // Email change without currentPassword rejected
    const noPw = await request(app)
      .patch('/api/v1/users/me')
      .set('Cookie', [`access_token=${tokenA}`])
      .send({ email: updatedEmailA });
    assert.equal(noPw.status, 401);

    // Duplicate email rejected (User A trying to take User B's email)
    const dupEmail = await request(app)
      .patch('/api/v1/users/me')
      .set('Cookie', [`access_token=${tokenA}`])
      .send({ email: emailB, currentPassword: 'ValidPassphrase12' });
    assert.equal(dupEmail.status, 409);
    assert.equal(dupEmail.body.error.code, 'EMAIL_EXISTS');

    // Valid email change succeeds, re-issues access_token with updated email, and revokes User A's other session (tokenA2)
    const okEmail = await request(app)
      .patch('/api/v1/users/me')
      .set('Cookie', [`access_token=${tokenA}`])
      .send({ email: `  ${updatedEmailA.toUpperCase()}  `, currentPassword: 'ValidPassphrase12' });
    assert.equal(okEmail.status, 200);
    assert.equal(okEmail.body.data.user.email, updatedEmailA);
    const updatedTokenA = extractCookieValue(okEmail.headers['set-cookie'], 'access_token');
    assert.ok(updatedTokenA && updatedTokenA !== tokenA);

    const meA = await request(app).get('/api/v1/auth/me').set('Cookie', [`access_token=${updatedTokenA}`]);
    assert.equal(meA.status, 200);
    assert.equal(meA.body.data.user.email, updatedEmailA);

    const meA2 = await request(app).get('/api/v1/auth/me').set('Cookie', [`access_token=${tokenA2}`]);
    assert.equal(meA2.status, 401);

    // Revoked session cannot update profile
    const revokedPatch = await request(app)
      .patch('/api/v1/users/me')
      .set('Cookie', [`access_token=${tokenA2}`])
      .send({ name: 'Should Fail' });
    assert.equal(revokedPatch.status, 401);
  });

  it('enforces repository-level and DB-level cross-user ownership constraints, cascades, and migration idempotency', async () => {
    const emailA = uniqueEmail('ownera');
    const emailB = uniqueEmail('ownerb');

    const regA = await request(app).post('/api/v1/auth/register').send({
      name: 'Owner A',
      email: emailA,
      password: 'ValidPassphrase12',
    });
    const regB = await request(app).post('/api/v1/auth/register').send({
      name: 'Owner B',
      email: emailB,
      password: 'ValidPassphrase12',
    });
    const userA = regA.body.data.user.id;
    const userB = regB.body.data.user.id;

    // User A creates clothing, tag, and outfit
    const itemA = await createClothingItem(
      { userId: userA, name: 'Trench A', category: 'outerwear', color: 'black', fit: 'tailored', imagePublicId: 'pub_a' },
      pool
    );
    const tagA = await createOrGetTagForUser(userA, 'minimal', pool);
    await attachTagToClothingForUser(itemA.id, tagA.id, userA, pool);

    const outfitA = await createOutfitForUser(
      { userId: userA, name: 'Look A', occasion: 'casual' },
      pool
    );
    await withTransaction(
      (client) => setOutfitItemsForUser(outfitA.id, userA, [{ clothingItemId: itemA.id }], client),
      pool
    );

    // User B creates clothing and tag
    const itemB = await createClothingItem(
      { userId: userB, name: 'Coat B', category: 'outerwear', color: 'ivory', fit: 'relaxed', imagePublicId: 'pub_b' },
      pool
    );
    const tagB = await createOrGetTagForUser(userB, 'evening', pool);

    // Repository-level isolation: User A cannot read, update, or delete User B's resources
    assert.equal(await findClothingItemByIdForUser(itemB.id, userA, pool), null);
    assert.equal(await updateClothingItemForUser(itemB.id, userA, { name: 'Stolen' }, pool), null);
    assert.equal(await deleteClothingItemForUser(itemB.id, userA, pool), null);
    assert.equal(await findTagByIdForUser(tagB.id, userA, pool), null);
    assert.equal(await findOutfitByIdForUser(outfitA.id, userB, pool), null);
    assert.equal(await deleteOutfitForUser(outfitA.id, userB, pool), null);

    // Repository rejects mixing User B's clothing into User A's outfit
    await assert.rejects(
      () =>
        withTransaction(
          (client) => setOutfitItemsForUser(outfitA.id, userA, [{ clothingItemId: itemB.id }], client),
          pool
        ),
      (err) => err instanceof AppError && err.statusCode === 404
    );

    // Direct SQL cross-user clothing_item_tags insert blocked by composite FK (002)
    await assert.rejects(
      () =>
        withTransaction(
          (client) =>
            client.query(
              `INSERT INTO clothing_item_tags (clothing_item_id, tag_id, user_id) VALUES ($1, $2, $3)`,
              [itemA.id, tagB.id, userA]
            ),
          pool
        ),
      (err) => err instanceof AppError && err.statusCode === 400 && err.code === 'INVALID_REFERENCE'
    );

    // Direct SQL cross-user outfit_items insert blocked by composite FK (002)
    await assert.rejects(
      () =>
        withTransaction(
          (client) =>
            client.query(
              `INSERT INTO outfit_items (outfit_id, clothing_item_id, user_id) VALUES ($1, $2, $3)`,
              [outfitA.id, itemB.id, userA]
            ),
          pool
        ),
      (err) => err instanceof AppError && err.statusCode === 400 && err.code === 'INVALID_REFERENCE'
    );

    // Cascade deletion: deleting itemA removes outfit_items & clothing_item_tags for itemA
    const deleted = await deleteClothingItemForUser(itemA.id, userA, pool);
    assert.equal(deleted.id, itemA.id);
    const remainingOi = await pool.query('SELECT 1 FROM outfit_items WHERE clothing_item_id = $1', [itemA.id]);
    assert.equal(remainingOi.rows.length, 0);

    // Migration 002 idempotency & checksum validity
    const repeated = await runMigrations(pool);
    assert.deepEqual(repeated, []);
    const status = await getMigrationStatus(pool);
    assert.deepEqual(
      status.map((s) => `${s.filename}:${s.status}`),
      [
        '001_initial_schema.sql:applied',
        '002_enforce_resource_ownership.sql:applied',
        '003_media_cleanup_queue.sql:applied',
        '004_harden_media_cleanup_queue.sql:applied',
      ]
    );
  });
});
