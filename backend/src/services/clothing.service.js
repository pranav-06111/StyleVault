import { getPool, mapDatabaseError, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import {
  createClothingItem,
  deleteClothingItemForUser,
  findClothingItemByIdForUser,
  findClothingItemsByUser,
  isClothingItemUsedInOutfits,
  updateClothingItemForUser,
} from '../repositories/clothing.repo.js';
import {
  enqueueMediaCleanup,
  findPendingMediaCleanups,
  markMediaCleanupResolved,
  recordMediaCleanupFailure,
} from '../repositories/mediaCleanup.repo.js';
import { AppError } from '../utils/AppError.js';
import { assertOwnedResource } from '../utils/ownership.js';
import { redactSensitive } from '../utils/redact.js';
import * as defaultMediaService from './media.service.js';

function resolveDeps(deps = {}) {
  return {
    pool: deps.pool || getPool(),
    config: deps.config || env,
    mediaService: deps.mediaService || defaultMediaService,
  };
}

export function formatClothingItem(row, { config = env, mediaService = defaultMediaService } = {}) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    color: row.color,
    fit: row.fit,
    brand: row.brand,
    gender: row.gender,
    season: row.season,
    isFavourite: row.is_favourite,
    notes: row.notes,
    imageUrl: mediaService.getSignedImageUrl(row.image_public_id, { config }),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function safeDeleteWithCleanupQueue(publicId, reason, { pool, mediaService }) {
  if (!publicId) {
    return { deleted: false, queued: false };
  }

  try {
    await mediaService.deleteGarmentImage(publicId);
    return { deleted: true, queued: false };
  } catch (err) {
    try {
      await enqueueMediaCleanup({ publicId, reason, lastError: err?.message }, pool);
      return { deleted: false, queued: true };
    } catch (queueErr) {
      if (!env.isTest) {
        console.error(
          'Failed to enqueue orphaned media cleanup:',
          redactSensitive(queueErr?.message || 'Unknown error')
        );
      }
      return { deleted: false, queued: false };
    }
  }
}

export async function createClothing({ userId, metadata, file }, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);
  const uploaded = await deps.mediaService.uploadGarmentImage({
    buffer: file.buffer,
    userId,
  });

  try {
    const created = await createClothingItem(
      {
        userId,
        ...metadata,
        imagePublicId: uploaded.publicId,
      },
      deps.pool
    );
    return formatClothingItem(created, deps);
  } catch (err) {
    await safeDeleteWithCleanupQueue(uploaded.publicId, 'create_rollback', deps);
    throw mapDatabaseError(err);
  }
}

export async function listClothing({ userId, page = 1, limit = 12 }, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);
  const offset = (page - 1) * limit;
  const { items, total } = await findClothingItemsByUser(userId, { limit, offset }, deps.pool);

  return {
    items: items.map((row) => formatClothingItem(row, deps)),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getClothingById({ userId, itemId }, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);
  const item = await findClothingItemByIdForUser(itemId, userId, deps.pool);
  assertOwnedResource(item, 'Clothing item');
  return formatClothingItem(item, deps);
}

export async function updateClothing({ userId, itemId, updates, file }, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);
  const existing = assertOwnedResource(
    await findClothingItemByIdForUser(itemId, userId, deps.pool),
    'Clothing item'
  );

  let uploaded = null;
  if (file) {
    uploaded = await deps.mediaService.uploadGarmentImage({
      buffer: file.buffer,
      userId,
    });
  }

  const dbUpdates = { ...updates };
  if (uploaded) {
    dbUpdates.imagePublicId = uploaded.publicId;
  }

  let updated;
  try {
    updated = await updateClothingItemForUser(itemId, userId, dbUpdates, deps.pool);
  } catch (err) {
    if (uploaded) {
      await safeDeleteWithCleanupQueue(uploaded.publicId, 'replace_rollback', deps);
    }
    throw mapDatabaseError(err);
  }

  if (!updated) {
    if (uploaded) {
      await safeDeleteWithCleanupQueue(uploaded.publicId, 'replace_rollback', deps);
    }
    assertOwnedResource(null, 'Clothing item');
  }

  if (uploaded && existing.image_public_id && existing.image_public_id !== uploaded.publicId) {
    await safeDeleteWithCleanupQueue(existing.image_public_id, 'replace_old_image', deps);
  }

  return formatClothingItem(updated, deps);
}

export async function deleteClothing({ userId, itemId }, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);

  const deleted = await withTransaction(async (client) => {
    assertOwnedResource(
      await findClothingItemByIdForUser(itemId, userId, client),
      'Clothing item'
    );

    const inUse = await isClothingItemUsedInOutfits(itemId, userId, client);
    if (inUse) {
      throw new AppError(
        409,
        'CLOTHING_IN_USE',
        'Cannot delete clothing item because it is used in one or more outfits. Remove it from those outfits first.'
      );
    }

    return assertOwnedResource(
      await deleteClothingItemForUser(itemId, userId, client),
      'Clothing item'
    );
  }, deps.pool);

  await safeDeleteWithCleanupQueue(deleted.image_public_id, 'item_deleted', deps);

  return { message: 'Clothing item deleted.' };
}

export async function retryPendingMediaCleanups({ limit = 20 } = {}, rawDeps = {}) {
  const deps = resolveDeps(rawDeps);
  const pending = await findPendingMediaCleanups(limit, deps.pool);

  let resolved = 0;
  let failed = 0;

  for (const entry of pending) {
    try {
      await deps.mediaService.deleteGarmentImage(entry.public_id);
      await markMediaCleanupResolved(entry.id, deps.pool);
      resolved += 1;
    } catch (err) {
      await recordMediaCleanupFailure(entry.id, err?.message, deps.pool);
      failed += 1;
    }
  }

  return {
    processed: pending.length,
    resolved,
    failed,
  };
}
