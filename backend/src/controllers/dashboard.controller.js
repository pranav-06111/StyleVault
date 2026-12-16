import { getPool } from '../config/db.js';
import { env } from '../config/env.js';
import { getDashboardSummary } from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardHandler = asyncHandler(async (req, res) => {
  const summary = await getDashboardSummary(
    { userId: req.user.id },
    {
      pool: req.app?.locals?.dbPool || getPool(),
      config: req.app?.locals?.config || env,
      mediaService: req.app?.locals?.mediaService,
    }
  );

  return sendSuccess(res, 200, summary);
});
