import { z } from 'zod';
import { paginationQuerySchema, uuidParamSchema } from './common.validator.js';

export const CLOTHING_CATEGORIES = [
  'tops',
  'bottoms',
  'outerwear',
  'dresses',
  'ethnic_wear',
  'footwear',
  'accessories',
];

export const CLOTHING_FITS = [
  'slim',
  'regular',
  'tailored',
  'relaxed',
  'oversized',
  'draped',
  'cropped',
];

export const CLOTHING_SEASONS = ['all_season', 'autumn_winter', 'spring_summer'];

export const CLOTHING_GENDERS = ['unisex', 'womens', 'mens'];

const optionalNullableString = (maxLength, fieldLabel) =>
  z.preprocess(
    (val) => {
      if (val === undefined) return undefined;
      if (val === null) return null;
      if (typeof val === 'string') {
        const trimmed = val.trim();
        return trimmed === '' ? null : trimmed;
      }
      return val;
    },
    z.string().max(maxLength, `${fieldLabel} must be at most ${maxLength} characters.`).nullable().optional()
  );

const optionalNullableEnum = (values, fieldLabel) =>
  z.preprocess(
    (val) => {
      if (val === undefined) return undefined;
      if (val === null) return null;
      if (typeof val === 'string' && val.trim() === '') return null;
      return val;
    },
    z
      .enum(values, {
        error: `${fieldLabel} must be one of: ${values.join(', ')}.`,
      })
      .nullable()
      .optional()
  );

const optionalBooleanFromForm = z.preprocess((val) => {
  if (val === undefined || val === '') return undefined;
  if (val === true || val === 'true') return true;
  if (val === false || val === 'false') return false;
  return val;
}, z.boolean({ error: 'isFavourite must be a boolean.' }).optional());

export const listClothingSchema = {
  query: paginationQuerySchema.strict(),
};

export const clothingIdParamSchema = {
  params: uuidParamSchema.strict(),
};

export const createClothingSchema = {
  body: z
    .object({
      name: z
        .string({ error: 'Name is required.' })
        .trim()
        .min(1, 'Name is required.')
        .max(120, 'Name must be at most 120 characters.'),
      category: z.enum(CLOTHING_CATEGORIES, {
        error: `Category must be one of: ${CLOTHING_CATEGORIES.join(', ')}.`,
      }),
      color: z
        .string({ error: 'Color is required.' })
        .trim()
        .min(1, 'Color is required.')
        .max(50, 'Color must be at most 50 characters.'),
      fit: z.enum(CLOTHING_FITS, {
        error: `Fit must be one of: ${CLOTHING_FITS.join(', ')}.`,
      }),
      brand: optionalNullableString(100, 'Brand'),
      gender: optionalNullableEnum(CLOTHING_GENDERS, 'Gender'),
      season: z
        .enum(CLOTHING_SEASONS, {
          error: `Season must be one of: ${CLOTHING_SEASONS.join(', ')}.`,
        })
        .default('all_season'),
      isFavourite: optionalBooleanFromForm.default(false),
      notes: optionalNullableString(500, 'Notes'),
    })
    .strict(),
};

export const updateClothingSchema = {
  params: uuidParamSchema.strict(),
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(1, 'Name cannot be empty.')
        .max(120, 'Name must be at most 120 characters.')
        .optional(),
      category: z
        .enum(CLOTHING_CATEGORIES, {
          error: `Category must be one of: ${CLOTHING_CATEGORIES.join(', ')}.`,
        })
        .optional(),
      color: z
        .string()
        .trim()
        .min(1, 'Color cannot be empty.')
        .max(50, 'Color must be at most 50 characters.')
        .optional(),
      fit: z
        .enum(CLOTHING_FITS, {
          error: `Fit must be one of: ${CLOTHING_FITS.join(', ')}.`,
        })
        .optional(),
      brand: optionalNullableString(100, 'Brand'),
      gender: optionalNullableEnum(CLOTHING_GENDERS, 'Gender'),
      season: z
        .enum(CLOTHING_SEASONS, {
          error: `Season must be one of: ${CLOTHING_SEASONS.join(', ')}.`,
        })
        .optional(),
      isFavourite: optionalBooleanFromForm,
      notes: optionalNullableString(500, 'Notes'),
    })
    .strict(),
};
