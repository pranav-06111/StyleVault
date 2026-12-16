import app from './app.js';
import { closePool } from './config/db.js';
import { env } from './config/env.js';

const server = app.listen(env.port, () => {
  console.log(`StyleVault API listening on port ${env.port} (${env.nodeEnv})`);
});

server.requestTimeout = 30_000;
server.headersTimeout = 15_000;

let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n${signal} received. Closing StyleVault API server...`);

  server.close(async (err) => {
    if (err) {
      console.error('Error during HTTP server shutdown:', err);
      process.exit(1);
    }

    try {
      await closePool();
      console.log('HTTP server and PostgreSQL pool closed cleanly.');
      process.exit(0);
    } catch (poolErr) {
      console.error('Error closing PostgreSQL pool:', poolErr.message);
      process.exit(1);
    }
  });

  setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
