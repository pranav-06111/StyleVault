import { getPool } from '../config/db.js';

export async function createOrGetTagForUser(userId, rawName, client = getPool()) {
  const name = rawName.trim().toLowerCase();
  const { rows } = await client.query(
    `INSERT INTO tags (user_id, name)
     VALUES ($1, $2)
     ON CONFLICT (user_id, name) DO UPDATE SET name = EXCLUDED.name
     RETURNING id, user_id, name, created_at`,
    [userId, name]
  );
  return rows[0];
}

export async function findTagByIdForUser(tagId, userId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT id, user_id, name, created_at
     FROM tags
     WHERE id = $1 AND user_id = $2
     LIMIT 1`,
    [tagId, userId]
  );
  return rows[0] ?? null;
}

export async function attachTagToClothingForUser(clothingItemId, tagId, userId, client = getPool()) {
  const { rows } = await client.query(
    `INSERT INTO clothing_item_tags (clothing_item_id, tag_id, user_id)
     VALUES ($1, $2, $3)
     ON CONFLICT (clothing_item_id, tag_id) DO NOTHING
     RETURNING clothing_item_id, tag_id, user_id, created_at`,
    [clothingItemId, tagId, userId]
  );
  return rows[0] ?? null;
}

export async function listTagsForClothingForUser(clothingItemId, userId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT t.id, t.name
     FROM clothing_item_tags cit
     JOIN tags t ON t.id = cit.tag_id AND t.user_id = cit.user_id
     WHERE cit.clothing_item_id = $1 AND cit.user_id = $2
     ORDER BY t.name ASC`,
    [clothingItemId, userId]
  );
  return rows;
}
