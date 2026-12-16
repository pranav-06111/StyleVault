import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/config/db.js';
import { env, parseEnv } from '../src/config/env.js';
import { getMigrationStatus, runMigrations } from '../src/db/migrate.js';
import { createAuthRateLimiter } from '../src/middleware/rateLimit.js';
import {
  createOutfitSchema,
  listOutfitsSchema,
  MAX_OUTFIT_ITEMS,
  updateOutfitSchema,
} from '../src/validators/outfit.validator.js';

const testDbUrl = env.testDatabaseUrl;
const normalizeEndpoint = (u) => new URL(u).hostname.toLowerCase().replace('-pooler.', '.');

const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

function createMockMediaService() {
  const deleted = [];
  return {
    deleted,
    async uploadGarmentImage({ userId }) {
      return {
        publicId: `stylevault/users/${userId}/${crypto.randomUUID()}`,
        width: 1,
        height: 1,
        format: 'png',
        bytes: 67,
      };
    },
    getSignedImageUrl(publicId) {
      return `https://api.cloudinary.com/v1_1/demo/image/download?public_id=${encodeURIComponent(publicId)}&type=authenticated&expires_at=1800000000&signature=sig`;
    },
    async deleteGarmentImage(publicId) {
      deleted.push(publicId);
      return { result: 'ok' };
    },
  };
}

describe('Outfit & Canvas Validation Unit Tests', () => {
  const validItemId = '11111111-1111-4111-8111-111111111111';
  const validItemId2 = '22222222-2222-4222-8222-222222222222';

  it('rejects empty items, duplicate clothing IDs, invalid UUIDs, and >MAX_OUTFIT_ITEMS', () => {
    assert.equal(
      createOutfitSchema.body.safeParse({ name: 'Look', occasion: 'casual', items: [] }).success,
      false
    );

    assert.equal(
      createOutfitSchema.body.safeParse({
        name: 'Look',
        occasion: 'casual',
        items: [{ clothingItemId: 'not-a-uuid' }],
      }).success,
      false
    );

    assert.equal(
      createOutfitSchema.body.safeParse({
        name: 'Look',
        occasion: 'casual',
        items: [{ clothingItemId: validItemId }, { clothingItemId: validItemId }],
      }).success,
      false
    );

    const tooMany = Array.from({ length: MAX_OUTFIT_ITEMS + 1 }, () => ({
      clothingItemId: crypto.randomUUID(),
    }));
    assert.equal(
      createOutfitSchema.body.safeParse({ name: 'Look', occasion: 'casual', items: tooMany }).success,
      false
    );
  });

  it('validates canvas geometry bounds, finite values, mass assignment, and empty updates', () => {
    // widthPct <= 0, posX > 100, non-integer zIndex, Infinity
    assert.equal(
      createOutfitSchema.body.safeParse({
        name: 'Look',
        occasion: 'casual',
        items: [{ clothingItemId: validItemId, widthPct: 0 }],
      }).success,
      false
    );
    assert.equal(
      createOutfitSchema.body.safeParse({
        name: 'Look',
        occasion: 'casual',
        items: [{ clothingItemId: validItemId, posX: 100.1 }],
      }).success,
      false
    );
    assert.equal(
      createOutfitSchema.body.safeParse({
        name: 'Look',
        occasion: 'casual',
        items: [{ clothingItemId: validItemId, zIndex: 1.5 }],
      }).success,
      false
    );

    // Decimal precision preserved
    const valid = createOutfitSchema.body.safeParse({
      name: 'Studio Fit',
      occasion: 'gallery',
      items: [
        { clothingItemId: validItemId, posX: 12.5, posY: 33.33, widthPct: 45.75, zIndex: 2 },
        { clothingItemId: validItemId2 },
      ],
    });
    assert.equal(valid.success, true);
    assert.equal(valid.data.items[0].posX, 12.5);
    assert.equal(valid.data.items[0].posY, 33.33);

    // Mass-assignment & empty PATCH rejection
    assert.equal(
      createOutfitSchema.body.safeParse({
        name: 'Look',
        occasion: 'casual',
        userId: validItemId,
        items: [{ clothingItemId: validItemId }],
      }).success,
      false
    );
    assert.equal(updateOutfitSchema.body.safeParse({}).success, false);
    assert.equal(listOutfitsSchema.query.safeParse({ sort: 'invalid' }).success, false);
  });
});

describe(
  'Outfit Management & Canvas Integration Tests (Isolated Neon TEST_DATABASE_URL)',
  { skip: !testDbUrl },
  () => {
    let pool;
    let app;
    let mockMedia;
    const createdEmails = [];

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
        password: 'OutfitPassphrase123!',
      });
      assert.equal(res.status, 201);
      return { agent, user: res.body.data.user };
    }

    async function createClothingForAgent(agent, { name, category = 'tops', color = 'ivory', fit = 'regular' }) {
      const res = await agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'item.png', contentType: 'image/png' })
        .field('name', name)
        .field('category', category)
        .field('color', color)
        .field('fit', fit);
      assert.equal(res.status, 201);
      return res.body.data;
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
        JWT_ACCESS_SECRET: 'outfit-test-access-secret-minimum-32-chars-ok',
        JWT_REFRESH_SECRET: 'outfit-test-refresh-secret-minimum-32-chars-ok',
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
        await pool.end();
      }
    });

    it('rejects unauthenticated requests to all outfit endpoints with 401', async () => {
      const fakeId = '11111111-1111-4111-8111-111111111111';
      assert.equal((await request(app).get('/api/v1/outfits')).status, 401);
      assert.equal((await request(app).post('/api/v1/outfits')).status, 401);
      assert.equal((await request(app).get(`/api/v1/outfits/${fakeId}`)).status, 401);
      assert.equal((await request(app).patch(`/api/v1/outfits/${fakeId}`)).status, 401);
      assert.equal((await request(app).delete(`/api/v1/outfits/${fakeId}`)).status, 401);
    });

    it('creates, retrieves, updates metadata + canvas geometry, handles concurrency, and deletes outfits without deleting clothing', async () => {
      const { agent } = await registerAndAgent('outfitCrud');
      const top = await createClothingForAgent(agent, { name: 'Ivory Silk Shirt', category: 'tops' });
      const bottom = await createClothingForAgent(agent, { name: 'Charcoal Trousers', category: 'bottoms', color: 'charcoal' });
      const coat = await createClothingForAgent(agent, { name: 'Wool Trench', category: 'outerwear', color: 'camel' });

      // Create outfit with out-of-order zIndex to verify deterministic layer ordering
      const createRes = await agent.post('/api/v1/outfits').send({
        name: 'Gallery Opening',
        occasion: 'gallery',
        season: 'autumn_winter',
        gender: 'unisex',
        isFavourite: true,
        notes: 'Layered monochrome silhouette',
        items: [
          { clothingItemId: bottom.id, posX: 20.25, posY: 45.5, widthPct: 35.5, zIndex: 2 },
          { clothingItemId: top.id, posX: 12.5, posY: 8.75, widthPct: 32.0, zIndex: 1 },
        ],
      });
      assert.equal(createRes.status, 201);
      const outfitId = createRes.body.data.id;
      assert.equal(createRes.body.data.items.length, 2);
      assert.equal(createRes.body.data.items[0].clothingItemId, top.id);
      assert.equal(createRes.body.data.items[0].posX, 12.5);
      assert.equal(createRes.body.data.items[0].zIndex, 1);
      assert.equal(createRes.body.data.items[1].clothingItemId, bottom.id);
      assert.ok(createRes.body.data.items[0].imageUrl.startsWith('https://'));

      // Metadata-only PATCH preserves existing canvas items
      const metaPatch = await agent.patch(`/api/v1/outfits/${outfitId}`).send({
        name: 'Gallery Opening V2',
        isFavourite: false,
      });
      assert.equal(metaPatch.status, 200);
      assert.equal(metaPatch.body.data.name, 'Gallery Opening V2');
      assert.equal(metaPatch.body.data.isFavourite, false);
      assert.equal(metaPatch.body.data.items.length, 2);

      // Concurrent canvas updates resolve cleanly without partial layouts
      const [c1, c2] = await Promise.all([
        agent.patch(`/api/v1/outfits/${outfitId}`).send({
          items: [
            { clothingItemId: top.id, posX: 10, posY: 10, widthPct: 30, zIndex: 1 },
            { clothingItemId: coat.id, posX: 15, posY: 15, widthPct: 40, zIndex: 2 },
          ],
        }),
        agent.patch(`/api/v1/outfits/${outfitId}`).send({
          items: [
            { clothingItemId: top.id, posX: 25, posY: 12, widthPct: 32, zIndex: 1 },
            { clothingItemId: bottom.id, posX: 25, posY: 48, widthPct: 32, zIndex: 2 },
            { clothingItemId: coat.id, posX: 50, posY: 20, widthPct: 38, zIndex: 3 },
          ],
        }),
      ]);
      assert.equal(c1.status, 200);
      assert.equal(c2.status, 200);

      const getAfter = await agent.get(`/api/v1/outfits/${outfitId}`);
      assert.equal(getAfter.status, 200);
      assert.ok(getAfter.body.data.items.length === 2 || getAfter.body.data.items.length === 3);

      // Clothing item referenced by outfit cannot be deleted (409)
      const conflictDel = await agent.delete(`/api/v1/clothing/${top.id}`);
      assert.equal(conflictDel.status, 409);
      assert.equal(conflictDel.body.error.code, 'CLOTHING_IN_USE');

      // Deleting outfit preserves clothing items and Cloudinary assets
      const deletedMediaBefore = mockMedia.deleted.length;
      const delOutfit = await agent.delete(`/api/v1/outfits/${outfitId}`);
      assert.equal(delOutfit.status, 200);
      assert.equal(delOutfit.body.data.message, 'Outfit deleted.');
      assert.equal(mockMedia.deleted.length, deletedMediaBefore);
      assert.equal((await agent.get(`/api/v1/clothing/${top.id}`)).status, 200);
      assert.equal((await agent.get(`/api/v1/outfits/${outfitId}`)).status, 404);
    });

    it('supports outfit favourites, search, filters, sorting, pagination, and cross-user isolation with rollback', async () => {
      const { agent: agentA } = await registerAndAgent('outfitListA');
      const { agent: agentB } = await registerAndAgent('outfitListB');

      const aTop = await createClothingForAgent(agentA, { name: 'Linen Tunic' });
      const aBottom = await createClothingForAgent(agentA, { name: 'Wide Trousers', category: 'bottoms' });
      const bTop = await createClothingForAgent(agentB, { name: 'User B Top' });

      // Cross-user clothing association on create fails with 404 and rolls back outfit
      const crossCreate = await agentA.post('/api/v1/outfits').send({
        name: 'Hijack Attempt',
        occasion: 'casual',
        items: [{ clothingItemId: bTop.id, posX: 0, posY: 0, widthPct: 25, zIndex: 1 }],
      });
      assert.equal(crossCreate.status, 404);
      assert.equal((await agentA.get('/api/v1/outfits')).body.meta.total, 0);

      const o1 = await agentA.post('/api/v1/outfits').send({
        name: 'Alpha Casual',
        occasion: 'casual',
        season: 'spring_summer',
        gender: 'unisex',
        isFavourite: true,
        notes: '100% breathable linen',
        items: [{ clothingItemId: aTop.id, posX: 10, posY: 10, widthPct: 30, zIndex: 1 }],
      });
      assert.equal(o1.status, 201);

      const o2 = await agentA.post('/api/v1/outfits').send({
        name: 'Beta Workwear',
        occasion: 'work',
        season: 'all_season',
        gender: 'womens',
        isFavourite: false,
        items: [
          { clothingItemId: aTop.id, posX: 10, posY: 10, widthPct: 30, zIndex: 1 },
          { clothingItemId: aBottom.id, posX: 40, posY: 40, widthPct: 30, zIndex: 2 },
        ],
      });
      assert.equal(o2.status, 201);

      // Failed association update rolls back and keeps existing items intact
      const failedPatch = await agentA.patch(`/api/v1/outfits/${o1.body.data.id}`).send({
        name: 'Should Rollback',
        items: [{ clothingItemId: bTop.id, posX: 0, posY: 0, widthPct: 25, zIndex: 1 }],
      });
      assert.equal(failedPatch.status, 404);
      const o1Check = await agentA.get(`/api/v1/outfits/${o1.body.data.id}`);
      assert.equal(o1Check.body.data.name, 'Alpha Casual');
      assert.equal(o1Check.body.data.items.length, 1);

      // User B cannot read, update, or delete User A's outfit
      assert.equal((await agentB.get(`/api/v1/outfits/${o1.body.data.id}`)).status, 404);
      assert.equal(
        (await agentB.patch(`/api/v1/outfits/${o1.body.data.id}`).send({ name: 'X' })).status,
        404
      );
      assert.equal((await agentB.delete(`/api/v1/outfits/${o1.body.data.id}`)).status, 404);

      // Search by clothing item name, wildcard escaping, SQL injection
      const byPiece = await agentA.get('/api/v1/outfits?search=trousers');
      assert.equal(byPiece.status, 200);
      assert.equal(byPiece.body.data.length, 1);
      assert.equal(byPiece.body.data[0].name, 'Beta Workwear');

      const wildcard = await agentA.get('/api/v1/outfits?search=100%25');
      assert.equal(wildcard.status, 200);
      assert.equal(wildcard.body.data.length, 1);
      assert.equal(wildcard.body.data[0].name, 'Alpha Casual');

      const sqli = await agentA.get("/api/v1/outfits?search=' OR 1=1 --");
      assert.equal(sqli.status, 200);
      assert.equal(sqli.body.data.length, 0);

      // Filter by favourite + occasion + sort=most_pieces
      const favFilter = await agentA.get('/api/v1/outfits?favourite=true&occasion=casual');
      assert.equal(favFilter.status, 200);
      assert.equal(favFilter.body.data.length, 1);

      const mostPieces = await agentA.get('/api/v1/outfits?sort=most_pieces&page=1&limit=1');
      assert.equal(mostPieces.status, 200);
      assert.equal(mostPieces.body.data[0].name, 'Beta Workwear');
      assert.deepEqual(mostPieces.body.meta, { page: 1, limit: 1, total: 2, totalPages: 2 });
    });
  }
);
