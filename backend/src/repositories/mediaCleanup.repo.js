import { getPool } from '../config/db.js';
import { redactSensitive } from '../utils/redact.js';

export async function enqueueMediaCleanup(
  { publicId, reason, lastError = null },
  client = getPool()
) {
  const safeError = lastError ? redactSensitive(String(lastError)).slice(0, 500) : null;

  const { rows } = await client.query(
    `INSERT INTO media_cleanup_queue (public_id, reason, attempts, last_error, last_attempted_at)
     VALUES ($1, $2, 1, $3, NOW())
     RETURNING *`,
    [publicId, reason, safeError]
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

export async function recordMediaCleanupFailure(id, errorMessage, client = getPool()) {
  const safeError = errorMessage ? redactSensitive(String(errorMessage)).slice(0, 500) : null;

  const { rows } = await client.query(
    `UPDATE media_cleanup_queue
     SET attempts = attempts + 1,
         last_attempted_at = NOW(),
         last_error = $2
     WHERE id = $1
     RETURNING *`,
    [id, safeError]
  );
  return rows[0] ?? null;
}
