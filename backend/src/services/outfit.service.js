import { getPool, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import {
  createOutfitForUser,
  deleteOutfitForUser,
  findOutfitByIdForUser,
  findOutfitItemsForOutfits,
  findOutfitsByUser,
  setOutfitItemsForUser,
  updateOutfitForUser,
} from '../repositories/outfit.repo.js';
import { assertOwnedResource } from '../utils/ownership.js';
import * as defaultMediaService from './media.service.js';

function resolveDeps(deps = {}) {
  return {
    pool: deps.pool || getPool(),
    config: deps.config || env,
    mediaService: deps.mediaService || defaultMediaService,
  };
}

export function formatOutfitItem(
  row,
  { config = env, mediaService = defaultMediaService } = {}
) {
  return {
    clothingItemId: row.clothing_item_id,
    name: row.name,
    category: row.category,
    color: row.color,
    imageUrl: mediaService.getSignedImageUrl(row.image_public_id, { config }),
    posX: Number(row.pos_x),
    posY: Number(row.pos_y),
    widthPct: Number(row.width_pct),
    zIndex: Number(row.z_index),
  };
}

export function formatOutfit(
  outfitRow,
  itemRows = [],
  { config = env, mediaService = defaultMediaService } = {}
) {
  return {
    id: outfitRow.id,
    name: outfitRow.name,
    occasion: outfitRow.occasion,
    season: outfitRow.season,
    gender: outfitRow.gender,
    isFavourite: outfitRow.is_favourite,
    notes: outfitRow.notes,
    items: itemRows.map((row) => formatOutfitItem(row, { config, mediaService })),
    createdAt: outfitRow.created_at,
    updatedAt: outfitRow.updated_at,
  };
}

export async function createOutfit({ userId, payload }, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);
  const { items, ...outfitFields } = payload;

  const { outfit, itemRows } = await withTransaction(async (client) => {
    const created = await createOutfitForUser({ userId, ...outfitFields }, client);
    await setOutfitItemsForUser(created.id, userId, items, client);
    const itemMap = await findOutfitItemsForOutfits([created.id], userId, client);
    return { outfit: created, itemRows: itemMap.get(created.id) || [] };
  }, deps.pool);

  return formatOutfit(outfit, itemRows, deps);
}

export async function listOutfits(
  {
    userId,
    page = 1,
    limit = 12,
    search,
    occasion,
    season,
    gender,
    favourite,
    sort = 'newest',
  },
  rawDeps = {}
) {
  const deps = resolveDeps(rawDeps);
  const offset = (page - 1) * limit;

  const { outfits, total } = await findOutfitsByUser(
    userId,
    { limit, offset, search, occasion, season, gender, favourite, sort },
    deps.pool
  );

  const itemMap = await findOutfitItemsForOutfits(
    outfits.map((o) => o.id),
    userId,
    deps.pool
  );

  return {
    outfits: outfits.map((o) => formatOutfit(o, itemMap.get(o.id) || [], deps)),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getOutfitById({ userId, outfitId }, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);
  const outfit = assertOwnedResource(
    await findOutfitByIdForUser(outfitId, userId, deps.pool),
    'Outfit'
  );
  const itemMap = await findOutfitItemsForOutfits([outfit.id], userId, deps.pool);
  return formatOutfit(outfit, itemMap.get(outfit.id) || [], deps);
}

export async function updateOutfit({ userId, outfitId, payload }, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);
  const { items, ...fieldUpdates } = payload;

  const { outfit, itemRows } = await withTransaction(async (client) => {
    assertOwnedResource(
      await findOutfitByIdForUser(outfitId, userId, client, { forUpdate: true }),
      'Outfit'
    );

    if (items !== undefined) {
      await setOutfitItemsForUser(outfitId, userId, items, client);
    }

    let updatedOutfit;
    if (Object.keys(fieldUpdates).length > 0) {
      updatedOutfit = await updateOutfitForUser(outfitId, userId, fieldUpdates, client);
    } else {
      const { rows } = await client.query(
        `UPDATE outfits
         SET updated_at = NOW()
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [outfitId, userId]
      );
      updatedOutfit = rows[0] ?? null;
    }

    assertOwnedResource(updatedOutfit, 'Outfit');
    const itemMap = await findOutfitItemsForOutfits([outfitId], userId, client);
    return { outfit: updatedOutfit, itemRows: itemMap.get(outfitId) || [] };
  }, deps.pool);

  return formatOutfit(outfit, itemRows, deps);
}

export async function deleteOutfit({ userId, outfitId }, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);
  assertOwnedResource(await deleteOutfitForUser(outfitId, userId, deps.pool), 'Outfit');
  return { message: 'Outfit deleted.' };
}
