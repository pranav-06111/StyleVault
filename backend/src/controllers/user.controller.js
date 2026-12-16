import { getPool } from '../config/db.js';
import { env } from '../config/env.js';
import { changePassword } from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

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
