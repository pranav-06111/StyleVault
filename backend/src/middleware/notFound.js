import { AppError } from '../utils/AppError.js';

/**
 * Handles requests to undefined routes with a standardized 404 error.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found.`));
}
