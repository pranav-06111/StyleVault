import { getPool } from '../config/db.js';

export async function createClothingItem(
  {
    userId,
    name,
    category,
    color,
    fit,
    brand = null,
    gender = null,
    season = 'all_season',
    isFavourite = false,
    notes = null,
    imagePublicId,
  },
  client = getPool()
) {
  const { rows } = await client.query(
    `INSERT INTO clothing_items
       (user_id, name, category, color, fit, brand, gender, season, is_favourite, notes, image_public_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [userId, name, category, color, fit, brand, gender, season, isFavourite, notes, imagePublicId]
  );
  return rows[0];
}

export async function findClothingItemByIdForUser(itemId, userId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT *
     FROM clothing_items
     WHERE id = $1 AND user_id = $2
     LIMIT 1`,
    [itemId, userId]
  );
  return rows[0] ?? null;
}

export async function findClothingIdsOwnedByUser(itemIds, userId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT id
     FROM clothing_items
     WHERE id = ANY($1::uuid[]) AND user_id = $2`,
    [itemIds, userId]
  );
  return rows;
}

export async function updateClothingItemForUser(itemId, userId, { name, notes, isFavourite }, client = getPool()) {
  const { rows } = await client.query(
    `UPDATE clothing_items
     SET name = COALESCE($3, name),
         notes = COALESCE($4, notes),
         is_favourite = COALESCE($5, is_favourite),
         updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [itemId, userId, name ?? null, notes ?? null, isFavourite ?? null]
  );
  return rows[0] ?? null;
}

export async function deleteClothingItemForUser(itemId, userId, client = getPool()) {
  const { rows } = await client.query(
    `DELETE FROM clothing_items
     WHERE id = $1 AND user_id = $2
     RETURNING id, image_public_id`,
    [itemId, userId]
  );
  return rows[0] ?? null;
}
