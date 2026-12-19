import { MAX_OUTFIT_ITEMS } from './canvasGeometry.js';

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

export const OUTFIT_SEASONS = ['all_season', 'autumn_winter', 'spring_summer'];
export const OUTFIT_GENDERS = ['unisex', 'womens', 'mens'];

export const OCCASION_OPTIONS = [
  { value: 'everyday', label: 'Everyday' },
  { value: 'casual', label: 'Casual' },
  { value: 'work', label: 'Work' },
  { value: 'formal', label: 'Formal' },
  { value: 'streetwear', label: 'Streetwear' },
  { value: 'occasionwear', label: 'Occasionwear' },
  { value: 'ethnic_wear', label: 'Ethnic Wear' },
  { value: 'gallery', label: 'Gallery' },
  { value: 'travel', label: 'Travel' },
];

export const OUTFIT_SEASON_OPTIONS = [
  { value: 'all_season', label: 'All-Season' },
  { value: 'autumn_winter', label: 'Autumn / Winter' },
  { value: 'spring_summer', label: 'Spring / Summer' },
];

export const OUTFIT_GENDER_OPTIONS = [
  { value: 'unisex', label: 'Unisex' },
  { value: 'womens', label: "Women's" },
  { value: 'mens', label: "Men's" },
];

export const MAX_OUTFIT_NAME_LENGTH = 120;
export const MAX_OUTFIT_NOTES_LENGTH = 500;

export function validateOutfitForm(metadata, canvasItems = []) {
  const errors = {};

  const trimmedName = (metadata.name || '').trim();
  if (!trimmedName) {
    errors.name = 'Outfit title is required.';
  } else if (trimmedName.length > MAX_OUTFIT_NAME_LENGTH) {
    errors.name = `Outfit title must be at most ${MAX_OUTFIT_NAME_LENGTH} characters.`;
  }

  if (!metadata.occasion || !OUTFIT_OCCASIONS.includes(metadata.occasion)) {
    errors.occasion = 'Please select an occasion.';
  }

  if (metadata.season && !OUTFIT_SEASONS.includes(metadata.season)) {
    errors.season = 'Please select a valid season.';
  }

  if (metadata.gender && !OUTFIT_GENDERS.includes(metadata.gender)) {
    errors.gender = 'Please select a valid silhouette.';
  }

  const trimmedNotes = (metadata.notes || '').trim();
  if (trimmedNotes.length > MAX_OUTFIT_NOTES_LENGTH) {
    errors.notes = `Notes must be at most ${MAX_OUTFIT_NOTES_LENGTH} characters.`;
  }

  if (!Array.isArray(canvasItems) || canvasItems.length === 0) {
    errors.items = 'Add at least one garment from your wardrobe to save an outfit.';
  } else if (canvasItems.length > MAX_OUTFIT_ITEMS) {
    errors.items = `An outfit can contain at most ${MAX_OUTFIT_ITEMS} garments.`;
  }

  return errors;
}

export function mapOutfitApiError(err) {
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

  if (status === 404 || code === 'NOT_FOUND') {
    return {
      message: 'This outfit or one of its garments could not be found.',
      fieldErrors,
    };
  }

  if (status === 429 || code === 'TOO_MANY_REQUESTS') {
    return {
      message: 'Too many requests. Please wait a moment and try again.',
      fieldErrors,
    };
  }

  if (status === 503 || code === 'DATABASE_UNAVAILABLE') {
    return {
      message: 'Service is temporarily unavailable. Your draft is preserved—please retry.',
      fieldErrors,
    };
  }

  if (status === 0 || code === 'NETWORK_ERROR' || code === 'REQUEST_TIMEOUT') {
    return {
      message: 'Network error while saving outfit. Your draft is preserved—please retry.',
      fieldErrors,
    };
  }

  return {
    message: err?.message || 'Unable to save outfit right now. Please review your details.',
    fieldErrors,
  };
}
