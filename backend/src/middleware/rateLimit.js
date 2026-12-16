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
