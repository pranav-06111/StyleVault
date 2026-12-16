import { z } from 'zod';

export const updateProfileSchema = {
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, 'Name must be at least 2 characters.')
        .max(100, 'Name must be at most 100 characters.')
        .optional(),
      email: z
        .string()
        .trim()
        .toLowerCase()
        .email('Must be a valid email address.')
        .max(255, 'Email must be at most 255 characters.')
        .optional(),
      currentPassword: z.string().min(1, 'Current password cannot be empty.').optional(),
    })
    .strict()
    .refine((data) => data.name !== undefined || data.email !== undefined, {
      message: 'At least one updatable field (name or email) is required.',
    }),
};
