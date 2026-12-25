import { getPool } from '../config/db.js';
import { env } from '../config/env.js';
import {
  getCurrentUser,
  loginUser,
  logoutSession,
  refreshSession,
  registerUser,
} from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ACCESS_TOKEN_COOKIE,
  clearAuthCookies,
  CSRF_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from '../utils/cookies.js';
import { generateCsrfToken } from '../utils/tokens.js';

function getContext(req) {
  return {
    pool: req.app?.locals?.dbPool || getPool(),
    config: req.app?.locals?.config || env,
  };
}

export const register = asyncHandler(async (req, res) => {
  const ctx = getContext(req);
  if (!ctx.config.allowRegistration) {
    throw new AppError(403, 'REGISTRATION_DISABLED', 'Public account registration is disabled.');
  }
  const { user, tokens } = await registerUser(
    {
      name: req.body.name,
      email: req.body.email,
      password: req.body.password,
      userAgent: req.get('user-agent') || null,
      ipAddress: req.ip || null,
    },
    ctx
  );

  setAuthCookies(res, tokens, ctx.config);
  return sendSuccess(res, 201, { user });
});

export const login = asyncHandler(async (req, res) => {
  const ctx = getContext(req);
  const { user, tokens } = await loginUser(
    {
      email: req.body.email,
      password: req.body.password,
      userAgent: req.get('user-agent') || null,
      ipAddress: req.ip || null,
    },
    ctx
  );

  setAuthCookies(res, tokens, ctx.config);
  return sendSuccess(res, 200, { user });
});

export const refresh = asyncHandler(async (req, res) => {
  const ctx = getContext(req);
  const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];

  try {
    const { tokens } = await refreshSession(
      {
        refreshToken,
        userAgent: req.get('user-agent') || null,
        ipAddress: req.ip || null,
      },
      ctx
    );

    setAuthCookies(res, tokens, ctx.config);
    return sendSuccess(res, 200, { message: 'Session refreshed.' });
  } catch (err) {
    clearAuthCookies(res, ctx.config);
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  const ctx = getContext(req);
  await logoutSession(
    {
      accessToken: req.cookies?.[ACCESS_TOKEN_COOKIE],
      refreshToken: req.cookies?.[REFRESH_TOKEN_COOKIE],
    },
    ctx
  );

  clearAuthCookies(res, ctx.config);
  return sendSuccess(res, 200, { message: 'Logged out successfully.' });
});

export const me = asyncHandler(async (req, res) => {
  const ctx = getContext(req);
  const user = await getCurrentUser(req.user.id, ctx);
  return sendSuccess(res, 200, { user });
});

export const csrf = asyncHandler(async (req, res) => {
  const config = req.app?.locals?.config || env;
  const csrfToken = generateCsrfToken();
  const secure = config.isProduction || config.cookieSameSite === 'none';

  res.cookie(CSRF_TOKEN_COOKIE, csrfToken, {
    httpOnly: true,
    secure,
    sameSite: config.cookieSameSite,
    path: '/',
    maxAge: config.jwtRefreshExpiresDays * 24 * 60 * 60 * 1000,
  });

  return sendSuccess(res, 200, { csrfToken });
});
