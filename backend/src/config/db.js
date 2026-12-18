import pg from 'pg';
import { env } from './env.js';
import { AppError } from '../utils/AppError.js';

const { Pool } = pg;

/**
 * Determines TLS settings from a PostgreSQL connection string.
 * Enforces strict certificate verification for remote hosts (such as Neon)
 * while allowing non-TLS connections only for explicit local loopback hosts.
 */
export function resolveSslConfig(connectionString) {
  const parsed = new URL(connectionString);
  const host = parsed.hostname.toLowerCase();
  const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();

  if (sslMode === 'disable' && (host === 'localhost' || host === '127.0.0.1')) {
    return false;
  }

  if (host === 'localhost' || host === '127.0.0.1') {
    return sslMode === 'require' || sslMode === 'verify-full'
      ? { rejectUnauthorized: true }
      : false;
  }

  return { rejectUnauthorized: true };
}

const TRANSIENT_DB_CODES = new Set(['ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'ENOTFOUND', '57P01', '57P03', '08001', '08006']);

function isTransientConnectionError(err) {
  if (TRANSIENT_DB_CODES.has(err?.code)) {
    return true;
  }
  const msg = typeof err?.message === 'string' ? err.message.toLowerCase() : '';
  return (
    msg.includes('connection timeout') ||
    msg.includes('connection terminated') ||
    msg.includes('timeout exceeded when trying to connect')
  );
}

/**
 * Maps known PostgreSQL SQLSTATE codes to safe operational AppErrors
 * without exposing SQL statements, table internals, or connection strings.
 */
export function mapDatabaseError(err) {
  if (err instanceof AppError) {
    return err;
  }

  if (isTransientConnectionError(err)) {
    return new AppError(
      503,
      'DATABASE_UNAVAILABLE',
      'Database service is temporarily unavailable. Please try again.'
    );
  }

  switch (err?.code) {
    case '23505':
      return new AppError(409, 'CONFLICT', 'A record with this value already exists.');
    case '23503':
      return new AppError(400, 'INVALID_REFERENCE', 'Referenced record does not exist.');
    case '23514':
    case '23502':
      return new AppError(400, 'VALIDATION_ERROR', 'Database constraint validation failed.');
    case '22P02':
      return new AppError(400, 'INVALID_INPUT', 'Malformed identifier or input format.');
    default:
      return new AppError(500, 'DATABASE_ERROR', 'A database operation failed.');
  }
}

export function normalizeConnectionStringSsl(connectionString) {
  const parsed = new URL(connectionString);
  const host = parsed.hostname.toLowerCase();
  const isLocal = host === 'localhost' || host === '127.0.0.1';
  const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();

  if (!isLocal && (!sslMode || ['prefer', 'require', 'verify-ca'].includes(sslMode))) {
    parsed.searchParams.set('sslmode', 'verify-full');
  }

  return parsed.toString();
}

/**
 * Creates a configured pg.Pool instance for a given connection string.
 */
export function createPool(connectionString, overrides = {}) {
  if (!connectionString) {
    throw new AppError(500, 'DATABASE_NOT_CONFIGURED', 'Database connection string is not configured.');
  }

  const normalizedUrl = normalizeConnectionStringSsl(connectionString);

  const pool = new Pool({
    connectionString: normalizedUrl,
    max: overrides.max ?? env.dbPoolMax,
    idleTimeoutMillis: overrides.idleTimeoutMillis ?? env.dbIdleTimeoutMs,
    connectionTimeoutMillis: overrides.connectionTimeoutMillis ?? env.dbConnectionTimeoutMs,
    ssl: overrides.ssl ?? resolveSslConfig(normalizedUrl),
  });

  pool.on('error', (err) => {
    if (!env.isTest) {
      console.error('Unexpected PostgreSQL pool error:', err.message);
    }
  });

  return pool;
}

let sharedPool = null;

/**
 * Returns the lazily initialized application connection pool (using DATABASE_URL).
 */
export function getPool() {
  if (!sharedPool) {
    sharedPool = createPool(env.databaseUrl);
  }
  return sharedPool;
}

/**
 * Executes a parameterized SQL query against the shared pool.
 */
export async function query(text, params = []) {
  try {
    return await getPool().query(text, params);
  } catch (err) {
    throw mapDatabaseError(err);
  }
}

/**
 * Executes a callback inside an explicit PostgreSQL transaction.
 * Automatically rolls back on error and always releases the client.
 */
export async function withTransaction(callback, targetPool = getPool()) {
  let client;
  try {
    client = await targetPool.connect();
  } catch (err) {
    throw mapDatabaseError(err);
  }

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Preserve original error if rollback itself fails
    }
    throw mapDatabaseError(err);
  } finally {
    client.release();
  }
}

/**
 * Executes a lightweight connectivity check against the shared pool.
 */
export async function checkDatabaseHealth() {
  const pool = getPool();
  await pool.query('SELECT 1');
}

/**
 * Gracefully closes the shared PostgreSQL connection pool.
 */
export async function closePool() {
  if (sharedPool) {
    const poolToClose = sharedPool;
    sharedPool = null;
    await poolToClose.end();
  }
}
