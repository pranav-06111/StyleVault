import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/config/db.js';
import { env, parseEnv } from '../src/config/env.js';
import { getMigrationStatus, runMigrations } from '../src/db/migrate.js';
import { createAuthRateLimiter } from '../src/middleware/rateLimit.js';
import { createOutfitForUser, setOutfitItemsForUser } from '../src/repositories/outfit.repo.js';
import {
  createClothing,
  retryPendingMediaCleanups,
  updateClothing,
} from '../src/services/clothing.service.js';
import { AppError } from '../src/utils/AppError.js';
import {
  createClothingSchema,
  updateClothingSchema,
} from '../src/validators/clothing.validator.js';

const testDbUrl = env.testDatabaseUrl;
const normalizeEndpoint = (u) => new URL(u).hostname.toLowerCase().replace('-pooler.', '.');

// Minimal valid 1x1 PNG binary buffer
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

function createMockMediaService() {
  const uploaded = [];
  const deleted = [];
  let failNextUpload = false;
  let failNextDelete = false;

  return {
    uploaded,
    deleted,
    setFailNextUpload(val) {
      failNextUpload = val;
    },
    setFailNextDelete(val) {
      failNextDelete = val;
    },
    async uploadGarmentImage({ buffer, userId }) {
      if (failNextUpload) {
        failNextUpload = false;
        throw new AppError(502, 'MEDIA_UPLOAD_FAILED', 'Failed to upload image to media storage.');
      }
      const publicId = `stylevault/users/${userId}/${crypto.randomUUID()}`;
      uploaded.push({ publicId, bytes: buffer.length });
      return {
        publicId,
        width: 1,
        height: 1,
        format: 'png',
        bytes: buffer.length,
      };
    },
    getSignedImageUrl(publicId) {
      if (!publicId) return null;
      const expiresAt = Math.floor(Date.now() / 1000) + 900;
      return `https://api.cloudinary.com/v1_1/demo/image/download?public_id=${encodeURIComponent(publicId)}&type=authenticated&expires_at=${expiresAt}&signature=mock-sig`;
    },
    async deleteGarmentImage(publicId) {
      if (failNextDelete) {
        failNextDelete = false;
        throw new AppError(502, 'MEDIA_DELETE_FAILED', 'Failed to delete image from media storage.');
      }
      deleted.push(publicId);
      return { result: 'ok' };
    },
  };
}

describe('Clothing Validation & Compensation Unit Tests', () => {
  it('rejects mass-assignment fields and missing required fields in createClothingSchema', () => {
    const missing = createClothingSchema.body.safeParse({ name: 'Tee' });
    assert.equal(missing.success, false);

    const massAssign = createClothingSchema.body.safeParse({
      name: 'Ivory Tee',
      category: 'tops',
      color: 'ivory',
      fit: 'regular',
      userId: '00000000-0000-0000-0000-000000000001',
      imagePublicId: 'hacked/id',
    });
    assert.equal(massAssign.success, false);
  });

  it('rejects unknown fields in updateClothingSchema', () => {
    const res = updateClothingSchema.body.safeParse({
      name: 'Updated Tee',
      user_id: '00000000-0000-0000-0000-000000000001',
    });
    assert.equal(res.success, false);
  });

  it('compensates by deleting uploaded Cloudinary asset when DB insert fails', async () => {
    const mockMedia = createMockMediaService();
    const failingPool = {
      async query() {
        throw new Error('Simulated DB insert failure');
      },
    };

    await assert.rejects(
      () =>
        createClothing(
          {
            userId: '00000000-0000-0000-0000-000000000001',
            metadata: {
              name: 'Wool Coat',
              category: 'outerwear',
              color: 'charcoal',
              fit: 'tailored',
              season: 'autumn_winter',
              isFavourite: false,
            },
            file: { buffer: VALID_PNG_BUFFER },
          },
          { pool: failingPool, mediaService: mockMedia }
        ),
      (err) => err instanceof AppError && err.statusCode === 500
    );

    assert.equal(mockMedia.uploaded.length, 1);
    assert.equal(mockMedia.deleted.length, 1);
    assert.equal(mockMedia.deleted[0], mockMedia.uploaded[0].publicId);
  });

  it('preserves old image and deletes newly uploaded asset if DB update fails', async () => {
    const mockMedia = createMockMediaService();
    const existingRow = {
      id: '11111111-1111-4111-8111-111111111111',
      user_id: '00000000-0000-0000-0000-000000000001',
      image_public_id: 'stylevault/users/u1/old-img',
    };
    const failingUpdatePool = {
      async query(sql) {
        if (sql.includes('SELECT *')) {
          return { rows: [existingRow] };
        }
        throw new Error('Simulated DB update failure');
      },
      async connect() {
        return {
          async query(sql) {
            if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
              return { rows: [] };
            }
            if (sql.includes('SELECT *')) {
              return { rows: [existingRow] };
            }
            throw new Error('Simulated DB update failure');
          },
          release() {},
        };
      },
    };

    await assert.rejects(
      () =>
        updateClothing(
          {
            userId: existingRow.user_id,
            itemId: existingRow.id,
            updates: { name: 'New Name' },
            file: { buffer: VALID_PNG_BUFFER },
          },
          { pool: failingUpdatePool, mediaService: mockMedia }
        ),
      (err) => err instanceof AppError && err.statusCode === 500
    );

    assert.equal(mockMedia.uploaded.length, 1);
    assert.equal(mockMedia.deleted.length, 1);
    assert.equal(mockMedia.deleted[0], mockMedia.uploaded[0].publicId);
  });
});

describe(
  'Clothing CRUD Integration Tests (Isolated Neon TEST_DATABASE_URL)',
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
      const res = await agent.post('/api/v1/auth/register').send({
        name: `${prefix} User`,
        email: uniqueEmail(prefix),
        password: 'ClothingPassphrase123!',
      });
      assert.equal(res.status, 201);
      return { agent, user: res.body.data.user };
    }

    before(async () => {
      assert.notEqual(
        normalizeEndpoint(testDbUrl),
        normalizeEndpoint(env.databaseUrl),
        'TEST_DATABASE_URL must point to an isolated Neon branch.'
      );

      pool = createPool(testDbUrl, { max: 4 });
      await runMigrations(pool);
      const statuses = await getMigrationStatus(pool);
      assert.ok(statuses.every((s) => s.status === 'applied'));

      mockMedia = createMockMediaService();
      const testConfig = parseEnv({
        ...process.env,
        NODE_ENV: 'test',
        DATABASE_URL: testDbUrl,
        MAX_IMAGE_SIZE_MB: '1',
        JWT_ACCESS_SECRET: 'clothing-test-access-secret-minimum-32-chars-ok',
        JWT_REFRESH_SECRET: 'clothing-test-refresh-secret-minimum-32-chars-ok',
        AUTH_RATE_LIMIT_MAX: '200',
      });

      app = createApp(testConfig, {
        dbPool: pool,
        authRateLimiter: createAuthRateLimiter({ max: 200, windowMs: 60_000 }),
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

    it('rejects unauthenticated requests to all clothing endpoints with 401', async () => {
      const fakeId = '11111111-1111-4111-8111-111111111111';
      assert.equal((await request(app).get('/api/v1/clothing')).status, 401);
      assert.equal((await request(app).post('/api/v1/clothing')).status, 401);
      assert.equal((await request(app).get(`/api/v1/clothing/${fakeId}`)).status, 401);
      assert.equal((await request(app).patch(`/api/v1/clothing/${fakeId}`)).status, 401);
      assert.equal((await request(app).delete(`/api/v1/clothing/${fakeId}`)).status, 401);
    });

    it('validates image requirements (missing, oversized, corrupted, unsupported) and metadata', async () => {
      const { agent } = await registerAndAgent('val');

      // Missing image
      const missingImg = await agent
        .post('/api/v1/clothing')
        .field('name', 'Linen Shirt')
        .field('category', 'tops')
        .field('color', 'white')
        .field('fit', 'regular');
      assert.equal(missingImg.status, 400);
      assert.equal(missingImg.body.error.code, 'VALIDATION_ERROR');

      // Unsupported MIME / spoofed file
      const spoofed = await agent
        .post('/api/v1/clothing')
        .attach('image', Buffer.from('<svg></svg>'), {
          filename: 'bad.jpg',
          contentType: 'image/jpeg',
        })
        .field('name', 'Linen Shirt')
        .field('category', 'tops')
        .field('color', 'white')
        .field('fit', 'regular');
      assert.equal(spoofed.status, 400);
      assert.equal(spoofed.body.error.code, 'INVALID_FILE_TYPE');

      // Corrupted PNG
      const corrupted = await agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER.subarray(0, 20), {
          filename: 'broken.png',
          contentType: 'image/png',
        })
        .field('name', 'Linen Shirt')
        .field('category', 'tops')
        .field('color', 'white')
        .field('fit', 'regular');
      assert.equal(corrupted.status, 400);
      assert.equal(corrupted.body.error.code, 'CORRUPTED_IMAGE');

      // Oversized image (> 1 MB test config)
      const oversized = await agent
        .post('/api/v1/clothing')
        .attach('image', Buffer.alloc(1048576 + 100, 0), {
          filename: 'big.png',
          contentType: 'image/png',
        })
        .field('name', 'Linen Shirt')
        .field('category', 'tops')
        .field('color', 'white')
        .field('fit', 'regular');
      assert.equal(oversized.status, 413);
      assert.equal(oversized.body.error.code, 'PAYLOAD_TOO_LARGE');

      // Missing required metadata
      const badMeta = await agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'ok.png', contentType: 'image/png' })
        .field('name', 'Incomplete');
      assert.equal(badMeta.status, 400);
      assert.equal(badMeta.body.error.code, 'VALIDATION_ERROR');
    });

    it('creates, lists with pagination, fetches, updates metadata + image, and deletes clothing item', async () => {
      const { agent } = await registerAndAgent('crud');

      // Create 2 items for pagination testing
      const create1 = await agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'tee.png', contentType: 'image/png' })
        .field('name', 'Ivory Cotton Tee')
        .field('category', 'tops')
        .field('color', 'ivory')
        .field('fit', 'regular')
        .field('brand', 'Archive Atelier')
        .field('gender', 'unisex')
        .field('season', 'all_season')
        .field('isFavourite', 'true')
        .field('notes', "Everyday staple'; DROP TABLE clothing_items; --");

      assert.equal(create1.status, 201);
      assert.equal(create1.body.success, true);
      assert.equal(create1.body.data.name, 'Ivory Cotton Tee');
      assert.equal(create1.body.data.isFavourite, true);
      assert.equal(create1.body.data.user_id, undefined);
      assert.equal(create1.body.data.image_public_id, undefined);
      assert.ok(create1.body.data.imageUrl.startsWith('https://'));
      assert.ok(create1.body.data.imageUrl.includes('expires_at='));

      const create2 = await agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'coat.png', contentType: 'image/png' })
        .field('name', 'Charcoal Wool Coat')
        .field('category', 'outerwear')
        .field('color', 'charcoal')
        .field('fit', 'tailored');
      assert.equal(create2.status, 201);

      // List page 1, limit 1
      const listRes = await agent.get('/api/v1/clothing?page=1&limit=1');
      assert.equal(listRes.status, 200);
      assert.equal(listRes.body.data.length, 1);
      assert.deepEqual(listRes.body.meta, {
        page: 1,
        limit: 1,
        total: 2,
        totalPages: 2,
      });

      const itemId = create1.body.data.id;

      // Get by ID
      const getRes = await agent.get(`/api/v1/clothing/${itemId}`);
      assert.equal(getRes.status, 200);
      assert.equal(getRes.body.data.id, itemId);

      // Invalid UUID param -> 400
      const badUuidRes = await agent.get("/api/v1/clothing/123' OR '1'='1");
      assert.equal(badUuidRes.status, 400);
      assert.equal(badUuidRes.body.error.code, 'VALIDATION_ERROR');

      // Empty PATCH -> 400
      const emptyPatch = await agent.patch(`/api/v1/clothing/${itemId}`).send({});
      assert.equal(emptyPatch.status, 400);

      // Metadata-only PATCH (clearing brand)
      const patchMeta = await agent.patch(`/api/v1/clothing/${itemId}`).send({
        name: 'Updated Ivory Tee',
        brand: '',
        isFavourite: false,
      });
      assert.equal(patchMeta.status, 200);
      assert.equal(patchMeta.body.data.name, 'Updated Ivory Tee');
      assert.equal(patchMeta.body.data.brand, null);
      assert.equal(patchMeta.body.data.isFavourite, false);
      assert.equal(patchMeta.body.data.imageUrl.split('&expires_at=')[0], create1.body.data.imageUrl.split('&expires_at=')[0]);

      // Image replacement PATCH
      const deletedCountBefore = mockMedia.deleted.length;
      const patchImg = await agent
        .patch(`/api/v1/clothing/${itemId}`)
        .attach('image', VALID_PNG_BUFFER, { filename: 'tee-v2.png', contentType: 'image/png' });
      assert.equal(patchImg.status, 200);
      assert.notEqual(
        patchImg.body.data.imageUrl.split('&expires_at=')[0],
        create1.body.data.imageUrl.split('&expires_at=')[0]
      );
      assert.equal(mockMedia.deleted.length, deletedCountBefore + 1);

      // Delete both items
      const del1 = await agent.delete(`/api/v1/clothing/${itemId}`);
      assert.equal(del1.status, 200);
      assert.equal(del1.body.data.message, 'Clothing item deleted.');

      const del2 = await agent.delete(`/api/v1/clothing/${create2.body.data.id}`);
      assert.equal(del2.status, 200);

      // Confirm deleted item returns 404
      assert.equal((await agent.get(`/api/v1/clothing/${itemId}`)).status, 404);
    });

    it('enforces cross-user ownership (returns 404) and handles Cloudinary upload failure', async () => {
      const { agent: agentA } = await registerAndAgent('ownerA');
      const { agent: agentB } = await registerAndAgent('ownerB');

      const created = await agentA
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'a.png', contentType: 'image/png' })
        .field('name', 'Private Jacket')
        .field('category', 'outerwear')
        .field('color', 'black')
        .field('fit', 'oversized');
      assert.equal(created.status, 201);
      const itemId = created.body.data.id;

      // User B cannot read, update, or delete User A's item
      assert.equal((await agentB.get(`/api/v1/clothing/${itemId}`)).status, 404);
      const uploadedBefore = mockMedia.uploaded.length;
      const bPatch = await agentB
        .patch(`/api/v1/clothing/${itemId}`)
        .attach('image', VALID_PNG_BUFFER, { filename: 'hack.png', contentType: 'image/png' })
        .field('name', 'Stolen');
      assert.equal(bPatch.status, 404);
      assert.equal(mockMedia.uploaded.length, uploadedBefore);
      assert.equal((await agentB.delete(`/api/v1/clothing/${itemId}`)).status, 404);

      // Cloudinary upload failure returns 502 and leaves no DB record
      mockMedia.setFailNextUpload(true);
      const failedUpload = await agentA
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'fail.png', contentType: 'image/png' })
        .field('name', 'Failed Upload Item')
        .field('category', 'tops')
        .field('color', 'gray')
        .field('fit', 'regular');
      assert.equal(failedUpload.status, 502);
      assert.equal(failedUpload.body.error.code, 'MEDIA_UPLOAD_FAILED');

      const listA = await agentA.get('/api/v1/clothing');
      assert.equal(listA.body.meta.total, 1);
    });

    it('blocks deletion with 409 CONFLICT when item is used in an outfit, and queues + retries failed Cloudinary cleanup', async () => {
      const { agent, user } = await registerAndAgent('outfitDel');

      const created = await agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'pants.png', contentType: 'image/png' })
        .field('name', 'Pleated Trousers')
        .field('category', 'bottoms')
        .field('color', 'navy')
        .field('fit', 'tailored');
      assert.equal(created.status, 201);
      const itemId = created.body.data.id;

      // Create an outfit referencing this clothing item
      const outfit = await createOutfitForUser(
        { userId: user.id, name: 'Work Look', occasion: 'work' },
        pool
      );
      await setOutfitItemsForUser(
        outfit.id,
        user.id,
        [{ clothingItemId: itemId, posX: 10, posY: 20, widthPct: 30, zIndex: 1 }],
        pool
      );

      // Conservative 409 conflict when referenced by an outfit
      const blockedDel = await agent.delete(`/api/v1/clothing/${itemId}`);
      assert.equal(blockedDel.status, 409);
      assert.equal(blockedDel.body.error.code, 'CLOTHING_IN_USE');

      // Remove outfit reference, then test Cloudinary delete failure + queue recovery
      await pool.query('DELETE FROM outfits WHERE id = $1', [outfit.id]);

      const { rows: [rowBefore] } = await pool.query(
        'SELECT image_public_id FROM clothing_items WHERE id = $1',
        [itemId]
      );
      createdQueuePublicIds.push(rowBefore.image_public_id);

      mockMedia.setFailNextDelete(true);
      const delRes = await agent.delete(`/api/v1/clothing/${itemId}`);
      assert.equal(delRes.status, 200);

      // Orphaned asset must be queued in media_cleanup_queue
      const { rows: queueRows } = await pool.query(
        'SELECT * FROM media_cleanup_queue WHERE public_id = $1 AND resolved_at IS NULL',
        [rowBefore.image_public_id]
      );
      assert.equal(queueRows.length, 1);
      assert.equal(queueRows[0].reason, 'item_deleted');

      // Retry resolves the pending cleanup
      const retryResult = await retryPendingMediaCleanups({ limit: 10 }, { pool, mediaService: mockMedia });
      assert.ok(retryResult.resolved >= 1);

      const { rows: remainingQueue } = await pool.query(
        'SELECT * FROM media_cleanup_queue WHERE public_id = $1 AND resolved_at IS NULL',
        [rowBefore.image_public_id]
      );
      assert.equal(remainingQueue.length, 0);
    });
  }
);
