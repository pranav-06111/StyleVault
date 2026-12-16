import { z } from 'zod';
import { CLOTHING_GENDERS, CLOTHING_SEASONS } from './clothing.validator.js';
import { paginationQuerySchema, uuidParamSchema } from './common.validator.js';

export const OUTFIT_OCCASIONS = [
  'casual',
  'everyday',
  'formal',
  'work',
  'streetwear',
  'occasionwear',
  'ethnic_wear',
  'gallery',
  'travel',
];

export const OUTFIT_SEASONS = CLOTHING_SEASONS;
export const OUTFIT_GENDERS = CLOTHING_GENDERS;
export const OUTFIT_SORT_OPTIONS = ['newest', 'oldest', 'name_asc', 'most_pieces'];
export const MAX_OUTFIT_ITEMS = 12;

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

const optionalQueryBoolean = z.preprocess((val) => {
  if (val === undefined || val === '') return undefined;
  if (val === true || val === 'true') return true;
  if (val === false || val === 'false') return false;
  return val;
}, z.boolean({ error: 'favourite must be a boolean.' }).optional());

const optionalTrimmedSearch = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? undefined : trimmed;
    }
    return val;
  },
  z.string().max(100, 'Search query must be at most 100 characters.').optional()
);

const round2 = (num) => Math.round(num * 100) / 100;

export const outfitItemCanvasSchema = z
  .object({
    clothingItemId: z.string().uuid('clothingItemId must be a valid UUID.'),
    posX: z
      .number({ error: 'posX must be a number.' })
      .finite('posX must be a finite number.')
      .min(0, 'posX must be at least 0.')
      .max(100, 'posX must be at most 100.')
      .transform(round2)
      .default(0),
    posY: z
      .number({ error: 'posY must be a number.' })
      .finite('posY must be a finite number.')
      .min(0, 'posY must be at least 0.')
      .max(100, 'posY must be at most 100.')
      .transform(round2)
      .default(0),
    widthPct: z
      .number({ error: 'widthPct must be a number.' })
      .finite('widthPct must be a finite number.')
      .gt(0, 'widthPct must be greater than 0.')
      .max(100, 'widthPct must be at most 100.')
      .transform(round2)
      .default(25),
    zIndex: z
      .number({ error: 'zIndex must be a number.' })
      .int('zIndex must be an integer.')
      .min(0, 'zIndex must be at least 0.')
      .max(1000, 'zIndex must be at most 1000.')
      .default(1),
  })
  .strict();

const outfitItemsArraySchema = z
  .array(outfitItemCanvasSchema, { error: 'items must be an array.' })
  .min(1, 'An outfit must contain at least one clothing item.')
  .max(MAX_OUTFIT_ITEMS, `An outfit can contain at most ${MAX_OUTFIT_ITEMS} clothing items.`)
  .refine(
    (items) => new Set(items.map((item) => item.clothingItemId)).size === items.length,
    'Duplicate clothingItemId values are not allowed in an outfit.'
  );

export const outfitIdParamSchema = {
  params: uuidParamSchema.strict(),
};

export const listOutfitsSchema = {
  query: paginationQuerySchema
    .extend({
      search: optionalTrimmedSearch,
      occasion: z
        .enum(OUTFIT_OCCASIONS, {
          error: `Occasion must be one of: ${OUTFIT_OCCASIONS.join(', ')}.`,
        })
        .optional(),
      season: z
        .enum(OUTFIT_SEASONS, {
          error: `Season must be one of: ${OUTFIT_SEASONS.join(', ')}.`,
        })
        .optional(),
      gender: z
        .enum(OUTFIT_GENDERS, {
          error: `Gender must be one of: ${OUTFIT_GENDERS.join(', ')}.`,
        })
        .optional(),
      favourite: optionalQueryBoolean,
      sort: z
        .enum(OUTFIT_SORT_OPTIONS, {
          error: `Sort must be one of: ${OUTFIT_SORT_OPTIONS.join(', ')}.`,
        })
        .default('newest'),
    })
    .strict(),
};

export const createOutfitSchema = {
  body: z
    .object({
      name: z
        .string({ error: 'Outfit name is required.' })
        .trim()
        .min(1, 'Outfit name is required.')
        .max(120, 'Outfit name must be at most 120 characters.'),
      occasion: z.enum(OUTFIT_OCCASIONS, {
        error: `Occasion must be one of: ${OUTFIT_OCCASIONS.join(', ')}.`,
      }),
      season: z
        .enum(OUTFIT_SEASONS, {
          error: `Season must be one of: ${OUTFIT_SEASONS.join(', ')}.`,
        })
        .default('all_season'),
      gender: optionalNullableEnum(OUTFIT_GENDERS, 'Gender'),
      isFavourite: z.boolean({ error: 'isFavourite must be a boolean.' }).default(false),
      notes: optionalNullableString(500, 'Notes'),
      items: outfitItemsArraySchema,
    })
    .strict(),
};

export const updateOutfitSchema = {
  params: uuidParamSchema.strict(),
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(1, 'Outfit name cannot be empty.')
        .max(120, 'Outfit name must be at most 120 characters.')
        .optional(),
      occasion: z
        .enum(OUTFIT_OCCASIONS, {
          error: `Occasion must be one of: ${OUTFIT_OCCASIONS.join(', ')}.`,
        })
        .optional(),
      season: z
        .enum(OUTFIT_SEASONS, {
          error: `Season must be one of: ${OUTFIT_SEASONS.join(', ')}.`,
        })
        .optional(),
      gender: optionalNullableEnum(OUTFIT_GENDERS, 'Gender'),
      isFavourite: z.boolean({ error: 'isFavourite must be a boolean.' }).optional(),
      notes: optionalNullableString(500, 'Notes'),
      items: outfitItemsArraySchema.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one updatable field or items array is required.',
    }),
};
