import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPool } from '../config/db.js';
import { env, requireDirectDatabaseUrl } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const MIGRATION_LOCK_ID = 84729104;

const DESTRUCTIVE_SQL_PATTERN = /\b(DROP\s+DATABASE|DROP\s+SCHEMA|TRUNCATE\s+TABLE)\b/i;

export function computeChecksum(sql) {
  const normalized = sql.replace(/\r\n/g, '\n');
  return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
}

export function assertSafeMigrationSql(filename, sql) {
  if (DESTRUCTIVE_SQL_PATTERN.test(sql)) {
    throw new Error(`Refusing to execute potentially destructive SQL in migration "${filename}".`);
  }
}

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) NOT NULL UNIQUE,
      checksum VARCHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export async function loadMigrationFiles(migrationsDir = DEFAULT_MIGRATIONS_DIR) {
  const entries = await fs.readdir(migrationsDir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name)
    .sort();

  const migrations = [];
  for (const filename of files) {
    const sql = await fs.readFile(path.join(migrationsDir, filename), 'utf8');
    assertSafeMigrationSql(filename, sql);
    migrations.push({
      filename,
      sql,
      checksum: computeChecksum(sql),
    });
  }
  return migrations;
}

/**
 * Returns applied and pending migrations without modifying the database.
 */
export async function getMigrationStatus(pool, migrationsDir = DEFAULT_MIGRATIONS_DIR) {
  const files = await loadMigrationFiles(migrationsDir);
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);
    const { rows } = await client.query(
      'SELECT filename, checksum, applied_at FROM schema_migrations ORDER BY filename ASC'
    );
    const appliedMap = new Map(rows.map((r) => [r.filename, r]));

    return files.map((file) => {
      const record = appliedMap.get(file.filename);
      if (record && record.checksum !== file.checksum) {
        throw new Error(
          `Checksum mismatch for already-applied migration "${file.filename}".`
        );
      }
      return {
        filename: file.filename,
        status: record ? 'applied' : 'pending',
        appliedAt: record ? record.applied_at : null,
      };
    });
  } finally {
    client.release();
  }
}

/**
 * Applies all pending SQL migrations inside individual transactions
 * protected by a PostgreSQL advisory lock against concurrent runs.
 */
export async function runMigrations(pool, migrationsDir = DEFAULT_MIGRATIONS_DIR) {
  const files = await loadMigrationFiles(migrationsDir);
  const client = await pool.connect();
  const appliedNow = [];

  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);
    await ensureMigrationsTable(client);

    const { rows } = await client.query(
      'SELECT filename, checksum FROM schema_migrations ORDER BY filename ASC'
    );
    const appliedMap = new Map(rows.map((r) => [r.filename, r.checksum]));

    for (const file of files) {
      const existingChecksum = appliedMap.get(file.filename);
      if (existingChecksum) {
        if (existingChecksum !== file.checksum) {
          throw new Error(
            `Checksum mismatch for already-applied migration "${file.filename}".`
          );
        }
        continue;
      }

      await client.query('BEGIN');
      try {
        await client.query(file.sql);
        await client.query(
          'INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)',
          [file.filename, file.checksum]
        );
        await client.query('COMMIT');
        appliedNow.push(file.filename);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }

    return appliedNow;
  } finally {
    try {
      await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_ID]);
    } catch {
      // Ignore unlock error if connection already dropped
    }
    client.release();
  }
}

async function main() {
  const isStatusOnly = process.argv.includes('--status');
  const directUrl = requireDirectDatabaseUrl(env);
  const pool = createPool(directUrl, { max: 1, connectionTimeoutMillis: 15000 });

  try {
    if (isStatusOnly) {
      const status = await getMigrationStatus(pool);
      for (const item of status) {
        console.log(`${item.status.toUpperCase().padEnd(8)} ${item.filename}`);
      }
    } else {
      const applied = await runMigrations(pool);
      if (applied.length === 0) {
        console.log('No pending migrations.');
      } else {
        console.log(`Applied migrations: ${applied.join(', ')}`);
      }
    }
  } finally {
    await pool.end();
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main().catch((err) => {
    console.error('Migration failed:', err.message);
    process.exit(1);
  });
}
