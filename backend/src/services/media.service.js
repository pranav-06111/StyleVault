import crypto from 'node:crypto';
import cloudinaryClient from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Uploads an image buffer to Cloudinary as an authenticated (private) asset
 * scoped under stylevault/users/<userId>/.
 */
export async function uploadGarmentImage(
  { buffer, userId },
  { client = cloudinaryClient } = {}
) {
  if (!buffer || !userId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Image buffer and userId are required.');
  }

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder: `stylevault/users/${userId}`,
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
 * Deletes an authenticated image asset from Cloudinary by its public_id.
 */
export async function deleteGarmentImage(publicId, { client = cloudinaryClient } = {}) {
  if (!publicId) {
    return null;
  }

  try {
    return await client.uploader.destroy(publicId, {
      resource_type: 'image',
      type: 'authenticated',
      invalidate: true,
    });
  } catch {
    throw new AppError(502, 'MEDIA_DELETE_FAILED', 'Failed to delete image from media storage.');
  }
}
