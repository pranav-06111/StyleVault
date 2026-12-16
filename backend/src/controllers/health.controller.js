import { getHealthStatus } from '../services/health.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * GET /api/v1/health
 */
export const getHealth = asyncHandler(async (req, res) => {
  const config = req.app?.locals?.config;
  const overrides = req.app?.locals?.healthOverrides || {};
  const result = await getHealthStatus({
    ...(config ? { databaseUrl: config.databaseUrl, environment: config.nodeEnv } : {}),
    ...overrides,
  });

  if (!result.healthy) {
    return res.status(result.httpStatus).json({
      success: false,
      error: result.error,
    });
  }

  return sendSuccess(res, result.httpStatus, result.payload);
});
