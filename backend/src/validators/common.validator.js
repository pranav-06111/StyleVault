import { z } from 'zod';

/**
 * Shared validation schemas reusable across upcoming API endpoints.
 */
export const uuidParamSchema = z.object({
  id: z.string().uuid('Must be a valid UUID.'),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});
