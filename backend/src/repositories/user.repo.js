import { getPool } from '../config/db.js';

export async function createUser({ name, email, passwordHash }, client = getPool()) {
  const { rows } = await client.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at, updated_at`,
    [name, email, passwordHash]
  );
  return rows[0];
}

export async function findUserByEmail(email, client = getPool()) {
  const { rows } = await client.query(
    `SELECT id, name, email, password_hash, created_at, updated_at
     FROM users
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [email]
  );
  return rows[0] ?? null;
}

export async function findPublicUserById(userId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT id, name, email, created_at, updated_at
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [userId]
  );
  return rows[0] ?? null;
}

export async function findUserAuthById(userId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT id, name, email, password_hash, created_at, updated_at
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [userId]
  );
  return rows[0] ?? null;
}

export async function updatePasswordHash(userId, passwordHash, client = getPool()) {
  const { rows } = await client.query(
    `UPDATE users
     SET password_hash = $2, updated_at = NOW()
     WHERE id = $1
     RETURNING id, updated_at`,
    [userId, passwordHash]
  );
  return rows[0] ?? null;
}

export async function updateUserProfile(userId, { name, email }, client = getPool()) {
  const { rows } = await client.query(
    `UPDATE users
     SET name = COALESCE($2, name),
         email = COALESCE($3, email),
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, name, email, created_at, updated_at`,
    [userId, name ?? null, email ?? null]
  );
  return rows[0] ?? null;
}
