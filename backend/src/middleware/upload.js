import { fileTypeFromBuffer } from 'file-type';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { isValidImageStructure } from '../utils/imageValidation.js';

export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/**
 * Creates Multer + magic-byte validation middleware for single garment image uploads.
 */
export function uploadSingleImage({ fieldName = 'image', required = true } = {}) {
  return (req, res, next) => {
    const config = req.app?.locals?.config || env;

    const upload = multer({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: config.maxImageSizeBytes,
        files: 1,
        fields: 20,
        fieldSize: 16 * 1024,
        parts: 25,
      },
      fileFilter(_req, file, cb) {
        if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
          return cb(
            new AppError(
              400,
              'INVALID_FILE_TYPE',
              'Unsupported image format. Allowed types: JPEG, PNG, WebP.'
            )
          );
        }
        return cb(null, true);
      },
    }).single(fieldName);

    upload(req, res, async (err) => {
      if (err) {
        if (err instanceof AppError) {
          return next(err);
        }
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(
              new AppError(413, 'PAYLOAD_TOO_LARGE', 'Uploaded image exceeds the maximum allowed size.')
            );
          }
          return next(new AppError(400, 'UPLOAD_ERROR', err.message));
        }
        return next(err);
      }

      if (!req.file) {
        if (required) {
          return next(new AppError(400, 'VALIDATION_ERROR', 'Garment image file is required.'));
        }
        return next();
      }

      try {
        const detected = await fileTypeFromBuffer(req.file.buffer);
        if (!detected || !ALLOWED_IMAGE_MIME_TYPES.has(detected.mime)) {
          return next(
            new AppError(
              400,
              'INVALID_FILE_TYPE',
              'File content does not match a valid JPEG, PNG, or WebP image.'
            )
          );
        }

        if (!isValidImageStructure(req.file.buffer, detected.mime)) {
          return next(
            new AppError(
              400,
              'CORRUPTED_IMAGE',
              'Uploaded image appears corrupted or truncated.'
            )
          );
        }

        req.file.detectedMime = detected.mime;
        return next();
      } catch (detectErr) {
        return next(detectErr);
      }
    });
  };
}
