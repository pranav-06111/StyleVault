import { getPool } from '../config/db.js';
import { assertAllOwnedIds, assertOwnedResource } from '../utils/ownership.js';
import { findClothingIdsOwnedByUser } from './clothing.repo.js';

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

export async function findOutfitByIdForUser(outfitId, userId, client = getPool()) {
  const { rows } = await client.query(
    `SELECT *
     FROM outfits
     WHERE id = $1 AND user_id = $2
     LIMIT 1`,
    [outfitId, userId]
  );
  return rows[0] ?? null;
}

export async function setOutfitItemsForUser(outfitId, userId, items, client) {
  const outfit = await findOutfitByIdForUser(outfitId, userId, client);
  assertOwnedResource(outfit, 'Outfit');

  const itemIds = items.map((i) => i.clothingItemId);
  const owned = await findClothingIdsOwnedByUser(itemIds, userId, client);
  assertAllOwnedIds(itemIds, owned, 'Clothing item');

  await client.query('DELETE FROM outfit_items WHERE outfit_id = $1 AND user_id = $2', [
    outfitId,
    userId,
  ]);

  for (const item of items) {
    await client.query(
      `INSERT INTO outfit_items (outfit_id, clothing_item_id, user_id, pos_x, pos_y, width_pct, z_index)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        outfitId,
        item.clothingItemId,
        userId,
        item.posX ?? 0,
        item.posY ?? 0,
        item.widthPct ?? 25,
        item.zIndex ?? 1,
      ]
    );
  }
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
