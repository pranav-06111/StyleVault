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

export const CLOTHING_SORT_OPTIONS = ['newest', 'oldest', 'name_asc'];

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
}, z.boolean({ error: 'Value must be a boolean.' }).optional());

const optionalTrimmedQueryString = (maxLength, fieldLabel, { lowercase = false } = {}) =>
  z.preprocess(
    (val) => {
      if (val === undefined) return undefined;
      if (typeof val === 'string') {
        const trimmed = val.trim();
        if (trimmed === '') return undefined;
        return lowercase ? trimmed.toLowerCase() : trimmed;
      }
      return val;
    },
    z.string().max(maxLength, `${fieldLabel} must be at most ${maxLength} characters.`).optional()
  );

const optionalTagsSchema = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;

    let rawList = val;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed === '') return [];
      if (trimmed.startsWith('[')) {
        try {
          rawList = JSON.parse(trimmed);
        } catch {
          return val;
        }
      } else {
        rawList = trimmed.split(',');
      }
    }

    if (!Array.isArray(rawList)) {
      return val;
    }

    const cleaned = [];
    for (const item of rawList) {
      if (typeof item !== 'string') {
        return val;
      }
      const normalized = item.trim().toLowerCase();
      if (normalized) {
        cleaned.push(normalized);
      }
    }

    return [...new Set(cleaned)];
  },
  z
    .array(
      z
        .string()
        .trim()
        .min(1, 'Tag name cannot be empty.')
        .max(50, 'Each tag must be at most 50 characters.')
    )
    .max(15, 'At most 15 tags are allowed per clothing item.')
    .optional()
);

export const listClothingSchema = {
  query: paginationQuerySchema
    .extend({
      search: optionalTrimmedQueryString(100, 'Search query'),
      category: z
        .enum(CLOTHING_CATEGORIES, {
          error: `Category must be one of: ${CLOTHING_CATEGORIES.join(', ')}.`,
        })
        .optional(),
      color: optionalTrimmedQueryString(50, 'Color', { lowercase: true }),
      fit: z
        .enum(CLOTHING_FITS, {
          error: `Fit must be one of: ${CLOTHING_FITS.join(', ')}.`,
        })
        .optional(),
      season: z
        .enum(CLOTHING_SEASONS, {
          error: `Season must be one of: ${CLOTHING_SEASONS.join(', ')}.`,
        })
        .optional(),
      gender: z
        .enum(CLOTHING_GENDERS, {
          error: `Gender must be one of: ${CLOTHING_GENDERS.join(', ')}.`,
        })
        .optional(),
      favourite: optionalBooleanFromForm,
      tag: optionalTrimmedQueryString(50, 'Tag', { lowercase: true }),
      sort: z
        .enum(CLOTHING_SORT_OPTIONS, {
          error: `Sort must be one of: ${CLOTHING_SORT_OPTIONS.join(', ')}.`,
        })
        .default('newest'),
    })
    .strict(),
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
      tags: optionalTagsSchema,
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
      tags: optionalTagsSchema,
      notes: optionalNullableString(500, 'Notes'),
    })
    .strict(),
};
