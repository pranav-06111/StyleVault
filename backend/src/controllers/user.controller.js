import { getPool } from '../config/db.js';
import { env } from '../config/env.js';
import { changePassword } from '../services/auth.service.js';
import { updateProfile } from '../services/user.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ACCESS_TOKEN_COOKIE } from '../utils/cookies.js';

export const updateMe = asyncHandler(async (req, res) => {
  const pool = req.app?.locals?.dbPool || getPool();
  const config = req.app?.locals?.config || env;

  const { user, accessToken } = await updateProfile(
    {
      userId: req.user.id,
      currentSessionId: req.user.sessionId,
      name: req.body.name,
      email: req.body.email,
      currentPassword: req.body.currentPassword,
    },
    { pool, config }
  );

  if (accessToken) {
    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      httpOnly: true,
      secure: config.isProduction || config.cookieSameSite === 'none',
      sameSite: config.cookieSameSite,
      path: '/api/v1',
      maxAge: 15 * 60 * 1000,
    });
  }

  return sendSuccess(res, 200, { user });
});

export const updateMyPassword = asyncHandler(async (req, res) => {
  const pool = req.app?.locals?.dbPool || getPool();
  const config = req.app?.locals?.config || env;

  await changePassword(
    {
      userId: req.user.id,
      currentSessionId: req.user.sessionId,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    },
    { pool, config }
  );

  return sendSuccess(res, 200, {
    message: 'Password updated. Other active sessions have been revoked.',
  });
});
