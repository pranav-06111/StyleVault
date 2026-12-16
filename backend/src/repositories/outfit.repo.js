import { getPool } from '../config/db.js';
import { assertAllOwnedIds, assertOwnedResource } from '../utils/ownership.js';
import { findClothingIdsOwnedByUser } from './clothing.repo.js';

const UPDATABLE_COLUMN_MAP = Object.freeze({
  name: 'name',
  occasion: 'occasion',
  season: 'season',
  gender: 'gender',
  isFavourite: 'is_favourite',
  notes: 'notes',
});

const SORT_EXPRESSIONS = Object.freeze({
  newest: 'o.created_at DESC, o.id DESC',
  oldest: 'o.created_at ASC, o.id ASC',
  name_asc: 'LOWER(o.name) ASC, o.created_at DESC, o.id DESC',
  most_pieces:
    '(SELECT COUNT(*) FROM outfit_items oi WHERE oi.outfit_id = o.id AND oi.user_id = o.user_id) DESC, o.created_at DESC, o.id DESC',
});

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export async function createOutfitForUser(
  { userId, name, occasion, season = 'all_season', gender = null, isFavourite = false, notes = null },
  client = getPool()
) {
  const { rows } = await client.query(
    `INSERT INTO outfits (user_id, name, occasion, season, gender, is_favourite, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [userId, name, occasion, season, gender, isFavourite, notes]
  );
  return rows[0];
}

export async function findOutfitByIdForUser(
  outfitId,
  userId,
  client = getPool(),
  { forUpdate = false } = {}
) {
  const lockClause = forUpdate ? 'FOR UPDATE' : '';
  const { rows } = await client.query(
    `SELECT *
     FROM outfits
     WHERE id = $1 AND user_id = $2
     LIMIT 1
     ${lockClause}`,
    [outfitId, userId]
  );
  return rows[0] ?? null;
}

export async function findOutfitsByUser(
  userId,
  {
    limit = 12,
    offset = 0,
    search,
    occasion,
    season,
    gender,
    favourite,
    sort = 'newest',
  } = {},
  client = getPool()
) {
  const conditions = ['o.user_id = $1'];
  const filterParams = [userId];

  if (occasion !== undefined) {
    filterParams.push(occasion);
    conditions.push(`o.occasion = $${filterParams.length}`);
  }

  if (season !== undefined) {
    filterParams.push(season);
    conditions.push(`o.season = $${filterParams.length}`);
  }

  if (gender !== undefined) {
    filterParams.push(gender);
    conditions.push(`o.gender = $${filterParams.length}`);
  }

  if (favourite !== undefined) {
    filterParams.push(favourite);
    conditions.push(`o.is_favourite = $${filterParams.length}`);
  }

  if (search !== undefined) {
    const escaped = escapeLikePattern(search.trim());
    filterParams.push(`%${escaped}%`);
    const searchIdx = filterParams.length;
    conditions.push(`(
      o.name ILIKE $${searchIdx} ESCAPE '\\'
      OR COALESCE(o.notes, '') ILIKE $${searchIdx} ESCAPE '\\'
      OR EXISTS (
        SELECT 1
        FROM outfit_items oi
        JOIN clothing_items c
          ON c.id = oi.clothing_item_id AND c.user_id = oi.user_id
        WHERE oi.outfit_id = o.id
          AND oi.user_id = o.user_id
          AND c.name ILIKE $${searchIdx} ESCAPE '\\'
      )
    )`);
  }

  const whereSql = conditions.join(' AND ');
  const orderBySql = SORT_EXPRESSIONS[sort] || SORT_EXPRESSIONS.newest;
  const listParams = [...filterParams, limit, offset];
  const limitIdx = filterParams.length + 1;
  const offsetIdx = filterParams.length + 2;

  const [outfitsResult, countResult] = await Promise.all([
    client.query(
      `SELECT o.*
       FROM outfits o
       WHERE ${whereSql}
       ORDER BY ${orderBySql}
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      listParams
    ),
    client.query(
      `SELECT COUNT(*)::int AS total
       FROM outfits o
       WHERE ${whereSql}`,
      filterParams
    ),
  ]);

  return {
    outfits: outfitsResult.rows,
    total: countResult.rows[0]?.total ?? 0,
  };
}

export async function updateOutfitForUser(outfitId, userId, updates = {}, client = getPool()) {
  const setClauses = [];
  const values = [outfitId, userId];

  for (const [key, column] of Object.entries(UPDATABLE_COLUMN_MAP)) {
    if (Object.hasOwn(updates, key) && updates[key] !== undefined) {
      values.push(updates[key]);
      setClauses.push(`${column} = $${values.length}`);
    }
  }

  if (setClauses.length === 0) {
    return findOutfitByIdForUser(outfitId, userId, client);
  }

  setClauses.push('updated_at = NOW()');

  const { rows } = await client.query(
    `UPDATE outfits
     SET ${setClauses.join(', ')}
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    values
  );
  return rows[0] ?? null;
}

export async function setOutfitItemsForUser(outfitId, userId, items, client) {
  const outfit = await findOutfitByIdForUser(outfitId, userId, client, { forUpdate: true });
  assertOwnedResource(outfit, 'Outfit');

  const itemIds = items.map((i) => i.clothingItemId);
  const owned = await findClothingIdsOwnedByUser(itemIds, userId, client);
  assertAllOwnedIds(itemIds, owned, 'Clothing item');

  await client.query('DELETE FROM outfit_items WHERE outfit_id = $1 AND user_id = $2', [
    outfitId,
    userId,
  ]);

  if (items.length === 0) {
    return;
  }

  const posXs = items.map((i) => i.posX ?? 0);
  const posYs = items.map((i) => i.posY ?? 0);
  const widthPcts = items.map((i) => i.widthPct ?? 25);
  const zIndices = items.map((i) => i.zIndex ?? 1);

  await client.query(
    `INSERT INTO outfit_items
       (outfit_id, clothing_item_id, user_id, pos_x, pos_y, width_pct, z_index)
     SELECT $1, u.clothing_item_id, $2, u.pos_x, u.pos_y, u.width_pct, u.z_index
     FROM UNNEST($3::uuid[], $4::numeric[], $5::numeric[], $6::numeric[], $7::integer[])
       AS u(clothing_item_id, pos_x, pos_y, width_pct, z_index)`,
    [outfitId, userId, itemIds, posXs, posYs, widthPcts, zIndices]
  );
}

export async function findOutfitItemsForOutfits(outfitIds, userId, client = getPool()) {
  const itemMap = new Map();
  if (!outfitIds || outfitIds.length === 0) {
    return itemMap;
  }

  const { rows } = await client.query(
    `SELECT
       oi.outfit_id,
       oi.clothing_item_id,
       oi.pos_x,
       oi.pos_y,
       oi.width_pct,
       oi.z_index,
       c.name,
       c.category,
       c.color,
       c.image_public_id
     FROM outfit_items oi
     JOIN clothing_items c
       ON c.id = oi.clothing_item_id AND c.user_id = oi.user_id
     WHERE oi.outfit_id = ANY($1::uuid[]) AND oi.user_id = $2
     ORDER BY oi.outfit_id ASC, oi.z_index ASC, oi.added_at ASC, oi.clothing_item_id ASC`,
    [outfitIds, userId]
  );

  for (const row of rows) {
    const list = itemMap.get(row.outfit_id);
    if (list) {
      list.push(row);
    } else {
      itemMap.set(row.outfit_id, [row]);
    }
  }

  return itemMap;
}

export async function deleteOutfitForUser(outfitId, userId, client = getPool()) {
  const { rows } = await client.query(
    `DELETE FROM outfits
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [outfitId, userId]
  );
  return rows[0] ?? null;
}
