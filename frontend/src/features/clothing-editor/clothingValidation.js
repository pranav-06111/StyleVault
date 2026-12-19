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

export const CATEGORY_OPTIONS = [
  { value: 'outerwear', label: 'Outerwear' },
  { value: 'tops', label: 'Tops' },
  { value: 'bottoms', label: 'Bottoms' },
  { value: 'dresses', label: 'Dresses' },
  { value: 'ethnic_wear', label: 'Ethnic Wear' },
  { value: 'footwear', label: 'Footwear' },
  { value: 'accessories', label: 'Accessories' },
];

export const GENDER_OPTIONS = [
  { value: 'unisex', label: 'Unisex' },
  { value: 'womens', label: "Women's" },
  { value: 'mens', label: "Men's" },
];

export const FIT_OPTIONS = [
  { value: 'slim', label: 'Slim' },
  { value: 'regular', label: 'Regular' },
  { value: 'tailored', label: 'Tailored' },
  { value: 'relaxed', label: 'Relaxed' },
  { value: 'oversized', label: 'Oversized' },
  { value: 'draped', label: 'Draped' },
  { value: 'cropped', label: 'Cropped' },
];

export const SEASON_OPTIONS = [
  { value: 'all_season', label: 'All-Season' },
  { value: 'autumn_winter', label: 'Autumn / Winter' },
  { value: 'spring_summer', label: 'Spring / Summer' },
];

export const STITCH_COLOUR_SWATCHES = [
  { value: 'black', label: 'BLACK', hex: '#0A0A0A' },
  { value: 'charcoal', label: 'CHARCOAL', hex: '#4A4A4A' },
  { value: 'stone', label: 'STONE', hex: '#B8B5B0' },
  { value: 'ivory', label: 'IVORY', hex: '#EFECE6' },
  { value: 'white', label: 'WHITE', hex: '#FFFFFF' },
];

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;
export const MAX_IMAGE_DIMENSION = 10000;
export const MAX_IMAGE_PIXELS = 40_000_000;

export const MAX_NAME_LENGTH = 120;
export const MAX_COLOR_LENGTH = 50;
export const MAX_BRAND_LENGTH = 100;
export const MAX_NOTES_LENGTH = 500;
export const MAX_TAGS = 15;
export const MAX_TAG_LENGTH = 50;

/**
 * Validates file type and byte size against backend Multer upload rules.
 */
export function validateImageFile(file) {
  if (!file) {
    return 'Garment image file is required.';
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
    return 'Unsupported image format. Please select a JPG, PNG, or WebP file.';
  }

  if (file.size <= 0) {
    return 'Selected image file appears empty.';
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return `Image exceeds the ${MAX_IMAGE_SIZE_MB} MB maximum file size.`;
  }

  return '';
}

/**
 * Validates decoded image dimensions and pixel count against backend limits
 * (max 10000px per dimension, max 40 megapixels).
 */
export function validateImageDimensions(file) {
  return new Promise((resolve) => {
    if (
      typeof window === 'undefined' ||
      typeof URL === 'undefined' ||
      typeof URL.createObjectURL !== 'function' ||
      typeof Image === 'undefined'
    ) {
      resolve('');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      URL.revokeObjectURL(objectUrl);

      if (!width || !height) {
        resolve('Unable to verify image dimensions. Please try another file.');
        return;
      }

      if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
        resolve(
          `Image dimensions (${width}×${height}px) exceed the ${MAX_IMAGE_DIMENSION}px maximum.`
        );
        return;
      }

      if (width * height > MAX_IMAGE_PIXELS) {
        resolve('Image exceeds the 40 megapixel maximum resolution.');
        return;
      }

      resolve('');
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve('Uploaded image appears corrupted or unreadable.');
    };

    img.src = objectUrl;
  });
}

/**
 * Normalizes, lowercases, and deduplicates comma-separated tags matching backend rules.
 */
export function normalizeTagsInput(rawInput) {
  const source = Array.isArray(rawInput)
    ? rawInput
    : typeof rawInput === 'string'
      ? rawInput.split(',')
      : [];

  const seen = new Set();
  const tags = [];

  for (const rawItem of source) {
    if (typeof rawItem !== 'string') continue;
    const normalized = rawItem.trim().toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    tags.push(normalized);
  }

  let error = '';
  if (tags.length > MAX_TAGS) {
    error = `At most ${MAX_TAGS} tags are allowed per clothing item.`;
  } else {
    const tooLong = tags.find((tag) => tag.length > MAX_TAG_LENGTH);
    if (tooLong) {
      error = `Each tag must be at most ${MAX_TAG_LENGTH} characters.`;
    }
  }

  return { tags, error };
}

/**
 * Validates the full clothing form against backend Zod schemas.
 */
export function validateClothingForm(
  values,
  { mode = 'create', hasImageFile = false, hasExistingImage = false } = {}
) {
  const errors = {};

  if (mode === 'create' && !hasImageFile) {
    errors.image = 'Garment photograph is required.';
  } else if (mode === 'edit' && !hasImageFile && !hasExistingImage) {
    errors.image = 'Garment photograph is required.';
  }

  const trimmedName = (values.name || '').trim();
  if (!trimmedName) {
    errors.name = 'Clothing name is required.';
  } else if (trimmedName.length > MAX_NAME_LENGTH) {
    errors.name = `Clothing name must be at most ${MAX_NAME_LENGTH} characters.`;
  }

  if (!values.category || !CLOTHING_CATEGORIES.includes(values.category)) {
    errors.category = 'Please select a valid category.';
  }

  const trimmedColor = (values.color || '').trim();
  if (!trimmedColor) {
    errors.color = 'Please select or enter a colour.';
  } else if (trimmedColor.length > MAX_COLOR_LENGTH) {
    errors.color = `Colour must be at most ${MAX_COLOR_LENGTH} characters.`;
  }

  if (!values.fit || !CLOTHING_FITS.includes(values.fit)) {
    errors.fit = 'Please select a valid fit.';
  }

  if (values.season && !CLOTHING_SEASONS.includes(values.season)) {
    errors.season = 'Please select a valid season.';
  }

  if (values.gender && !CLOTHING_GENDERS.includes(values.gender)) {
    errors.gender = 'Please select a valid silhouette.';
  }

  const trimmedBrand = (values.brand || '').trim();
  if (trimmedBrand.length > MAX_BRAND_LENGTH) {
    errors.brand = `Brand must be at most ${MAX_BRAND_LENGTH} characters.`;
  }

  const trimmedNotes = (values.notes || '').trim();
  if (trimmedNotes.length > MAX_NOTES_LENGTH) {
    errors.notes = `Personal notes must be at most ${MAX_NOTES_LENGTH} characters.`;
  }

  const { error: tagsError } = normalizeTagsInput(values.tagsInput || '');
  if (tagsError) {
    errors.tags = tagsError;
  }

  return errors;
}

/**
 * Maps backend HTTP/error codes to clear form-level and field-level messages.
 */
export function mapClothingApiError(err) {
  const status = err?.statusCode ?? 0;
  const code = err?.code || '';
  const fieldErrors = {};

  if (Array.isArray(err?.details)) {
    for (const detail of err.details) {
      const path = detail?.field || detail?.path;
      const msg = detail?.message;
      if (path && msg) {
        const key = String(path).replace(/^body\./, '');
        fieldErrors[key] = msg;
      }
    }
  }

  if (status === 413 || code === 'PAYLOAD_TOO_LARGE') {
    fieldErrors.image = `Uploaded image exceeds the ${MAX_IMAGE_SIZE_MB} MB maximum size.`;
    return {
      message: `Uploaded image exceeds the ${MAX_IMAGE_SIZE_MB} MB maximum size.`,
      fieldErrors,
    };
  }

  if (code === 'INVALID_FILE_TYPE' || code === 'CORRUPTED_IMAGE' || code === 'UPLOAD_ERROR') {
    fieldErrors.image = err.message;
    return { message: err.message, fieldErrors };
  }

  if (status === 404 || code === 'NOT_FOUND') {
    return {
      message: 'This garment could not be found or is no longer accessible.',
      fieldErrors,
    };
  }

  if (status === 429 || code === 'TOO_MANY_REQUESTS') {
    return {
      message: 'Too many upload requests. Please wait a moment and try again.',
      fieldErrors,
    };
  }

  if (status === 502 || code === 'MEDIA_UPLOAD_FAILED') {
    return {
      message: 'Media storage is temporarily unavailable. Your garment was not saved—please retry.',
      fieldErrors,
    };
  }

  if (status === 503 || code === 'DATABASE_UNAVAILABLE') {
    return {
      message: 'Service is temporarily unavailable. Please try again shortly.',
      fieldErrors,
    };
  }

  if (status === 0 || code === 'NETWORK_ERROR' || code === 'REQUEST_TIMEOUT') {
    return {
      message: 'Network error while saving garment. Please check your connection and try again.',
      fieldErrors,
    };
  }

  return {
    message: err?.message || 'Unable to save garment. Please review your details and try again.',
    fieldErrors,
  };
}
