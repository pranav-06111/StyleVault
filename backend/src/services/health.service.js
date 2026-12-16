import { checkDatabaseHealth } from '../config/db.js';
import { env } from '../config/env.js';

/**
 * Checks API liveness and PostgreSQL connectivity.
 * Never exposes internal database error messages or connection strings.
 */
export async function getHealthStatus({
  databaseUrl = env.databaseUrl,
  environment = env.nodeEnv,
  dbCheck = checkDatabaseHealth,
} = {}) {
  const base = {
    service: 'stylevault-api',
    environment,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };

  if (!databaseUrl) {
    return {
      httpStatus: 200,
      healthy: true,
      payload: {
        ...base,
        status: 'ok',
        database: 'not_configured',
      },
    };
  }

  try {
    await dbCheck();
    return {
      httpStatus: 200,
      healthy: true,
      payload: {
        ...base,
        status: 'ok',
        database: 'connected',
      },
    };
  } catch {
    return {
      httpStatus: 503,
      healthy: false,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database connection is unavailable.',
        details: [],
      },
    };
  }
}
