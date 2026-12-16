import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

/**
 * Signs a short-lived HS256 JWT access token containing user and session IDs.
 */
export function signAccessToken({ userId, sessionId, email }, config = env) {
  return jwt.sign(
    {
      sid: sessionId,
      email,
    },
    config.jwtAccessSecret,
    {
      algorithm: 'HS256',
      expiresIn: config.jwtAccessExpiresIn,
      issuer: config.jwtIssuer,
      audience: config.jwtAudience,
      subject: userId,
    }
  );
}

/**
 * Verifies an HS256 JWT access token, enforcing algorithm, issuer, audience,
 * expiration, and required sub/sid claims.
 */
export function verifyAccessToken(token, config = env) {
  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret, {
      algorithms: ['HS256'],
      issuer: config.jwtIssuer,
      audience: config.jwtAudience,
    });

    if (!decoded || typeof decoded !== 'object' || !decoded.sub || !decoded.sid) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid access token claims.');
    }

    return {
      userId: decoded.sub,
      sessionId: decoded.sid,
      email: decoded.email,
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired access token.');
  }
}

/**
 * Generates a high-entropy opaque refresh token.
 */
export function generateRefreshToken() {
  return crypto.randomBytes(48).toString('base64url');
}

/**
 * Computes the SHA-256 hex digest of a refresh token for database storage.
 */
export function hashRefreshToken(refreshToken) {
  return crypto.createHash('sha256').update(refreshToken, 'utf8').digest('hex');
}

/**
 * Generates a random CSRF token for double-submit cookie protection.
 */
export function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}
