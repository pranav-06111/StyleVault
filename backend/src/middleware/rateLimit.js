import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

/**
 * Creates a rate limiter for authentication endpoints (login/register/refresh).
 */
export function createAuthRateLimiter(config = env) {
  return rateLimit({
    windowMs: config.authRateLimitWindowMs,
    limit: config.authRateLimitMax,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler(_req, res) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: 'Too many authentication attempts. Please try again later.',
          details: [],
        },
      });
    },
  });
}

export const authRateLimiter = createAuthRateLimiter(env);

/**
 * Creates a rate limiter for garment image upload and replacement endpoints.
 */
export function createUploadRateLimiter(config = env) {
  return rateLimit({
    windowMs: config.authRateLimitWindowMs,
    limit: config.uploadRateLimitMax ?? 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler(_req, res) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: 'Too many image upload requests. Please try again later.',
          details: [],
        },
      });
    },
  });
}

export function dynamicUploadRateLimiter(req, res, next) {
  const limiter = req.app?.locals?.uploadRateLimiter;
  if (limiter) {
    return limiter(req, res, next);
  }
  return defaultUploadRateLimiter(req, res, next);
}

const defaultUploadRateLimiter = createUploadRateLimiter(env);
