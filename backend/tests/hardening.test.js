import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/config/db.js';
import { env, parseEnv } from '../src/config/env.js';
import { getMigrationStatus, runMigrations } from '../src/db/migrate.js';
import { createAuthRateLimiter, createUploadRateLimiter } from '../src/middleware/rateLimit.js';
import { enqueueMediaCleanup } from '../src/repositories/mediaCleanup.repo.js';
import { retryPendingMediaCleanups } from '../src/services/clothing.service.js';
import { isValidImageStructure } from '../src/utils/imageValidation.js';

const testDbUrl = env.testDatabaseUrl;
const normalizeEndpoint = (u) => new URL(u).hostname.toLowerCase().replace('-pooler.', '.');

const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

function createMockMediaService() {
  const uploaded = [];
  const deleted = [];
  let failNextDelete = false;

  return {
    uploaded,
    deleted,
    setFailNextDelete(v) {
      failNextDelete = v;
    },
    async uploadGarmentImage({ buffer, userId }) {
      const publicId = `stylevault/users/${userId}/${crypto.randomUUID()}`;
      uploaded.push(publicId);
      return {
        publicId,
        width: 1,
        height: 1,
        format: 'png',
        bytes: buffer.length,
      };
    },
    getSignedImageUrl(publicId) {
      return `https://api.cloudinary.com/v1_1/demo/image/download?public_id=${encodeURIComponent(publicId)}&type=authenticated&expires_at=1800000000&signature=sig`;
    },
    async deleteGarmentImage(publicId) {
      if (failNextDelete) {
        failNextDelete = false;
        throw new Error('Simulated Cloudinary timeout');
      }
      deleted.push(publicId);
      return { result: 'ok' };
    },
  };
}

describe('Hardening Unit Tests (Dimensions & Upload Rate Limit)', () => {
  it('rejects PNG decompression bombs exceeding MAX_IMAGE_DIMENSION', () => {
    const bomb = Buffer.from(VALID_PNG_BUFFER);
    // Overwrite IHDR width (bytes 16..19) and height (bytes 20..23) to 20000x20000
    bomb.writeUInt32BE(20000, 16);
    bomb.writeUInt32BE(20000, 20);
    assert.equal(isValidImageStructure(bomb, 'image/png'), false);
    assert.equal(isValidImageStructure(VALID_PNG_BUFFER, 'image/png'), true);
  });

  it('enforces upload rate limiting with 429 TOO_MANY_REQUESTS', async () => {
    const testConfig = parseEnv({
      ...process.env,
      NODE_ENV: 'test',
      UPLOAD_RATE_LIMIT_MAX: '2',
      JWT_ACCESS_SECRET: 'hardening-rate-limit-secret-minimum-32-chars',
    });
    const app = createApp(testConfig, {
      uploadRateLimiter: createUploadRateLimiter(testConfig),
    });

    // Unauthenticated requests still hit requireAuth first (401); verify limiter directly on express route
    const express = (await import('express')).default;
    const rlApp = express();
    rlApp.post('/up', createUploadRateLimiter(testConfig), (_req, res) => res.status(200).json({ ok: true }));
    assert.equal((await request(rlApp).post('/up')).status, 200);
    assert.equal((await request(rlApp).post('/up')).status, 200);
    const blocked = await request(rlApp).post('/up');
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.error.code, 'TOO_MANY_REQUESTS');
    assert.ok(app);
  });
});

describe(
  'Hardening Integration & Full E2E Regression Tests (Isolated Neon TEST_DATABASE_URL)',
  { skip: !testDbUrl },
  () => {
    let pool;
    let app;
    let mockMedia;
    const createdEmails = [];
    const createdQueuePublicIds = [];

    function uniqueEmail(prefix) {
      const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@stylevault.test`;
      createdEmails.push(email);
      return email;
    }

    async function registerAndAgent(prefix) {
      const agent = request.agent(app);
      const email = uniqueEmail(prefix);
      const res = await agent.post('/api/v1/auth/register').send({
        name: `${prefix} User`,
        email,
        password: 'HardeningPassphrase123!',
      });
      assert.equal(res.status, 201);
      return { agent, email, user: res.body.data.user };
    }

    before(async () => {
      assert.notEqual(
        normalizeEndpoint(testDbUrl),
        normalizeEndpoint(env.databaseUrl),
        'TEST_DATABASE_URL must point to an isolated Neon branch.'
      );

      pool = createPool(testDbUrl, { max: 6 });
      await runMigrations(pool);
      const statuses = await getMigrationStatus(pool);
      assert.ok(statuses.every((s) => s.status === 'applied'));

      mockMedia = createMockMediaService();
      const testConfig = parseEnv({
        ...process.env,
        NODE_ENV: 'test',
        DATABASE_URL: testDbUrl,
        JWT_ACCESS_SECRET: 'hardening-test-access-secret-minimum-32-chars',
        JWT_REFRESH_SECRET: 'hardening-test-refresh-secret-minimum-32-chars',
        AUTH_RATE_LIMIT_MAX: '200',
        UPLOAD_RATE_LIMIT_MAX: '200',
      });

      app = createApp(testConfig, {
        dbPool: pool,
        authRateLimiter: createAuthRateLimiter(testConfig),
        uploadRateLimiter: createUploadRateLimiter(testConfig),
        mediaService: mockMedia,
      });
    });

    after(async () => {
      if (pool) {
        if (createdEmails.length > 0) {
          await pool.query('DELETE FROM users WHERE email = ANY($1::text[])', [createdEmails]);
        }
        if (createdQueuePublicIds.length > 0) {
          await pool.query('DELETE FROM media_cleanup_queue WHERE public_id = ANY($1::text[])', [
            createdQueuePublicIds,
          ]);
        }
        await pool.end();
      }
    });

    it('handles concurrent image replacements without deleting the currently active asset', async () => {
      const { agent } = await registerAndAgent('concImg');

      const created = await agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'v0.png', contentType: 'image/png' })
        .field('name', 'Concurrent Jacket')
        .field('category', 'outerwear')
        .field('color', 'black')
        .field('fit', 'regular');
      assert.equal(created.status, 201);
      const itemId = created.body.data.id;

      const [r1, r2] = await Promise.all([
        agent
          .patch(`/api/v1/clothing/${itemId}`)
          .attach('image', VALID_PNG_BUFFER, { filename: 'v1.png', contentType: 'image/png' }),
        agent
          .patch(`/api/v1/clothing/${itemId}`)
          .attach('image', VALID_PNG_BUFFER, { filename: 'v2.png', contentType: 'image/png' }),
      ]);
      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);

      const { rows: [dbItem] } = await pool.query(
        'SELECT image_public_id FROM clothing_items WHERE id = $1',
        [itemId]
      );
      // Active image in DB must NOT be in deleted list
      assert.equal(mockMedia.deleted.includes(dbItem.image_public_id), false);
    });

    it('serializes concurrent image replacement + deletion with zero orphaned assets', async () => {
      const { agent } = await registerAndAgent('concDel');

      const created = await agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'init.png', contentType: 'image/png' })
        .field('name', 'Race Item')
        .field('category', 'tops')
        .field('color', 'white')
        .field('fit', 'slim');
      assert.equal(created.status, 201);
      const itemId = created.body.data.id;

      const uploadedBefore = mockMedia.uploaded.length;
      const deletedBefore = mockMedia.deleted.length;

      const [patchRes, delRes] = await Promise.all([
        agent
          .patch(`/api/v1/clothing/${itemId}`)
          .attach('image', VALID_PNG_BUFFER, { filename: 'rep.png', contentType: 'image/png' }),
        agent.delete(`/api/v1/clothing/${itemId}`),
      ]);

      assert.equal(delRes.status, 200);
      assert.ok(patchRes.status === 200 || patchRes.status === 404);

      const newUploads = mockMedia.uploaded.length - uploadedBefore;
      const newDeletes = mockMedia.deleted.length - deletedBefore;
      // Original asset + any new upload must all be deleted
      assert.equal(newDeletes, 1 + newUploads);
    });

    it('prevents concurrent cleanup workers from duplicating work, skips active assets, and schedules backoff', async () => {
      const { agent } = await registerAndAgent('workerTest');

      const activeItem = await agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'active.png', contentType: 'image/png' })
        .field('name', 'Active Garment')
        .field('category', 'tops')
        .field('color', 'navy')
        .field('fit', 'regular');
      assert.equal(activeItem.status, 201);

      const { rows: [activeRow] } = await pool.query(
        'SELECT image_public_id FROM clothing_items WHERE id = $1',
        [activeItem.body.data.id]
      );

      const orphan1 = `stylevault/orphan/${crypto.randomUUID()}`;
      const orphan2 = `stylevault/orphan/${crypto.randomUUID()}`;
      const failOrphan = `stylevault/orphan/${crypto.randomUUID()}`;
      createdQueuePublicIds.push(activeRow.image_public_id, orphan1, orphan2, failOrphan);

      await enqueueMediaCleanup({ publicId: activeRow.image_public_id, reason: 'replace_old_image' }, pool);
      await enqueueMediaCleanup({ publicId: orphan1, reason: 'item_deleted' }, pool);
      await enqueueMediaCleanup({ publicId: orphan2, reason: 'item_deleted' }, pool);

      // Run two concurrent workers simultaneously
      const deletedBefore = mockMedia.deleted.length;
      const [w1, w2] = await Promise.all([
        retryPendingMediaCleanups({ limit: 10 }, { pool, mediaService: mockMedia }),
        retryPendingMediaCleanups({ limit: 10 }, { pool, mediaService: mockMedia }),
      ]);

      assert.equal(w1.skippedActive + w2.skippedActive, 1);
      assert.equal(w1.resolved + w2.resolved, 2);
      // Active asset must NEVER be deleted
      assert.equal(mockMedia.deleted.includes(activeRow.image_public_id), false);
      // Each orphan deleted exactly once
      const newlyDeleted = mockMedia.deleted.slice(deletedBefore);
      assert.equal(newlyDeleted.filter((id) => id === orphan1).length, 1);
      assert.equal(newlyDeleted.filter((id) => id === orphan2).length, 1);

      // Failure schedules backoff so immediate retry skips it
      await enqueueMediaCleanup({ publicId: failOrphan, reason: 'item_deleted' }, pool);
      mockMedia.setFailNextDelete(true);
      const failRun = await retryPendingMediaCleanups({ limit: 10 }, { pool, mediaService: mockMedia });
      assert.equal(failRun.failed, 1);

      const immediateRetry = await retryPendingMediaCleanups({ limit: 10 }, { pool, mediaService: mockMedia });
      assert.equal(immediateRetry.processed, 0);
    });

    it('executes the complete 12-step authenticated user journey end-to-end', async () => {
      // 1. Register & Login
      const { agent, email } = await registerAndAgent('e2e');
      assert.equal((await agent.post('/api/v1/auth/logout')).status, 200);
      assert.equal(
        (await agent.post('/api/v1/auth/login').send({ email, password: 'HardeningPassphrase123!' })).status,
        200
      );

      // 2. Retrieve & update profile
      assert.equal((await agent.get('/api/v1/auth/me')).status, 200);
      const profPatch = await agent.patch('/api/v1/users/me').send({ name: 'E2E Updated Name' });
      assert.equal(profPatch.status, 200);
      assert.equal(profPatch.body.data.user.name, 'E2E Updated Name');

      // 3 & 4. Upload clothing with tags & favourites
      const c1 = await agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'e2e1.png', contentType: 'image/png' })
        .field('name', 'E2E Linen Shirt')
        .field('category', 'tops')
        .field('color', 'ivory')
        .field('fit', 'relaxed')
        .field('isFavourite', 'true')
        .field('tags', 'Minimal, Summer');
      assert.equal(c1.status, 201);

      // 5. Search & filter wardrobe
      const searchRes = await agent.get('/api/v1/clothing?search=linen&favourite=true&tag=minimal');
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.body.data.length, 1);

      // 6. Create & update outfit canvas
      const o1 = await agent.post('/api/v1/outfits').send({
        name: 'E2E Look',
        occasion: 'casual',
        items: [{ clothingItemId: c1.body.data.id, posX: 15.5, posY: 20.0, widthPct: 30.0, zIndex: 1 }],
      });
      assert.equal(o1.status, 201);
      assert.equal(
        (
          await agent.patch(`/api/v1/outfits/${o1.body.data.id}`).send({
            items: [{ clothingItemId: c1.body.data.id, posX: 25.0, posY: 25.0, widthPct: 35.0, zIndex: 2 }],
          })
        ).status,
        200
      );

      // 7. Retrieve saved outfits (Lookbook)
      assert.equal((await agent.get('/api/v1/outfits?occasion=casual')).body.data.length, 1);

      // 8. Load dashboard statistics
      const dash = await agent.get('/api/v1/dashboard');
      assert.equal(dash.status, 200);
      assert.equal(dash.body.data.stats.totalClothingItems, 1);
      assert.equal(dash.body.data.stats.totalOutfits, 1);

      // 9. Replace clothing image
      assert.equal(
        (
          await agent
            .patch(`/api/v1/clothing/${c1.body.data.id}`)
            .attach('image', VALID_PNG_BUFFER, { filename: 'e2e2.png', contentType: 'image/png' })
        ).status,
        200
      );

      // 10 & 11. Delete outfit and clothing
      assert.equal((await agent.delete(`/api/v1/outfits/${o1.body.data.id}`)).status, 200);
      assert.equal((await agent.delete(`/api/v1/clothing/${c1.body.data.id}`)).status, 200);

      // 12. Logout & verify session revocation
      assert.equal((await agent.post('/api/v1/auth/logout')).status, 200);
      assert.equal((await agent.get('/api/v1/auth/me')).status, 401);
      assert.equal((await agent.get('/api/v1/dashboard')).status, 401);
    });
  }
);
