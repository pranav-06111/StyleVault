import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import {
  ACCESS_TOKEN_COOKIE,
  CSRF_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from '../utils/cookies.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function extractOrigin(headerValue) {
  if (!headerValue) return null;
  try {
    return new URL(headerValue).origin;
  } catch {
    return null;
  }
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Protects state-changing cookie-authenticated requests against CSRF:
 * 1. Validates Origin / Referer against allowedOrigins when present.
 * 2. Enforces double-submit X-CSRF-Token header matching csrf_token cookie
 *    when SameSite=None (cross-site production) or when a CSRF header is provided.
 */
export function requireCsrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const config = req.app?.locals?.config || env;
  const requestOrigin = extractOrigin(req.get('origin')) || extractOrigin(req.get('referer'));

  if (requestOrigin && !config.allowedOrigins.includes(requestOrigin)) {
    return next(new AppError(403, 'CSRF_FORBIDDEN', 'Cross-site request origin is not allowed.'));
  }

  const hasAuthCookies =
    Boolean(req.cookies?.[ACCESS_TOKEN_COOKIE]) || Boolean(req.cookies?.[REFRESH_TOKEN_COOKIE]);

  if (hasAuthCookies) {
    const cookieToken = req.cookies?.[CSRF_TOKEN_COOKIE];
    const headerToken = req.get('x-csrf-token');

    if (config.cookieSameSite === 'none' || headerToken !== undefined) {
      if (!cookieToken || !headerToken || !timingSafeEqualStr(cookieToken, headerToken)) {
        return next(new AppError(403, 'CSRF_FORBIDDEN', 'Invalid or missing CSRF token.'));
      }
    }
  }

  return next();
}
