import crypto from 'node:crypto';
import cloudinaryClient from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Returns the normalized environment-specific Cloudinary asset prefix
 * (e.g., "stylevault/production", "stylevault/development", "stylevault/test").
 */
export function getAssetPrefix(config = env) {
  const prefix = config?.cloudinaryAssetPrefix || `stylevault/${config?.nodeEnv || 'development'}`;
  return String(prefix).replace(/\/+$/, '');
}

/**
 * Validates that a Cloudinary public_id belongs strictly to the current environment's
 * namespace (segment-boundary safe) before any deletion or cleanup operation.
 * In development mode only, legacy "stylevault/users/" assets are also permitted
 * while "stylevault/production/" and "stylevault/test/" are always rejected.
 */
export function assertValidDeletionNamespace(publicId, config = env) {
  if (typeof publicId !== 'string' || !publicId.trim() || publicId.includes('..') || publicId.includes('//')) {
    throw new AppError(400, 'INVALID_MEDIA_NAMESPACE', 'Invalid Cloudinary asset identifier.');
  }

  const normalized = publicId.trim();
  const activePrefix = getAssetPrefix(config);
  if (normalized.startsWith(`${activePrefix}/`)) {
    return normalized;
  }

  if (config?.nodeEnv === 'development' && normalized.startsWith('stylevault/users/')) {
    return normalized;
  }

  throw new AppError(
    400,
    'INVALID_MEDIA_NAMESPACE',
    `Refusing media deletion outside active namespace (${activePrefix}/).`
  );
}

/**
 * Uploads an image buffer to Cloudinary as an authenticated (private) asset
 * scoped under <cloudinaryAssetPrefix>/users/<userId>/.
 */
export async function uploadGarmentImage(
  { buffer, userId },
  { client = cloudinaryClient, config = env } = {}
) {
  if (!buffer || !userId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Image buffer and userId are required.');
  }

  const folder = `${getAssetPrefix(config)}/users/${userId}`;

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder,
        public_id: crypto.randomUUID(),
        resource_type: 'image',
        type: 'authenticated',
        overwrite: false,
      },
      (err, result) => {
        if (err || !result) {
          return reject(
            new AppError(502, 'MEDIA_UPLOAD_FAILED', 'Failed to upload image to media storage.')
          );
        }

        return resolve({
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );

    stream.end(buffer);
  });
}

/**
 * Generates a short-lived, expiring HTTPS URL for an authenticated Cloudinary asset
 * using private_download_url() (enforces expires_at on Cloudinary's free plan).
 */
export function getSignedImageUrl(
  publicId,
  { format = '', client = cloudinaryClient, config = env, ttlSeconds } = {}
) {
  if (!publicId) {
    return null;
  }

  const ttl = ttlSeconds ?? config.cloudinarySignedUrlTtlSeconds;
  if (!Number.isInteger(ttl) || ttl < 1 || ttl > 86400) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Signed URL TTL must be an integer between 1 and 86400 seconds.');
  }

  const expiresAt = Math.floor(Date.now() / 1000) + ttl;

  const url = client.utils.private_download_url(publicId, format, {
    resource_type: 'image',
    type: 'authenticated',
    expires_at: expiresAt,
  });

  return url.replace(/^http:\/\//i, 'https://');
}

/**
 * Deletes an authenticated image asset from Cloudinary by its public_id
 * after enforcing environment namespace isolation.
 */
export async function deleteGarmentImage(
  publicId,
  { client = cloudinaryClient, config = env } = {}
) {
  if (!publicId) {
    return null;
  }

  const validatedPublicId = assertValidDeletionNamespace(publicId, config);

  try {
    return await client.uploader.destroy(validatedPublicId, {
      resource_type: 'image',
      type: 'authenticated',
      invalidate: true,
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(502, 'MEDIA_DELETE_FAILED', 'Failed to delete image from media storage.');
  }
}
