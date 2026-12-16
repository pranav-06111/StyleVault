import { getPool } from '../config/db.js';
import { env } from '../config/env.js';
import { findSessionById } from '../repositories/session.repo.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ACCESS_TOKEN_COOKIE } from '../utils/cookies.js';
import { verifyAccessToken } from '../utils/tokens.js';

/**
 * Authenticates requests using the HttpOnly access_token cookie
 * and verifies that the backing session in PostgreSQL has not been revoked.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE];
  if (!token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
  }

  const config = req.app?.locals?.config || env;
  const payload = verifyAccessToken(token, config);

  const pool = req.app?.locals?.dbPool || getPool();
  const session = await findSessionById(payload.sessionId, pool);

  if (
    !session ||
    session.user_id !== payload.userId ||
    session.revoked_at !== null ||
    new Date(session.expires_at) <= new Date()
  ) {
    throw new AppError(401, 'UNAUTHORIZED', 'Session is invalid or has been revoked.');
  }

  req.user = {
    id: payload.userId,
    sessionId: payload.sessionId,
    email: payload.email,
  };

  return next();
});
