import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/config/db.js';
import { env, parseEnv } from '../src/config/env.js';
import { getMigrationStatus, runMigrations } from '../src/db/migrate.js';
import { createAuthRateLimiter } from '../src/middleware/rateLimit.js';
import { DASHBOARD_LIMITS } from '../src/repositories/dashboard.repo.js';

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

describe(
  'Dashboard & Lookbook Integration Tests (Isolated Neon TEST_DATABASE_URL)',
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
        password: 'DashboardPassphrase123!',
      });
      assert.equal(res.status, 201);
      return { agent, user: res.body.data.user };
    }

    async function createClothing(agent, { name, category = 'tops', isFavourite = false, tags = '' }) {
      const req = agent
        .post('/api/v1/clothing')
        .attach('image', VALID_PNG_BUFFER, { filename: 'item.png', contentType: 'image/png' })
        .field('name', name)
        .field('category', category)
        .field('color', 'ivory')
        .field('fit', 'regular')
        .field('isFavourite', String(isFavourite));
      if (tags) {
        req.field('tags', tags);
      }
      const res = await req;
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

      const testConfig = parseEnv({
        ...process.env,
        NODE_ENV: 'test',
        DATABASE_URL: testDbUrl,
        JWT_ACCESS_SECRET: 'dashboard-test-access-secret-minimum-32-chars-ok',
        JWT_REFRESH_SECRET: 'dashboard-test-refresh-secret-minimum-32-chars-ok',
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

    it('rejects unauthenticated requests and client-supplied userId query params, and handles empty dashboards', async () => {
      assert.equal((await request(app).get('/api/v1/dashboard')).status, 401);

      const { agent } = await registerAndAgent('emptyDash');

      const badQuery = await agent.get('/api/v1/dashboard?userId=00000000-0000-0000-0000-000000000001');
      assert.equal(badQuery.status, 400);

      const res = await agent.get('/api/v1/dashboard');
      assert.equal(res.status, 200);
      assert.deepEqual(res.body.data, {
        stats: {
          totalClothingItems: 0,
          totalOutfits: 0,
          totalFavourites: 0,
          byCategory: {},
        },
        recentClothing: [],
        favouriteClothing: [],
        recentOutfits: [],
      });
    });

    it('computes accurate uninflated aggregates, recent/favourite collections, cross-user isolation, and Lookbook compatibility', async () => {
      const { agent: agentA } = await registerAndAgent('dashA');
      const { agent: agentB } = await registerAndAgent('dashB');

      // User B creates items and outfits that must never appear in User A's dashboard
      const bItem = await createClothing(agentB, { name: 'User B Coat', category: 'outerwear', isFavourite: true });
      await agentB.post('/api/v1/outfits').send({
        name: 'User B Look',
        occasion: 'formal',
        items: [{ clothingItemId: bItem.id, posX: 0, posY: 0, widthPct: 30, zIndex: 1 }],
      });

      // User A creates 10 clothing items (2 favourites, multi-tag items) to verify bounded collections
      const aItems = [];
      for (let i = 1; i <= 10; i++) {
        const category = i <= 6 ? 'tops' : i <= 8 ? 'bottoms' : 'outerwear';
        const isFavourite = i === 1 || i === 10;
        const item = await createClothing(agentA, {
          name: `Garment ${i}`,
          category,
          isFavourite,
          tags: 'minimal, archive, seasonal',
        });
        aItems.push(item);
      }

      // Garment 1 belongs to 2 outfits (must NOT inflate totalClothingItems or totalFavourites)
      const o1 = await agentA.post('/api/v1/outfits').send({
        name: 'Look 1',
        occasion: 'casual',
        season: 'all_season',
        isFavourite: true,
        items: [
          { clothingItemId: aItems[0].id, posX: 10, posY: 10, widthPct: 30, zIndex: 1 },
          { clothingItemId: aItems[6].id, posX: 40, posY: 40, widthPct: 30, zIndex: 2 },
        ],
      });
      assert.equal(o1.status, 201);

      const o2 = await agentA.post('/api/v1/outfits').send({
        name: 'Look 2',
        occasion: 'work',
        season: 'autumn_winter',
        isFavourite: false,
        items: [{ clothingItemId: aItems[0].id, posX: 15, posY: 15, widthPct: 35, zIndex: 1 }],
      });
      assert.equal(o2.status, 201);

      const dash1 = await agentA.get('/api/v1/dashboard');
      assert.equal(dash1.status, 200);
      assert.deepEqual(dash1.body.data.stats, {
        totalClothingItems: 10,
        totalOutfits: 2,
        totalFavourites: 2,
        byCategory: {
          bottoms: 2,
          outerwear: 2,
          tops: 6,
        },
      });

      // Bounded recentClothing (8) ordered newest-first, with signed URLs and no internal fields
      assert.equal(dash1.body.data.recentClothing.length, DASHBOARD_LIMITS.recentClothing);
      assert.equal(dash1.body.data.recentClothing[0].name, 'Garment 10');
      assert.ok(dash1.body.data.recentClothing[0].imageUrl.startsWith('https://'));
      assert.equal(dash1.body.data.recentClothing[0].user_id, undefined);
      assert.equal(dash1.body.data.recentClothing[0].image_public_id, undefined);

      // Favourite clothing
      assert.equal(dash1.body.data.favouriteClothing.length, 2);

      // Recent outfits ordered newest-first with itemCount & populated preview items
      assert.equal(dash1.body.data.recentOutfits.length, 2);
      assert.equal(dash1.body.data.recentOutfits[0].name, 'Look 2');
      assert.equal(dash1.body.data.recentOutfits[0].itemCount, 1);
      assert.equal(dash1.body.data.recentOutfits[1].itemCount, 2);
      assert.ok(dash1.body.data.recentOutfits[1].items[0].imageUrl.startsWith('https://'));

      // Toggle favourite on Garment 2 & delete Look 2 -> dashboard reflects changes immediately
      assert.equal(
        (await agentA.patch(`/api/v1/clothing/${aItems[1].id}`).send({ isFavourite: true })).status,
        200
      );
      assert.equal((await agentA.delete(`/api/v1/outfits/${o2.body.data.id}`)).status, 200);

      const dash2 = await agentA.get('/api/v1/dashboard');
      assert.equal(dash2.body.data.stats.totalFavourites, 3);
      assert.equal(dash2.body.data.stats.totalOutfits, 1);

      // Lookbook compatibility via existing /api/v1/outfits APIs
      const lookbookList = await agentA.get('/api/v1/outfits?occasion=casual&favourite=true&search=look');
      assert.equal(lookbookList.status, 200);
      assert.equal(lookbookList.body.data.length, 1);
      assert.equal(lookbookList.body.data[0].items.length, 2);

      const lookbookDetail = await agentA.get(`/api/v1/outfits/${o1.body.data.id}`);
      assert.equal(lookbookDetail.status, 200);
      assert.equal(lookbookDetail.body.data.id, o1.body.data.id);
    });
  }
);
