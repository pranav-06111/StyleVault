import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  closePool,
  createPool,
  mapDatabaseError,
  resolveSslConfig,
  withTransaction,
} from '../src/config/db.js';
import { env } from '../src/config/env.js';
import {
  assertSafeMigrationSql,
  computeChecksum,
  getMigrationStatus,
  loadMigrationFiles,
  runMigrations,
} from '../src/db/migrate.js';
import { AppError } from '../src/utils/AppError.js';

describe('Database Utilities & Transaction Handling', () => {
  it('enforces TLS verification for remote Neon hosts and allows non-TLS on localhost', () => {
    assert.deepEqual(
      resolveSslConfig('postgresql://u:p@ep-example.ap-southeast-1.aws.neon.tech/db?sslmode=require'),
      { rejectUnauthorized: true }
    );
    assert.equal(resolveSslConfig('postgresql://u:p@localhost:5432/stylevault'), false);
  });

  it('maps PostgreSQL SQLSTATE codes to safe AppErrors without leaking internals', () => {
    const uniqueErr = mapDatabaseError({ code: '23505', detail: 'Key (email)=(a@b.com) exists' });
    assert.ok(uniqueErr instanceof AppError);
    assert.equal(uniqueErr.statusCode, 409);
    assert.equal(uniqueErr.code, 'CONFLICT');
    assert.equal(uniqueErr.message.includes('a@b.com'), false);

    assert.equal(mapDatabaseError({ code: '23503' }).statusCode, 400);
    assert.equal(mapDatabaseError({ code: '23514' }).statusCode, 400);
    assert.equal(mapDatabaseError({ code: '22P02' }).statusCode, 400);
    assert.equal(mapDatabaseError(new Error('raw connection string')).statusCode, 500);

    const timeoutErr = mapDatabaseError(new Error('Connection terminated due to connection timeout'));
    assert.ok(timeoutErr instanceof AppError);
    assert.equal(timeoutErr.statusCode, 503);
    assert.equal(timeoutErr.code, 'DATABASE_UNAVAILABLE');
  });

  it('maps pool.connect() timeouts in withTransaction to 503 DATABASE_UNAVAILABLE', async () => {
    const failingPool = {
      async connect() {
        throw new Error('Connection terminated due to connection timeout');
      },
    };

    await assert.rejects(
      () => withTransaction(async () => 'never', failingPool),
      (err) => err instanceof AppError && err.statusCode === 503 && err.code === 'DATABASE_UNAVAILABLE'
    );
  });

  it('commits on success and rolls back on error in withTransaction', async () => {
    const queries = [];
    let released = false;
    const mockPool = {
      async connect() {
        return {
          async query(sql) {
            queries.push(sql);
          },
          release() {
            released = true;
          },
        };
      },
    };

    const result = await withTransaction(async (client) => {
      await client.query('INSERT INTO users ...');
      return 'ok';
    }, mockPool);

    assert.equal(result, 'ok');
    assert.deepEqual(queries, ['BEGIN', 'INSERT INTO users ...', 'COMMIT']);
    assert.equal(released, true);

    queries.length = 0;
    released = false;

    await assert.rejects(
      () =>
        withTransaction(async (client) => {
          await client.query('INSERT INTO users ...');
          throw { code: '23505' };
        }, mockPool),
      (err) => err instanceof AppError && err.statusCode === 409
    );

    assert.deepEqual(queries, ['BEGIN', 'INSERT INTO users ...', 'ROLLBACK']);
    assert.equal(released, true);
  });
});

describe('SQL Migration System', () => {
  it('loads 001_initial_schema.sql and verifies all seven core tables are defined', async () => {
    const files = await loadMigrationFiles();
    assert.ok(files.length >= 1);
    const initial = files.find((f) => f.filename === '001_initial_schema.sql');
    assert.ok(initial);

    for (const table of [
      'users',
      'clothing_items',
      'tags',
      'clothing_item_tags',
      'outfits',
      'outfit_items',
      'sessions',
    ]) {
      assert.match(initial.sql, new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`));
    }
  });

  it('produces identical checksums for LF and CRLF and different checksums for SQL changes', () => {
    const lfSql = 'CREATE TABLE demo (\n  id UUID PRIMARY KEY\n);\n';
    const crlfSql = 'CREATE TABLE demo (\r\n  id UUID PRIMARY KEY\r\n);\r\n';
    const modifiedSql = 'CREATE TABLE demo (\n  id UUID PRIMARY KEY,\n  name TEXT\n);\n';

    assert.equal(computeChecksum(lfSql), computeChecksum(crlfSql));
    assert.notEqual(computeChecksum(lfSql), computeChecksum(modifiedSql));
  });

  it('rejects destructive SQL statements in migration files', () => {
    assert.throws(
      () => assertSafeMigrationSql('bad.sql', 'DROP DATABASE stylevault;'),
      /Refusing to execute potentially destructive SQL/
    );
  });

  it('applies pending migrations idempotently and respects advisory locks', async () => {
    const executed = [];
    const appliedRows = [];

    const mockPool = {
      async connect() {
        return {
          async query(sql, params) {
            executed.push(sql.trim().split('\n')[0]);
            if (sql.includes('SELECT filename, checksum FROM schema_migrations')) {
              return { rows: [...appliedRows] };
            }
            if (sql.includes('INSERT INTO schema_migrations')) {
              appliedRows.push({ filename: params[0], checksum: params[1] });
            }
            return { rows: [] };
          },
          release() {},
        };
      },
    };

    const firstRun = await runMigrations(mockPool);
    assert.deepEqual(firstRun, [
      '001_initial_schema.sql',
      '002_enforce_resource_ownership.sql',
      '003_media_cleanup_queue.sql',
      '004_harden_media_cleanup_queue.sql',
    ]);
    assert.ok(executed.some((s) => s.includes('pg_advisory_lock')));
    assert.ok(executed.some((s) => s.includes('pg_advisory_unlock')));

    const secondRun = await runMigrations(mockPool);
    assert.deepEqual(secondRun, []);
  });

  it('throws on checksum mismatch for an already-applied migration', async () => {
    const mockPool = {
      async connect() {
        return {
          async query(sql) {
            if (sql.includes('SELECT filename, checksum FROM schema_migrations')) {
              return {
                rows: [{ filename: '001_initial_schema.sql', checksum: '0'.repeat(64) }],
              };
            }
            return { rows: [] };
          },
          release() {},
        };
      },
    };

    await assert.rejects(
      () => runMigrations(mockPool),
      /Checksum mismatch for already-applied migration "001_initial_schema\.sql"/
    );
  });

  it('closePool is safe and idempotent when called multiple times', async () => {
    await closePool();
    await closePool();
  });
});

const testDbUrl = env.testDatabaseUrl;
const normalizeEndpoint = (u) => new URL(u).hostname.toLowerCase().replace('-pooler.', '.');

describe('Isolated PostgreSQL Integration Tests (requires TEST_DATABASE_URL)', { skip: !testDbUrl }, () => {
  it('verifies test DB isolation, schema tables, repeated migration safety, constraints, and rollback', async () => {
    assert.notEqual(
      normalizeEndpoint(testDbUrl),
      normalizeEndpoint(env.databaseUrl),
      'TEST_DATABASE_URL must target a different Neon branch from DATABASE_URL'
    );

    const pool = createPool(testDbUrl, { max: 2, connectionTimeoutMillis: 15000 });
    try {
      const status = await getMigrationStatus(pool);
      assert.ok(status.some((m) => m.filename === '001_initial_schema.sql' && m.status === 'applied'));
      await runMigrations(pool);
      const repeated = await runMigrations(pool);
      assert.deepEqual(repeated, []);

      const { rows } = await pool.query(
        `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`
      );
      const tableNames = rows.map((r) => r.tablename);
      for (const expected of [
        'users',
        'clothing_items',
        'tags',
        'clothing_item_tags',
        'outfits',
        'outfit_items',
        'sessions',
        'schema_migrations',
      ]) {
        assert.ok(tableNames.includes(expected), `Missing table: ${expected}`);
      }

      // Test constraints & transaction rollback without leaving test data behind
      const testEmail = `integration-${Date.now()}@stylevault.test`;
      await assert.rejects(
        () =>
          withTransaction(async (client) => {
            const userRes = await client.query(
              `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id`,
              ['Test User', testEmail, 'hashed_pw']
            );
            const userId = userRes.rows[0].id;

            // Should fail CHECK constraint on invalid category
            await client.query(
              `INSERT INTO clothing_items (user_id, name, category, color, fit, image_public_id)
               VALUES ($1, 'Bad Item', 'invalid_cat', 'black', 'regular', 'pub_id')`,
              [userId]
            );
          }, pool),
        (err) => err instanceof AppError && err.statusCode === 400
      );

      // Verify rollback removed the user row
      const checkRes = await pool.query('SELECT id FROM users WHERE email = $1', [testEmail]);
      assert.equal(checkRes.rows.length, 0);

      // Verify FK constraint rejection (23503) for non-existent user_id
      await assert.rejects(
        () =>
          withTransaction(async (client) => {
            await client.query(
              `INSERT INTO outfits (user_id, name, occasion)
               VALUES ('00000000-0000-0000-0000-000000000000', 'Orphan Look', 'casual')`
            );
          }, pool),
        (err) => err instanceof AppError && err.statusCode === 400 && err.code === 'INVALID_REFERENCE'
      );

      // Verify ON DELETE CASCADE and unique email constraint inside a rolled-back transaction
      const cascadeEmail = `cascade-${Date.now()}@stylevault.test`;
      await assert.rejects(
        () =>
          withTransaction(async (client) => {
            const u = await client.query(
              `INSERT INTO users (name, email, password_hash) VALUES ('Cascade', $1, 'hash') RETURNING id`,
              [cascadeEmail]
            );
            const uid = u.rows[0].id;
            const c = await client.query(
              `INSERT INTO clothing_items (user_id, name, category, color, fit, image_public_id)
               VALUES ($1, 'Tee', 'tops', 'ivory', 'regular', 'pub_1') RETURNING id`,
              [uid]
            );
            const t = await client.query(
              `INSERT INTO tags (user_id, name) VALUES ($1, 'minimal') RETURNING id`,
              [uid]
            );
            await client.query(
              `INSERT INTO clothing_item_tags (clothing_item_id, tag_id, user_id) VALUES ($1, $2, $3)`,
              [c.rows[0].id, t.rows[0].id, uid]
            );
            await client.query(`DELETE FROM users WHERE id = $1`, [uid]);
            const remaining = await client.query(
              `SELECT COUNT(*)::int AS cnt FROM clothing_items WHERE user_id = $1`,
              [uid]
            );
            assert.equal(remaining.rows[0].cnt, 0);

            // Force rollback so test DB stays clean
            throw new Error('force_rollback');
          }, pool),
        (err) => err instanceof AppError && err.statusCode === 500
      );
    } finally {
      await pool.end();
    }
  });
});
