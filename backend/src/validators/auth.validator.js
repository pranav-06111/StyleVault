import { z } from 'zod';

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Must be a valid email address.')
  .max(255, 'Email must be at most 255 characters.');

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .refine(
    (val) => Buffer.byteLength(val, 'utf8') <= 72,
    'Password must not exceed 72 bytes.'
  )
  .refine(
    (val) => val.length >= 12 || (/[A-Z]/.test(val) && /[0-9]/.test(val)),
    'Use at least 12 characters for a passphrase, or 8+ characters with an uppercase letter and a number.'
  );

export const registerSchema = {
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(100, 'Name must be at most 100 characters.'),
    email: emailSchema,
    password: strongPasswordSchema,
  }),
};

export const loginSchema = {
  body: z.object({
    email: emailSchema,
    password: z
      .string()
      .min(1, 'Password is required.')
      .refine(
        (val) => Buffer.byteLength(val, 'utf8') <= 72,
        'Password must not exceed 72 bytes.'
      ),
  }),
};

export const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required.'),
      newPassword: strongPasswordSchema,
      confirmPassword: z.string().min(1, 'Password confirmation is required.'),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      path: ['confirmPassword'],
      message: 'Passwords do not match.',
    })
    .refine((data) => data.newPassword !== data.currentPassword, {
      path: ['newPassword'],
      message: 'New password must be different from current password.',
    }),
};
