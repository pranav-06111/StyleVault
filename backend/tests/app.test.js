import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import express from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { AppError } from '../src/utils/AppError.js';

const testConfig = parseEnv({
  NODE_ENV: 'test',
  PORT: '5000',
  ALLOWED_ORIGINS: 'http://localhost:5173,https://app.stylevault.test',
  JSON_BODY_LIMIT: '100kb',
});

const app = createApp(testConfig);

describe('StyleVault API Foundation', () => {
  it('GET /api/v1/health returns 200 and reports database as not_configured', async () => {
    const res = await request(app).get('/api/v1/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
    assert.equal(res.body.data.service, 'stylevault-api');
    assert.equal(res.body.data.database, 'not_configured');
    assert.equal(typeof res.body.data.uptimeSeconds, 'number');
    assert.ok(res.headers['x-content-type-options']);
  });

  it('enables trust proxy in production for accurate rate-limit IP and HTTPS detection', () => {
    const prodApp = createApp({ ...testConfig, isProduction: true, trustProxy: 1 });
    assert.equal(prodApp.get('trust proxy'), 1);
    assert.equal(app.get('trust proxy'), false);
  });

  it('GET /api/v1/health returns 200 with database connected when DB check succeeds', async () => {
    const dbApp = createApp(testConfig);
    dbApp.locals.healthOverrides = {
      databaseUrl: 'postgresql://user:pass@localhost:5432/stylevault',
      dbCheck: async () => true,
    };

    const res = await request(dbApp).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.database, 'connected');
  });

  it('GET /api/v1/health returns 503 DATABASE_UNAVAILABLE without leaking internal errors', async () => {
    const dbApp = createApp(testConfig);
    dbApp.locals.healthOverrides = {
      databaseUrl: 'postgresql://user:supersecret@localhost:5432/stylevault',
      dbCheck: async () => {
        throw new Error('password authentication failed for user "supersecret"');
      },
    };

    const res = await request(dbApp).get('/api/v1/health');
    assert.equal(res.status, 503);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'DATABASE_UNAVAILABLE');
    assert.equal(res.body.error.message, 'Database connection is unavailable.');
    assert.equal(JSON.stringify(res.body).includes('supersecret'), false);
  });

  it('returns standardized 404 JSON for undefined routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'ROUTE_NOT_FOUND');
    assert.match(res.body.error.message, /GET \/api\/v1\/does-not-exist/);
    assert.deepEqual(res.body.error.details, []);
  });

  it('returns standardized 400 JSON for malformed JSON payloads', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken": ');

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'INVALID_JSON');
    assert.equal(res.body.error.message, 'Malformed JSON request body.');
  });

  it('returns standardized 413 JSON for oversized request payloads', async () => {
    const tinyApp = createApp(
      parseEnv({
        NODE_ENV: 'test',
        ALLOWED_ORIGINS: 'http://localhost:5173',
        JSON_BODY_LIMIT: '50b',
      })
    );

    const res = await request(tinyApp)
      .post('/api/v1/health')
      .send({ data: 'x'.repeat(200) });

    assert.equal(res.status, 413);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'PAYLOAD_TOO_LARGE');
    assert.equal(res.body.error.message, 'Request payload exceeds allowed size limit.');
  });

  it('allows configured CORS origins with credentials', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5173');

    assert.equal(res.status, 200);
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(res.headers['access-control-allow-credentials'], 'true');
  });

  it('rejects disallowed CORS origins with 403 CORS_FORBIDDEN', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example.com');

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'CORS_FORBIDDEN');
  });

  it('formats operational AppError and masks unexpected 500 errors', async () => {
    const miniApp = express();
    miniApp.get('/op-error', (_req, _res, next) => {
      next(new AppError(422, 'UNPROCESSABLE', 'Invalid field.', [{ field: 'name', message: 'Required' }]));
    });
    miniApp.get('/crash', () => {
      throw new Error('Sensitive DB connection string leak');
    });
    miniApp.use(errorHandler);

    const opRes = await request(miniApp).get('/op-error');
    assert.equal(opRes.status, 422);
    assert.deepEqual(opRes.body, {
      success: false,
      error: {
        code: 'UNPROCESSABLE',
        message: 'Invalid field.',
        details: [{ field: 'name', message: 'Required' }],
      },
    });

    const crashRes = await request(miniApp).get('/crash');
    assert.equal(crashRes.status, 500);
    assert.deepEqual(crashRes.body, {
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred.',
        details: [],
      },
    });
  });
});
