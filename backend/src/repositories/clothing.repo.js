import { getPool } from '../config/db.js';

const UPDATABLE_COLUMN_MAP = Object.freeze({
  name: 'name',
  category: 'category',
  color: 'color',
  fit: 'fit',
  brand: 'brand',
  gender: 'gender',
  season: 'season',
  isFavourite: 'is_favourite',
  notes: 'notes',
  imagePublicId: 'image_public_id',
});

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

export async function findClothingItemsByUser(
  userId,
  { limit = 12, offset = 0 } = {},
  client = getPool()
) {
  const [itemsResult, countResult] = await Promise.all([
    client.query(
      `SELECT *
       FROM clothing_items
       WHERE user_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    ),
    client.query(
      `SELECT COUNT(*)::int AS total
       FROM clothing_items
       WHERE user_id = $1`,
      [userId]
    ),
  ]);

  return {
    items: itemsResult.rows,
    total: countResult.rows[0]?.total ?? 0,
  };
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

export async function isClothingItemUsedInOutfits(itemId, userId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT EXISTS (
       SELECT 1
       FROM outfit_items
       WHERE clothing_item_id = $1 AND user_id = $2
     ) AS in_use`,
    [itemId, userId]
  );
  return Boolean(rows[0]?.in_use);
}

export async function updateClothingItemForUser(
  itemId,
  userId,
  updates = {},
  client = getPool()
) {
  const setClauses = [];
  const values = [itemId, userId];

  for (const [key, column] of Object.entries(UPDATABLE_COLUMN_MAP)) {
    if (Object.hasOwn(updates, key) && updates[key] !== undefined) {
      values.push(updates[key]);
      setClauses.push(`${column} = $${values.length}`);
    }
  }

  if (setClauses.length === 0) {
    return findClothingItemByIdForUser(itemId, userId, client);
  }

  setClauses.push('updated_at = NOW()');

  const { rows } = await client.query(
    `UPDATE clothing_items
     SET ${setClauses.join(', ')}
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    values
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
