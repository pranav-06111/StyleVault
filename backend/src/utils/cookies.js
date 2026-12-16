import { env } from '../config/env.js';

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';
export const CSRF_TOKEN_COOKIE = 'csrf_token';

function parseDurationMs(durationStr, fallbackMs = 15 * 60 * 1000) {
  const match = /^(\d+)([smhd])$/.exec(String(durationStr).trim());
  if (!match) return fallbackMs;
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return value * multipliers[unit];
}

function getCookieSecurity(config) {
  const isSecure = config.isProduction || config.cookieSameSite === 'none';
  return {
    secure: isSecure,
    sameSite: config.cookieSameSite,
  };
}

/**
 * Sets HttpOnly access & refresh cookies plus a readable CSRF token cookie.
 */
export function setAuthCookies(res, { accessToken, refreshToken, csrfToken }, config = env) {
  const { secure, sameSite } = getCookieSecurity(config);
  const accessMaxAge = parseDurationMs(config.jwtAccessExpiresIn, 15 * 60 * 1000);
  const refreshMaxAge = config.jwtRefreshExpiresDays * 24 * 60 * 60 * 1000;

  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/api/v1',
    maxAge: accessMaxAge,
  });

  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/api/v1/auth',
    maxAge: refreshMaxAge,
  });

  if (csrfToken) {
    res.cookie(CSRF_TOKEN_COOKIE, csrfToken, {
      httpOnly: false,
      secure,
      sameSite,
      path: '/',
      maxAge: refreshMaxAge,
    });
  }
}

/**
 * Clears all authentication and CSRF cookies using matching attributes.
 */
export function clearAuthCookies(res, config = env) {
  const { secure, sameSite } = getCookieSecurity(config);

  res.clearCookie(ACCESS_TOKEN_COOKIE, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/api/v1',
  });

  res.clearCookie(REFRESH_TOKEN_COOKIE, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/api/v1/auth',
  });

  res.clearCookie(CSRF_TOKEN_COOKIE, {
    httpOnly: false,
    secure,
    sameSite,
    path: '/',
  });
}
