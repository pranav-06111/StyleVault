import { env } from '../config/env.js';

/**
 * Returns basic API liveness metadata.
 * Database connectivity is intentionally reported as not_configured in Phase 4.
 */
export function getHealthStatus() {
  return {
    status: 'ok',
    service: 'stylevault-api',
    environment: env.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: 'not_configured',
  };
}
