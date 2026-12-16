import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool, withTransaction } from '../src/config/db.js';
import { env, parseEnv } from '../src/config/env.js';
import { getMigrationStatus, runMigrations } from '../src/db/migrate.js';
import { createAuthRateLimiter } from '../src/middleware/rateLimit.js';
import {
  attachTagToClothingForUser,
  createOrGetTagForUser,
  listTagsForUser,
} from '../src/repositories/tag.repo.js';
import { normalizeTagNames } from '../src/services/tag.service.js';
import {
  createClothingSchema,
  listClothingSchema,
} from '../src/validators/clothing.validator.js';

const testDbUrl = env.testDatabaseUrl;
const normalizeEndpoint = (u) => new URL(u).hostname.toLowerCase().replace('-pooler.', '.');

const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

function createMockMediaService() {
  return {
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
    async deleteGarmentImage() {
      return { result: 'ok' };
    },
  };
}

describe('Wardrobe Organization Unit Tests (Tags, Search & Filter Validation)', () => {
  it('normalizes, deduplicates, and sorts tag names', () => {
    const result = normalizeTagNames(['  Minimal  ', 'minimal', 'Daily Rotation', '', '   ', 'Archive']);
    assert.deepEqual(result, ['archive', 'daily rotation', 'minimal']);
  });

  it('rejects >15 tags, >50 char tags, and invalid query parameters', () => {
    const tooManyTags = createClothingSchema.body.safeParse({
      name: 'Shirt',
      category: 'tops',
      color: 'white',
      fit: 'regular',
      tags: Array.from({ length: 16 }, (_, i) => `tag-${i}`),
    });
    assert.equal(tooManyTags.success, false);

    const tooLongTag = createClothingSchema.body.safeParse({
      name: 'Shirt',
      category: 'tops',
      color: 'white',
      fit: 'regular',
      tags: ['a'.repeat(51)],
    });
    assert.equal(tooLongTag.success, false);

    assert.equal(listClothingSchema.query.safeParse({ sort: 'most_worn' }).success, false);
    assert.equal(listClothingSchema.query.safeParse({ category: 'invalid' }).success, false);
    assert.equal(listClothingSchema.query.safeParse({ favourite: 'maybe' }).success, false);
    assert.equal(listClothingSchema.query.safeParse({ limit: '100' }).success, false);
    assert.equal(listClothingSchema.query.safeParse({ userId: 'hack' }).success, false);
  });
});

describe(
  'Wardrobe Organization Integration Tests (Isolated Neon TEST_DATABASE_URL)',
  { skip: !testDbUrl },
  () => {
    let pool;
    let app;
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
        password: 'WardrobePassphrase123!',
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

      const testConfig = parseEnv({
        ...process.env,
        NODE_ENV: 'test',
        DATABASE_URL: testDbUrl,
        JWT_ACCESS_SECRET: 'wardrobe-test-access-secret-minimum-32-chars-ok',
        JWT_REFRESH_SECRET: 'wardrobe-test-refresh-secret-minimum-32-chars-ok',
        AUTH_RATE_LIMIT_MAX: '200',
      });

      app = createApp(testConfig, {
        dbPool: pool,
        authRateLimiter: createAuthRateLimiter({ max: 200, windowMs: 60_000 }),
        mediaService: createMockMediaService(),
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

    it('handles concurrent duplicate tag creation, cross-user tag rejection, and transaction rollback', async () => {
      const { user: userA } = await registerAndAgent('tagA');
      const { user: userB, agent: agentB } = await registerAndAgent('tagB');

      // Concurrent duplicate tag creation for User A
      const [t1, t2, t3] = await Promise.all([
        createOrGetTagForUser(userA.id, '  Minimal ', pool),
        createOrGetTagForUser(userA.id, 'minimal', pool),
        createOrGetTagForUser(userA.id, 'MINIMAL', pool),
      ]);
      assert.equal(t1.id, t2.id);
      assert.equal(t2.id, t3.id);

      const userATags = await listTagsForUser(userA.id, pool);
      assert.equal(userATags.length, 1);
      assert.equal(userATags[0].name, 'minimal');

      // Create clothing item for User B
      const itemB = await agentB
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'b.png', contentType: 'image/png' })
        .field('name', 'User B Coat')
        .field('category', 'outerwear')
        .field('color', 'black')
        .field('fit', 'tailored');
      assert.equal(itemB.status, 201);

      // Cross-user tag attachment is rejected by composite FK
      await assert.rejects(
        () => attachTagToClothingForUser(itemB.body.data.id, t1.id, userB.id, pool),
        (err) => err.code === '23503'
      );

      // Transaction rollback during tag creation leaves no orphan tag
      await assert.rejects(
        () =>
          withTransaction(async (client) => {
            await createOrGetTagForUser(userA.id, 'rolled-back-tag', client);
            throw new Error('Abort transaction');
          }, pool),
        (err) => err.statusCode === 500
      );
      const afterRollback = await listTagsForUser(userA.id, pool);
      assert.equal(afterRollback.some((t) => t.name === 'rolled-back-tag'), false);
    });

    it('supports tags, favourites, search (including wildcards), combined filters, sorting, and pagination with cross-user isolation', async () => {
      const { agent: agentA } = await registerAndAgent('orgA');
      const { agent: agentB } = await registerAndAgent('orgB');

      // Create 3 distinct items for User A
      const item1 = await agentA
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: '1.png', contentType: 'image/png' })
        .field('name', 'Alpha Ivory Tee')
        .field('category', 'tops')
        .field('color', 'ivory')
        .field('fit', 'regular')
        .field('brand', 'Archive Atelier')
        .field('gender', 'unisex')
        .field('season', 'spring_summer')
        .field('isFavourite', 'true')
        .field('tags', 'Minimal, Daily Rotation, minimal');
      assert.equal(item1.status, 201);
      assert.deepEqual(item1.body.data.tags, ['daily rotation', 'minimal']);

      const item2 = await agentA
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: '2.png', contentType: 'image/png' })
        .field('name', 'Beta Wool Coat')
        .field('category', 'outerwear')
        .field('color', 'charcoal')
        .field('fit', 'tailored')
        .field('brand', 'Nordic Studio')
        .field('gender', 'womens')
        .field('season', 'autumn_winter')
        .field('isFavourite', 'false')
        .field('notes', '100% virgin wool')
        .field('tags', JSON.stringify(['minimal', 'winter-layer']));
      assert.equal(item2.status, 201);

      const item3 = await agentA
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: '3.png', contentType: 'image/png' })
        .field('name', 'Gamma Linen Trousers')
        .field('category', 'bottoms')
        .field('color', 'sand')
        .field('fit', 'relaxed')
        .field('brand', 'Archive Atelier')
        .field('gender', 'mens')
        .field('season', 'all_season')
        .field('isFavourite', 'false')
        .field('tags', 'summer, minimal');
      assert.equal(item3.status, 201);

      // User B creates an item with same brand & tag to verify cross-user isolation
      await agentB
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'b.png', contentType: 'image/png' })
        .field('name', 'User B Ivory Tee')
        .field('category', 'tops')
        .field('color', 'ivory')
        .field('fit', 'regular')
        .field('brand', 'Archive Atelier')
        .field('isFavourite', 'true')
        .field('tags', 'minimal');

      // Search by tag does not duplicate items and is scoped to User A
      const tagSearch = await agentA.get('/api/v1/clothing?search=minimal&sort=name_asc');
      assert.equal(tagSearch.status, 200);
      assert.equal(tagSearch.body.data.length, 3);
      assert.deepEqual(
        tagSearch.body.data.map((i) => i.name),
        ['Alpha Ivory Tee', 'Beta Wool Coat', 'Gamma Linen Trousers']
      );

      // Wildcard escaping: '%' matches literal '100%' in notes, not all items
      const percentSearch = await agentA.get('/api/v1/clothing?search=100%25');
      assert.equal(percentSearch.status, 200);
      assert.equal(percentSearch.body.data.length, 1);
      assert.equal(percentSearch.body.data[0].name, 'Beta Wool Coat');

      // SQL injection payload in search returns empty results safely
      const sqliSearch = await agentA.get("/api/v1/clothing?search=' OR 1=1 --");
      assert.equal(sqliSearch.status, 200);
      assert.equal(sqliSearch.body.data.length, 0);
      assert.deepEqual(sqliSearch.body.meta, { page: 1, limit: 12, total: 0, totalPages: 0 });

      // Combined filters: category + brand search + favourite + gender + tag
      const combined = await agentA.get(
        '/api/v1/clothing?category=tops&favourite=true&gender=unisex&season=spring_summer&tag=MINIMAL&search=atelier'
      );
      assert.equal(combined.status, 200);
      assert.equal(combined.body.data.length, 1);
      assert.equal(combined.body.data[0].id, item1.body.data.id);

      // Sorting oldest vs newest + pagination
      const oldestPage1 = await agentA.get('/api/v1/clothing?sort=oldest&page=1&limit=2');
      assert.equal(oldestPage1.status, 200);
      assert.equal(oldestPage1.body.data.length, 2);
      assert.equal(oldestPage1.body.data[0].name, 'Alpha Ivory Tee');
      assert.deepEqual(oldestPage1.body.meta, { page: 1, limit: 2, total: 3, totalPages: 2 });

      // Update favourite + clear tags via PATCH
      const unfav = await agentA.patch(`/api/v1/clothing/${item1.body.data.id}`).send({
        isFavourite: false,
        tags: [],
      });
      assert.equal(unfav.status, 200);
      assert.equal(unfav.body.data.isFavourite, false);
      assert.deepEqual(unfav.body.data.tags, []);

      // Favourite filter now returns 0 items for User A
      const favFilter = await agentA.get('/api/v1/clothing?favourite=true');
      assert.equal(favFilter.status, 200);
      assert.equal(favFilter.body.data.length, 0);
      assert.equal(favFilter.body.meta.total, 0);

      // Invalid query params return 400
      assert.equal((await agentA.get('/api/v1/clothing?sort=most_worn')).status, 400);
      assert.equal((await agentA.get('/api/v1/clothing?page=0')).status, 400);
      assert.equal((await agentA.get('/api/v1/clothing?unknown=1')).status, 400);
    });
  }
);
