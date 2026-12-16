import { getPool, withTransaction } from '../config/db.js';
import { redactSensitive } from '../utils/redact.js';

export async function enqueueMediaCleanup(
  { publicId, reason, lastError = null, delaySeconds = 0 },
  client = getPool()
) {
  const safeError = lastError ? redactSensitive(String(lastError)).slice(0, 500) : null;

  const { rows } = await client.query(
    `INSERT INTO media_cleanup_queue (public_id, reason, attempts, last_error, last_attempted_at, next_attempt_at)
     VALUES ($1, $2, 1, $3, NOW(), NOW() + make_interval(secs => $4))
     RETURNING *`,
    [publicId, reason, safeError, delaySeconds]
  );
  return rows[0];
}

export async function findPendingMediaCleanups(limit = 20, client = getPool()) {
  const { rows } = await client.query(
    `SELECT *
     FROM media_cleanup_queue
     WHERE resolved_at IS NULL
     ORDER BY created_at ASC, id ASC
     LIMIT $1`,
    [limit]
  );
  return rows;
}

/**
 * Atomically claims a bounded batch of due cleanup jobs using FOR UPDATE SKIP LOCKED
 * and advances next_attempt_at by leaseSeconds so concurrent workers never process the same job.
 */
export async function claimPendingMediaCleanups(
  { limit = 20, maxAttempts = 10, leaseSeconds = 300 } = {},
  pool = getPool()
) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `WITH due AS (
         SELECT id
         FROM media_cleanup_queue
         WHERE resolved_at IS NULL
           AND next_attempt_at <= NOW()
           AND attempts < $2
         ORDER BY next_attempt_at ASC, created_at ASC, id ASC
         LIMIT $1
         FOR UPDATE SKIP LOCKED
       )
       UPDATE media_cleanup_queue q
       SET next_attempt_at = NOW() + make_interval(secs => $3)
       FROM due
       WHERE q.id = due.id
       RETURNING q.*`,
      [limit, maxAttempts, leaseSeconds]
    );
    return rows;
  }, pool);
}

export async function isPublicIdReferencedInClothing(publicId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT EXISTS (
       SELECT 1
       FROM clothing_items
       WHERE image_public_id = $1
     ) AS referenced`,
    [publicId]
  );
  return Boolean(rows[0]?.referenced);
}

export async function markMediaCleanupResolved(id, client = getPool()) {
  const { rows } = await client.query(
    `UPDATE media_cleanup_queue
     SET resolved_at = NOW(),
         attempts = attempts + 1,
         last_attempted_at = NOW(),
         last_error = NULL
     WHERE id = $1
     RETURNING *`,
    [id]
  );
  return rows[0] ?? null;
}

export async function recordMediaCleanupFailure(
  id,
  errorMessage,
  { backoffSeconds = 60 } = {},
  client = getPool()
) {
  const safeError = errorMessage ? redactSensitive(String(errorMessage)).slice(0, 500) : null;

  const { rows } = await client.query(
    `UPDATE media_cleanup_queue
     SET attempts = attempts + 1,
         last_attempted_at = NOW(),
         next_attempt_at = NOW() + make_interval(secs => $3),
         last_error = $2
     WHERE id = $1
     RETURNING *`,
    [id, safeError, backoffSeconds]
  );
  return rows[0] ?? null;
}
