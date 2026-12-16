import { env } from '../config/env.js';
import { redactSensitive } from '../utils/redact.js';

/**
 * Centralized Express error-handling middleware.
 * Formats all errors into the standard API_SPECIFICATION.md error envelope.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred.';
  let details = Array.isArray(err.details) ? err.details : [];

  // Handle malformed JSON bodies thrown by express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON request body.';
    details = [];
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request payload exceeds allowed size limit.';
    details = [];
  } else if (!err.isOperational) {
    if (!env.isTest) {
      console.error('Unhandled error:', {
        name: err?.name || 'Error',
        code: err?.code || null,
        message: redactSensitive(err?.message || 'Unknown error'),
      });
    }
    statusCode = 500;
    code = 'INTERNAL_SERVER_ERROR';
    message = 'An unexpected error occurred.';
    details = [];
  }

  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      details,
    },
  });
}
