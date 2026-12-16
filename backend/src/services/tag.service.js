import { getPool } from '../config/db.js';
import { listTagsForUser, syncClothingTagsForUser } from '../repositories/tag.repo.js';

export function normalizeTagNames(tags = []) {
  const seen = new Set();
  const normalized = [];

  for (const raw of tags) {
    if (typeof raw !== 'string') continue;
    const clean = raw.trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    normalized.push(clean);
  }

  return normalized.sort((a, b) => a.localeCompare(b));
}

export async function getUserTags(userId, client = getPool()) {
  return listTagsForUser(userId, client);
}

export async function setClothingTags({ clothingItemId, userId, tags }, client = getPool()) {
  const normalized = normalizeTagNames(tags);
  return syncClothingTagsForUser(clothingItemId, userId, normalized, client);
}
