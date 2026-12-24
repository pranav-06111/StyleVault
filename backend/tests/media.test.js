import assert from 'node:assert/strict';
import { Writable } from 'node:stream';
import { describe, it } from 'node:test';
import express from 'express';
import request from 'supertest';
import { configureCloudinary } from '../src/config/cloudinary.js';
import { parseEnv } from '../src/config/env.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { uploadSingleImage } from '../src/middleware/upload.js';
import {
  deleteGarmentImage,
  getSignedImageUrl,
  uploadGarmentImage,
} from '../src/services/media.service.js';
import { AppError } from '../src/utils/AppError.js';
import { redactSensitive } from '../src/utils/redact.js';

// Minimal valid 1x1 PNG binary buffer
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

function buildUploadTestApp({ required = true, maxImageSizeBytes = 5 * 1024 * 1024 } = {}) {
  const app = express();
  app.locals.config = {
    ...parseEnv({ NODE_ENV: 'test' }),
    maxImageSizeBytes,
  };
  app.post('/upload', uploadSingleImage({ required }), (req, res) => {
    res.status(200).json({
      hasFile: Boolean(req.file),
      detectedMime: req.file?.detectedMime ?? null,
    });
  });
  app.use(errorHandler);
  return app;
}

describe('Cloudinary Config & Sensitive Log Redaction', () => {
  it('configures Cloudinary SDK with secure HTTPS enabled', () => {
    const config = parseEnv({
      NODE_ENV: 'test',
      CLOUDINARY_CLOUD_NAME: 'demo-cloud',
      CLOUDINARY_API_KEY: 'demo-key',
      CLOUDINARY_API_SECRET: 'demo-secret',
    });
    const client = configureCloudinary(config);
    assert.equal(client.config().cloud_name, 'demo-cloud');
    assert.equal(client.config().secure, true);
  });

  it('redacts Cloudinary URLs and API secrets from log strings', () => {
    const raw =
      'Error cloudinary://key123:sec456@demo CLOUDINARY_API_SECRET=mysecret123 api_key=mykey999';
    const clean = redactSensitive(raw);
    assert.equal(clean.includes('sec456'), false);
    assert.equal(clean.includes('mysecret123'), false);
    assert.equal(clean.includes('mykey999'), false);
    assert.ok(clean.includes('[REDACTED_CLOUDINARY_URL]'));
  });
});

describe('Image Upload Middleware (Multer + Magic Bytes)', () => {
  it('accepts valid PNG image buffer and detects MIME type', async () => {
    const app = buildUploadTestApp({ required: true });
    const res = await request(app)
      .post('/upload')
      .attach('image', VALID_PNG_BUFFER, { filename: 'shirt.png', contentType: 'image/png' });

    assert.equal(res.status, 200);
    assert.equal(res.body.hasFile, true);
    assert.equal(res.body.detectedMime, 'image/png');
  });

  it('rejects spoofed files whose content does not match image magic bytes', async () => {
    const app = buildUploadTestApp({ required: true });
    const fakeJpg = Buffer.from('<script>alert("xss")</script>', 'utf8');
    const res = await request(app)
      .post('/upload')
      .attach('image', fakeJpg, { filename: 'evil.jpg', contentType: 'image/jpeg' });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'INVALID_FILE_TYPE');
  });

  it('rejects truncated or corrupted PNG, JPEG, and WebP images that pass magic-byte checks', async () => {
    const app = buildUploadTestApp({ required: true });

    // Truncated PNG (has valid PNG magic + partial IHDR, missing IEND)
    const truncatedPng = VALID_PNG_BUFFER.subarray(0, 24);
    const pngRes = await request(app)
      .post('/upload')
      .attach('image', truncatedPng, { filename: 'broken.png', contentType: 'image/png' });
    assert.equal(pngRes.status, 400);
    assert.equal(pngRes.body.error.code, 'CORRUPTED_IMAGE');

    // Truncated JPEG (valid SOI + APP0 magic bytes, missing EOI FF D9)
    const truncatedJpeg = Buffer.from('ffd8ffe000104a46494600010100000100010000', 'hex');
    const jpgRes = await request(app)
      .post('/upload')
      .attach('image', truncatedJpeg, { filename: 'broken.jpg', contentType: 'image/jpeg' });
    assert.equal(jpgRes.status, 400);
    assert.equal(jpgRes.body.error.code, 'CORRUPTED_IMAGE');

    // Truncated WebP (RIFF header claims 500 bytes, buffer is only 20 bytes)
    const truncatedWebp = Buffer.from('52494646f4010000574542505650382010000000', 'hex');
    const webpRes = await request(app)
      .post('/upload')
      .attach('image', truncatedWebp, { filename: 'broken.webp', contentType: 'image/webp' });
    assert.equal(webpRes.status, 400);
    assert.equal(webpRes.body.error.code, 'CORRUPTED_IMAGE');
  });

  it('rejects disallowed MIME types', async () => {
    const app = buildUploadTestApp({ required: true });
    const res = await request(app)
      .post('/upload')
      .attach('image', VALID_PNG_BUFFER, { filename: 'doc.pdf', contentType: 'application/pdf' });

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'INVALID_FILE_TYPE');
  });

  it('enforces required vs optional image presence', async () => {
    const reqApp = buildUploadTestApp({ required: true });
    const resMissing = await request(reqApp).post('/upload');
    assert.equal(resMissing.status, 400);
    assert.equal(resMissing.body.error.code, 'VALIDATION_ERROR');

    const optApp = buildUploadTestApp({ required: false });
    const resOptional = await request(optApp).post('/upload');
    assert.equal(resOptional.status, 200);
    assert.equal(resOptional.body.hasFile, false);
  });

  it('returns 413 PAYLOAD_TOO_LARGE when image exceeds size limit', async () => {
    const tinyApp = buildUploadTestApp({ required: true, maxImageSizeBytes: 32 });
    const res = await request(tinyApp)
      .post('/upload')
      .attach('image', VALID_PNG_BUFFER, { filename: 'big.png', contentType: 'image/png' });

    assert.equal(res.status, 413);
    assert.equal(res.body.error.code, 'PAYLOAD_TOO_LARGE');
  });
});

describe('Media Service (Cloudinary Authenticated Upload, Signed URLs & Delete)', () => {
  it('uploads garment images as authenticated assets scoped to userId', async () => {
    let capturedOptions = null;
    const mockClient = {
      uploader: {
        upload_stream(options, cb) {
          capturedOptions = options;
          return new Writable({
            write(_chunk, _enc, next) {
              next();
            },
            final(done) {
              cb(null, {
                public_id: `${options.folder}/${options.public_id}`,
                width: 800,
                height: 1066,
                format: 'png',
                bytes: VALID_PNG_BUFFER.length,
              });
              done();
            },
          });
        },
      },
    };

    const result = await uploadGarmentImage(
      { buffer: VALID_PNG_BUFFER, userId: 'user-123' },
      { client: mockClient, config: { nodeEnv: 'test', cloudinaryAssetPrefix: 'stylevault/test' } }
    );

    assert.equal(capturedOptions.folder, 'stylevault/test/users/user-123');
    assert.equal(capturedOptions.type, 'authenticated');
    assert.equal(capturedOptions.resource_type, 'image');
    assert.equal(capturedOptions.overwrite, false);
    assert.ok(result.publicId.startsWith('stylevault/test/users/user-123/'));
  });

  it('maps Cloudinary upload failures to 502 MEDIA_UPLOAD_FAILED', async () => {
    const failingClient = {
      uploader: {
        upload_stream(_opts, cb) {
          return new Writable({
            write(_c, _e, next) {
              next();
            },
            final(done) {
              cb(new Error('secret api_key error'));
              done();
            },
          });
        },
      },
    };

    await assert.rejects(
      () => uploadGarmentImage({ buffer: VALID_PNG_BUFFER, userId: 'u1' }, { client: failingClient }),
      (err) => err instanceof AppError && err.statusCode === 502 && err.code === 'MEDIA_UPLOAD_FAILED'
    );
  });

  it('generates short-lived expiring HTTPS URLs via private_download_url, validates TTL, and deletes assets', async () => {
    let urlArgs = null;
    let destroyArgs = null;
    const mockClient = {
      utils: {
        private_download_url(publicId, format, opts) {
          urlArgs = { publicId, format, opts };
          return `https://api.cloudinary.com/v1_1/demo/image/download?public_id=${publicId}&expires_at=${opts.expires_at}`;
        },
      },
      uploader: {
        async destroy(publicId, opts) {
          destroyArgs = { publicId, opts };
          return { result: 'ok' };
        },
      },
    };

    const signed = getSignedImageUrl('stylevault/users/u1/img1', {
      client: mockClient,
      ttlSeconds: 300,
    });
    assert.ok(signed.startsWith('https://'));
    assert.equal(urlArgs.format, '');
    assert.equal(urlArgs.opts.type, 'authenticated');
    assert.equal(urlArgs.opts.resource_type, 'image');
    assert.equal(typeof urlArgs.opts.expires_at, 'number');

    assert.throws(
      () => getSignedImageUrl('stylevault/users/u1/img1', { client: mockClient, ttlSeconds: 0 }),
      (err) => err instanceof AppError && err.statusCode === 400
    );
    assert.throws(
      () => getSignedImageUrl('stylevault/users/u1/img1', { client: mockClient, ttlSeconds: 99999 }),
      (err) => err instanceof AppError && err.statusCode === 400
    );

    const del = await deleteGarmentImage('stylevault/test/users/u1/img1', {
      client: mockClient,
      config: { nodeEnv: 'test', cloudinaryAssetPrefix: 'stylevault/test' },
    });
    assert.equal(del.result, 'ok');
    assert.equal(destroyArgs.opts.type, 'authenticated');
    assert.equal(destroyArgs.opts.invalidate, true);
  });

  it('enforces environment-specific Cloudinary asset namespaces and blocks cross-environment deletion', async () => {
    let destroyCalled = false;
    const guardClient = {
      uploader: {
        async destroy() {
          destroyCalled = true;
          return { result: 'ok' };
        },
      },
    };

    const prodConfig = { nodeEnv: 'production', cloudinaryAssetPrefix: 'stylevault/production' };
    const devConfig = { nodeEnv: 'development', cloudinaryAssetPrefix: 'stylevault/development' };
    const testConfig = { nodeEnv: 'test', cloudinaryAssetPrefix: 'stylevault/test' };

    // Production rejects development, test, legacy, traversal, and partial-prefix spoofing
    for (const badId of [
      'stylevault/development/users/u1/a',
      'stylevault/test/users/u1/a',
      'stylevault/users/u1/legacy',
      'stylevault/production-spoof/users/u1/a',
      'stylevault/production/../development/u1/a',
      '',
    ]) {
      if (badId) {
        await assert.rejects(
          () => deleteGarmentImage(badId, { client: guardClient, config: prodConfig }),
          (err) => err instanceof AppError && err.code === 'INVALID_MEDIA_NAMESPACE'
        );
      }
    }
    assert.equal(destroyCalled, false);

    // Development allows development + legacy stylevault/users/, rejects production/test
    await deleteGarmentImage('stylevault/development/users/u1/a', { client: guardClient, config: devConfig });
    await deleteGarmentImage('stylevault/users/u1/legacy', { client: guardClient, config: devConfig });
    assert.equal(destroyCalled, true);

    await assert.rejects(
      () => deleteGarmentImage('stylevault/production/users/u1/a', { client: guardClient, config: devConfig }),
      (err) => err instanceof AppError && err.code === 'INVALID_MEDIA_NAMESPACE'
    );
    await assert.rejects(
      () => deleteGarmentImage('stylevault/production/users/u1/a', { client: guardClient, config: testConfig }),
      (err) => err instanceof AppError && err.code === 'INVALID_MEDIA_NAMESPACE'
    );
  });

  it('rejects invalid CLOUDINARY_ASSET_PREFIX values in parseEnv and enforces defaults per NODE_ENV', async () => {
    const { parseEnv } = await import('../src/config/env.js');
    const prod = parseEnv({
      NODE_ENV: 'production',
      ALLOWED_ORIGINS: 'https://app.example.com',
      DATABASE_URL: 'postgresql://u:p@host/db?sslmode=require',
      DIRECT_DATABASE_URL: 'postgresql://u:p@host/db?sslmode=require',
      JWT_ACCESS_SECRET: 'a'.repeat(32),
      CLOUDINARY_CLOUD_NAME: 'demo',
      CLOUDINARY_API_KEY: 'key',
      CLOUDINARY_API_SECRET: 'secret',
    });
    assert.equal(prod.cloudinaryAssetPrefix, 'stylevault/production');

    assert.throws(() =>
      parseEnv({
        NODE_ENV: 'test',
        CLOUDINARY_ASSET_PREFIX: 'stylevault/../production',
      })
    );
    assert.throws(() =>
      parseEnv({
        NODE_ENV: 'production',
        ALLOWED_ORIGINS: 'https://app.example.com',
        DATABASE_URL: 'postgresql://u:p@host/db?sslmode=require',
        DIRECT_DATABASE_URL: 'postgresql://u:p@host/db?sslmode=require',
        JWT_ACCESS_SECRET: 'a'.repeat(32),
        CLOUDINARY_CLOUD_NAME: 'demo',
        CLOUDINARY_API_KEY: 'key',
        CLOUDINARY_API_SECRET: 'secret',
        CLOUDINARY_ASSET_PREFIX: 'stylevault/development',
      })
    );
    assert.throws(() =>
      parseEnv({
        NODE_ENV: 'test',
        CLOUDINARY_ASSET_PREFIX: 'stylevault/production',
      })
    );
  });
});
