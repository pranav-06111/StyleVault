import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseEnv } from '../src/config/env.js';

describe('Environment Configuration (parseEnv)', () => {
  it('parses valid development defaults', () => {
    const config = parseEnv({ NODE_ENV: 'development' });
    assert.equal(config.nodeEnv, 'development');
    assert.equal(config.port, 5000);
    assert.deepEqual(config.allowedOrigins, ['http://localhost:5173']);
    assert.equal(config.jsonBodyLimit, '100kb');
    assert.equal(config.isDevelopment, true);
    assert.equal(config.isProduction, false);
  });

  it('parses comma-separated ALLOWED_ORIGINS', () => {
    const config = parseEnv({
      NODE_ENV: 'production',
      PORT: '8080',
      ALLOWED_ORIGINS: 'https://stylevault.app, https://www.stylevault.app',
    });
    assert.equal(config.port, 8080);
    assert.deepEqual(config.allowedOrigins, [
      'https://stylevault.app',
      'https://www.stylevault.app',
    ]);
    assert.equal(config.isProduction, true);
  });

  it('throws if ALLOWED_ORIGINS is missing in production', () => {
    assert.throws(
      () => parseEnv({ NODE_ENV: 'production', PORT: '5000' }),
      /ALLOWED_ORIGINS is required in production/
    );
  });

  it('throws if ALLOWED_ORIGINS contains an invalid URL', () => {
    assert.throws(
      () => parseEnv({ NODE_ENV: 'development', ALLOWED_ORIGINS: 'not-a-url' }),
      /ALLOWED_ORIGINS contains invalid URL/
    );
  });

  it('throws on invalid PORT or NODE_ENV', () => {
    assert.throws(() => parseEnv({ PORT: '99999' }), /Invalid environment configuration/);
    assert.throws(() => parseEnv({ NODE_ENV: 'staging' }), /Invalid environment configuration/);
  });
});
