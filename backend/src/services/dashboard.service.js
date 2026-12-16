import { getPool } from '../config/db.js';
import { env } from '../config/env.js';
import { getDashboardDataForUser } from '../repositories/dashboard.repo.js';
import { findTagsForClothingIdsForUser } from '../repositories/tag.repo.js';
import { formatClothingItem } from './clothing.service.js';
import * as defaultMediaService from './media.service.js';
import { formatOutfitItem } from './outfit.service.js';

function resolveDeps(deps = {}) {
  return {
    pool: deps.pool || getPool(),
    config: deps.config || env,
    mediaService: deps.mediaService || defaultMediaService,
  };
}

export async function getDashboardSummary({ userId }, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);
  const dashboard = await getDashboardDataForUser(userId, {}, deps.pool);

  const uniqueClothingIds = [
    ...new Set([
      ...dashboard.recentClothing.map((item) => item.id),
      ...dashboard.favouriteClothing.map((item) => item.id),
    ]),
  ];

  const tagMap = await findTagsForClothingIdsForUser(uniqueClothingIds, userId, deps.pool);

  return {
    stats: dashboard.stats,
    recentClothing: dashboard.recentClothing.map((item) =>
      formatClothingItem(item, tagMap.get(item.id) || [], deps)
    ),
    favouriteClothing: dashboard.favouriteClothing.map((item) =>
      formatClothingItem(item, tagMap.get(item.id) || [], deps)
    ),
    recentOutfits: dashboard.recentOutfits.map((outfit) => ({
      id: outfit.id,
      name: outfit.name,
      occasion: outfit.occasion,
      season: outfit.season,
      gender: outfit.gender,
      isFavourite: outfit.is_favourite,
      itemCount: outfit.item_count,
      items: outfit.outfitItems.map((row) => formatOutfitItem(row, deps)),
      createdAt: outfit.created_at,
      updatedAt: outfit.updated_at,
    })),
  };
}
