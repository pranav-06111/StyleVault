import { AppError } from '../utils/AppError.js';

/**
 * Validates req.body, req.query, and/or req.params against Zod schemas.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const issues = [];

    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          issues.push({
            field: [part, ...issue.path].join('.'),
            message: issue.message,
          });
        }
      } else if (part === 'query') {
        Object.defineProperty(req, 'query', {
          value: result.data,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      } else {
        req[part] = result.data;
      }
    }

    if (issues.length > 0) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Invalid input provided.', issues));
    }

    return next();
  };
}
