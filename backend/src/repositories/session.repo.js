import { getPool } from '../config/db.js';

export async function createSession(
  { userId, refreshTokenHash, expiresAt, userAgent = null, ipAddress = null },
  client = getPool()
) {
  const { rows } = await client.query(
    `INSERT INTO sessions (user_id, refresh_token_hash, expires_at, user_agent, ip_address)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, user_id, expires_at, revoked_at, created_at`,
    [userId, refreshTokenHash, expiresAt, userAgent, ipAddress]
  );
  return rows[0];
}

export async function findSessionById(sessionId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT id, user_id, expires_at, revoked_at
     FROM sessions
     WHERE id = $1
     LIMIT 1`,
    [sessionId]
  );
  return rows[0] ?? null;
}

export async function findSessionByRefreshHashForUpdate(refreshTokenHash, client) {
  const { rows } = await client.query(
    `SELECT id, user_id, refresh_token_hash, expires_at, revoked_at
     FROM sessions
     WHERE refresh_token_hash = $1
     LIMIT 1
     FOR UPDATE`,
    [refreshTokenHash]
  );
  return rows[0] ?? null;
}

export async function revokeSessionById(sessionId, client = getPool()) {
  const { rowCount } = await client.query(
    `UPDATE sessions
     SET revoked_at = NOW()
     WHERE id = $1 AND revoked_at IS NULL`,
    [sessionId]
  );
  return rowCount > 0;
}

export async function revokeSessionByRefreshHash(refreshTokenHash, client = getPool()) {
  const { rowCount } = await client.query(
    `UPDATE sessions
     SET revoked_at = NOW()
     WHERE refresh_token_hash = $1 AND revoked_at IS NULL`,
    [refreshTokenHash]
  );
  return rowCount > 0;
}

export async function revokeAllUserSessions(userId, client = getPool()) {
  const { rowCount } = await client.query(
    `UPDATE sessions
     SET revoked_at = NOW()
     WHERE user_id = $1 AND revoked_at IS NULL`,
    [userId]
  );
  return rowCount;
}

export async function revokeOtherUserSessions(userId, currentSessionId, client = getPool()) {
  const { rowCount } = await client.query(
    `UPDATE sessions
     SET revoked_at = NOW()
     WHERE user_id = $1 AND id <> $2 AND revoked_at IS NULL`,
    [userId, currentSessionId]
  );
  return rowCount;
}
