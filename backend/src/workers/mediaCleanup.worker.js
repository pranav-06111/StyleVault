import { closePool, getPool } from '../config/db.js';
import { retryPendingMediaCleanups } from '../services/clothing.service.js';
import { redactSensitive } from '../utils/redact.js';

const once = process.argv.includes('--once');
const intervalMs = Math.max(5000, Number(process.env.CLEANUP_WORKER_INTERVAL_MS || 60000));
const batchLimit = Math.min(100, Math.max(1, Number(process.env.CLEANUP_WORKER_BATCH_SIZE || 20)));

let shuttingDown = false;
let timer = null;

async function runCycle() {
  if (shuttingDown) return;
  try {
    const result = await retryPendingMediaCleanups({ limit: batchLimit }, { pool: getPool() });
    if (result.processed > 0) {
      console.log(
        `[media-cleanup-worker] processed=${result.processed} resolved=${result.resolved} skippedActive=${result.skippedActive} failed=${result.failed}`
      );
    }
  } catch (err) {
    console.error(
      '[media-cleanup-worker] cycle failed:',
      redactSensitive(err?.message || 'Unknown error')
    );
  }
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (timer) clearInterval(timer);
  console.log(`[media-cleanup-worker] Received ${signal}, shutting down...`);
  await closePool();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (once) {
  await runCycle();
  await closePool();
  process.exit(0);
} else {
  await runCycle();
  timer = setInterval(runCycle, intervalMs);
}
