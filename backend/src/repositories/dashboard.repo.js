import { getPool } from '../config/db.js';
import { findOutfitItemsForOutfits } from './outfit.repo.js';

export const DASHBOARD_LIMITS = Object.freeze({
  recentClothing: 8,
  favouriteClothing: 8,
  recentOutfits: 6,
});

export async function getDashboardDataForUser(
  userId,
  {
    recentClothingLimit = DASHBOARD_LIMITS.recentClothing,
    favouriteClothingLimit = DASHBOARD_LIMITS.favouriteClothing,
    recentOutfitsLimit = DASHBOARD_LIMITS.recentOutfits,
  } = {},
  client = getPool()
) {
  const [
    clothingSummaryResult,
    categoryBreakdownResult,
    outfitCountResult,
    recentClothingResult,
    favouriteClothingResult,
    recentOutfitsResult,
  ] = await Promise.all([
    client.query(
      `SELECT
         COUNT(*)::int AS total_clothing_items,
         COUNT(*) FILTER (WHERE is_favourite = TRUE)::int AS total_favourites
       FROM clothing_items
       WHERE user_id = $1`,
      [userId]
    ),
    client.query(
      `SELECT category, COUNT(*)::int AS count
       FROM clothing_items
       WHERE user_id = $1
       GROUP BY category
       ORDER BY category ASC`,
      [userId]
    ),
    client.query(
      `SELECT COUNT(*)::int AS total_outfits
       FROM outfits
       WHERE user_id = $1`,
      [userId]
    ),
    client.query(
      `SELECT *
       FROM clothing_items
       WHERE user_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT $2`,
      [userId, recentClothingLimit]
    ),
    client.query(
      `SELECT *
       FROM clothing_items
       WHERE user_id = $1 AND is_favourite = TRUE
       ORDER BY updated_at DESC, created_at DESC, id DESC
       LIMIT $2`,
      [userId, favouriteClothingLimit]
    ),
    client.query(
      `SELECT
         o.*,
         (
           SELECT COUNT(*)::int
           FROM outfit_items oi
           WHERE oi.outfit_id = o.id AND oi.user_id = o.user_id
         ) AS item_count
       FROM outfits o
       WHERE o.user_id = $1
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT $2`,
      [userId, recentOutfitsLimit]
    ),
  ]);

  const recentOutfits = recentOutfitsResult.rows;
  const outfitItemMap = await findOutfitItemsForOutfits(
    recentOutfits.map((outfit) => outfit.id),
    userId,
    client
  );

  const byCategory = {};
  for (const row of categoryBreakdownResult.rows) {
    byCategory[row.category] = row.count;
  }

  return {
    stats: {
      totalClothingItems: clothingSummaryResult.rows[0]?.total_clothing_items ?? 0,
      totalOutfits: outfitCountResult.rows[0]?.total_outfits ?? 0,
      totalFavourites: clothingSummaryResult.rows[0]?.total_favourites ?? 0,
      byCategory,
    },
    recentClothing: recentClothingResult.rows,
    favouriteClothing: favouriteClothingResult.rows,
    recentOutfits: recentOutfits.map((outfit) => ({
      ...outfit,
      outfitItems: outfitItemMap.get(outfit.id) || [],
    })),
  };
}
