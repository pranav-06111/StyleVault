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

export async function createOrGetTagsForUser(userId, normalizedNames, client = getPool()) {
  if (!normalizedNames || normalizedNames.length === 0) {
    return [];
  }

  const uniqueNames = [...new Set(normalizedNames.map((n) => n.trim().toLowerCase()).filter(Boolean))];
  if (uniqueNames.length === 0) {
    return [];
  }

  const { rows } = await client.query(
    `INSERT INTO tags (user_id, name)
     SELECT $1, unnest($2::text[])
     ON CONFLICT (user_id, name) DO UPDATE SET name = EXCLUDED.name
     RETURNING id, user_id, name, created_at`,
    [userId, uniqueNames]
  );
  return rows.sort((a, b) => a.name.localeCompare(b.name));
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

export async function listTagsForUser(userId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT id, name, created_at
     FROM tags
     WHERE user_id = $1
     ORDER BY name ASC`,
    [userId]
  );
  return rows;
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

export async function removeTagFromClothingForUser(clothingItemId, tagId, userId, client = getPool()) {
  const { rows } = await client.query(
    `DELETE FROM clothing_item_tags
     WHERE clothing_item_id = $1 AND tag_id = $2 AND user_id = $3
     RETURNING clothing_item_id, tag_id`,
    [clothingItemId, tagId, userId]
  );
  return rows[0] ?? null;
}

export async function syncClothingTagsForUser(clothingItemId, userId, normalizedNames, client = getPool()) {
  const tags = await createOrGetTagsForUser(userId, normalizedNames, client);
  const tagIds = tags.map((t) => t.id);

  if (tagIds.length === 0) {
    await client.query(
      `DELETE FROM clothing_item_tags
       WHERE clothing_item_id = $1 AND user_id = $2`,
      [clothingItemId, userId]
    );
    return [];
  }

  await client.query(
    `DELETE FROM clothing_item_tags
     WHERE clothing_item_id = $1 AND user_id = $2 AND NOT (tag_id = ANY($3::uuid[]))`,
    [clothingItemId, userId, tagIds]
  );

  await client.query(
    `INSERT INTO clothing_item_tags (clothing_item_id, tag_id, user_id)
     SELECT $1, unnest($2::uuid[]), $3
     ON CONFLICT (clothing_item_id, tag_id) DO NOTHING`,
    [clothingItemId, tagIds, userId]
  );

  return tags.map((t) => t.name);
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

export async function findTagsForClothingIdsForUser(clothingItemIds, userId, client = getPool()) {
  const tagMap = new Map();
  if (!clothingItemIds || clothingItemIds.length === 0) {
    return tagMap;
  }

  const { rows } = await client.query(
    `SELECT cit.clothing_item_id, t.name
     FROM clothing_item_tags cit
     JOIN tags t ON t.id = cit.tag_id AND t.user_id = cit.user_id
     WHERE cit.clothing_item_id = ANY($1::uuid[]) AND cit.user_id = $2
     ORDER BY t.name ASC`,
    [clothingItemIds, userId]
  );

  for (const row of rows) {
    const existing = tagMap.get(row.clothing_item_id);
    if (existing) {
      existing.push(row.name);
    } else {
      tagMap.set(row.clothing_item_id, [row.name]);
    }
  }

  return tagMap;
}
