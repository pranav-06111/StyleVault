import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { requireCsrfProtection } from './middleware/csrf.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import apiV1Routes from './routes/index.js';
import { AppError } from './utils/AppError.js';

/**
 * Creates and configures the Express application without binding a network port.
 * Separating app creation from server.js enables fast HTTP testing with supertest.
 */
export function createApp(config = env, options = {}) {
  const app = express();
  if (config.trustProxy !== false && config.trustProxy > 0) {
    app.set('trust proxy', config.trustProxy);
  }
  app.locals.config = config;
  if (options.dbPool) {
    app.locals.dbPool = options.dbPool;
  }
  if (options.authRateLimiter) {
    app.locals.authRateLimiter = options.authRateLimiter;
  }
  if (options.uploadRateLimiter) {
    app.locals.uploadRateLimiter = options.uploadRateLimiter;
  }
  if (options.mediaService) {
    app.locals.mediaService = options.mediaService;
  }

  app.use(helmet());

  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser clients (curl, server-to-server, supertest) with no Origin header
        if (!origin || config.allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError(403, 'CORS_FORBIDDEN', 'Origin not allowed by CORS policy.'));
      },
      credentials: true,
    })
  );

  if (config.isDevelopment) {
    app.use(morgan('dev'));
  }

  app.use(express.json({ limit: config.jsonBodyLimit }));
  app.use(express.urlencoded({ extended: true, limit: config.jsonBodyLimit }));
  app.use(cookieParser());
  app.use(requireCsrfProtection);

  app.use('/api/v1', apiV1Routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp(env);

export default app;
