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

const SORT_EXPRESSIONS = Object.freeze({
  newest: 'c.created_at DESC, c.id DESC',
  oldest: 'c.created_at ASC, c.id ASC',
  name_asc: 'LOWER(c.name) ASC, c.created_at DESC, c.id DESC',
});

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export async function findClothingItemsByUser(
  userId,
  {
    limit = 12,
    offset = 0,
    search,
    category,
    color,
    fit,
    season,
    gender,
    favourite,
    tag,
    sort = 'newest',
  } = {},
  client = getPool()
) {
  const conditions = ['c.user_id = $1'];
  const filterParams = [userId];

  if (category !== undefined) {
    filterParams.push(category);
    conditions.push(`c.category = $${filterParams.length}`);
  }

  if (color !== undefined) {
    filterParams.push(color.trim().toLowerCase());
    conditions.push(`LOWER(c.color) = $${filterParams.length}`);
  }

  if (fit !== undefined) {
    filterParams.push(fit);
    conditions.push(`c.fit = $${filterParams.length}`);
  }

  if (season !== undefined) {
    filterParams.push(season);
    conditions.push(`c.season = $${filterParams.length}`);
  }

  if (gender !== undefined) {
    filterParams.push(gender);
    conditions.push(`c.gender = $${filterParams.length}`);
  }

  if (favourite !== undefined) {
    filterParams.push(favourite);
    conditions.push(`c.is_favourite = $${filterParams.length}`);
  }

  if (tag !== undefined) {
    filterParams.push(tag.trim().toLowerCase());
    conditions.push(`EXISTS (
      SELECT 1
      FROM clothing_item_tags cit
      JOIN tags t ON t.id = cit.tag_id AND t.user_id = cit.user_id
      WHERE cit.clothing_item_id = c.id
        AND cit.user_id = c.user_id
        AND t.name = $${filterParams.length}
    )`);
  }

  if (search !== undefined) {
    const escaped = escapeLikePattern(search.trim());
    filterParams.push(`%${escaped}%`);
    const searchIdx = filterParams.length;
    conditions.push(`(
      c.name ILIKE $${searchIdx} ESCAPE '\\'
      OR COALESCE(c.brand, '') ILIKE $${searchIdx} ESCAPE '\\'
      OR c.color ILIKE $${searchIdx} ESCAPE '\\'
      OR COALESCE(c.notes, '') ILIKE $${searchIdx} ESCAPE '\\'
      OR EXISTS (
        SELECT 1
        FROM clothing_item_tags cit
        JOIN tags t ON t.id = cit.tag_id AND t.user_id = cit.user_id
        WHERE cit.clothing_item_id = c.id
          AND cit.user_id = c.user_id
          AND t.name ILIKE $${searchIdx} ESCAPE '\\'
      )
    )`);
  }

  const whereSql = conditions.join(' AND ');
  const orderBySql = SORT_EXPRESSIONS[sort] || SORT_EXPRESSIONS.newest;
  const listParams = [...filterParams, limit, offset];
  const limitIdx = filterParams.length + 1;
  const offsetIdx = filterParams.length + 2;

  const [itemsResult, countResult] = await Promise.all([
    client.query(
      `SELECT c.*
       FROM clothing_items c
       WHERE ${whereSql}
       ORDER BY ${orderBySql}
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      listParams
    ),
    client.query(
      `SELECT COUNT(*)::int AS total
       FROM clothing_items c
       WHERE ${whereSql}`,
      filterParams
    ),
  ]);

  return {
    items: itemsResult.rows,
    total: countResult.rows[0]?.total ?? 0,
  };
}

export async function findClothingItemByIdForUser(
  itemId,
  userId,
  client = getPool(),
  { forUpdate = false } = {}
) {
  const lockClause = forUpdate ? 'FOR UPDATE' : '';
  const { rows } = await client.query(
    `SELECT *
     FROM clothing_items
     WHERE id = $1 AND user_id = $2
     LIMIT 1
     ${lockClause}`,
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
