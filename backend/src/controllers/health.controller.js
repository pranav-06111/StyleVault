import { getHealthStatus } from '../services/health.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * GET /api/v1/health
 */
export const getHealth = asyncHandler(async (_req, res) => {
  const status = getHealthStatus();
  return sendSuccess(res, 200, status);
});
