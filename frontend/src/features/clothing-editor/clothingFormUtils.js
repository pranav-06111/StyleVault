import { normalizeTagsInput } from './clothingValidation.js';

export const DEFAULT_CLOTHING_FORM_VALUES = {
  name: '',
  category: '',
  gender: '',
  color: '',
  fit: '',
  season: 'all_season',
  brand: '',
  notes: '',
  tagsInput: '',
  isFavourite: false,
};

/**
 * Converts a clothing item returned by GET /api/v1/clothing/:id into form state.
 */
export function clothingItemToFormValues(item) {
  if (!item) return { ...DEFAULT_CLOTHING_FORM_VALUES };
  return {
    name: item.name ?? '',
    category: item.category ?? '',
    gender: item.gender ?? '',
    color: item.color ?? '',
    fit: item.fit ?? '',
    season: item.season ?? 'all_season',
    brand: item.brand ?? '',
    notes: item.notes ?? '',
    tagsInput: Array.isArray(item.tags) ? item.tags.join(', ') : '',
    isFavourite: Boolean(item.isFavourite),
  };
}

function normalizeForCompare(values) {
  const { tags } = normalizeTagsInput(values.tagsInput || '');
  return {
    name: (values.name || '').trim(),
    category: values.category || '',
    gender: values.gender || '',
    color: (values.color || '').trim(),
    fit: values.fit || '',
    season: values.season || 'all_season',
    brand: (values.brand || '').trim(),
    notes: (values.notes || '').trim(),
    tags,
    isFavourite: Boolean(values.isFavourite),
  };
}

/**
 * Checks whether form values or selected image differ from initial values.
 */
export function isClothingFormDirty(values, initialValues, hasNewFile = false) {
  if (hasNewFile) return true;
  const current = normalizeForCompare(values);
  const initial = normalizeForCompare(initialValues);

  if (current.name !== initial.name) return true;
  if (current.category !== initial.category) return true;
  if (current.gender !== initial.gender) return true;
  if (current.color !== initial.color) return true;
  if (current.fit !== initial.fit) return true;
  if (current.season !== initial.season) return true;
  if (current.brand !== initial.brand) return true;
  if (current.notes !== initial.notes) return true;
  if (current.isFavourite !== initial.isFavourite) return true;
  if (current.tags.length !== initial.tags.length) return true;
  return current.tags.some((tag, idx) => tag !== initial.tags[idx]);
}

/**
 * Builds a multipart FormData payload for POST /api/v1/clothing.
 */
export function buildCreateClothingFormData(values, file) {
  const formData = new FormData();
  if (file) {
    formData.append('image', file);
  }

  formData.append('name', values.name.trim());
  formData.append('category', values.category);
  formData.append('color', values.color.trim());
  formData.append('fit', values.fit);
  formData.append('season', values.season || 'all_season');
  formData.append('isFavourite', values.isFavourite ? 'true' : 'false');

  const trimmedBrand = (values.brand || '').trim();
  if (trimmedBrand) {
    formData.append('brand', trimmedBrand);
  }

  if (values.gender) {
    formData.append('gender', values.gender);
  }

  const trimmedNotes = (values.notes || '').trim();
  if (trimmedNotes) {
    formData.append('notes', trimmedNotes);
  }

  const { tags } = normalizeTagsInput(values.tagsInput || '');
  if (tags.length > 0) {
    formData.append('tags', JSON.stringify(tags));
  }

  return formData;
}

/**
 * Builds either a multipart FormData (when replacing the image) or a sparse JSON
 * patch object (for metadata-only updates) for PATCH /api/v1/clothing/:id.
 */
export function buildUpdateClothingPayload(values, initialValues, file = null) {
  const current = normalizeForCompare(values);
  const initial = normalizeForCompare(initialValues);
  const changes = {};

  if (current.name !== initial.name) changes.name = current.name;
  if (current.category !== initial.category) changes.category = current.category;
  if (current.color !== initial.color) changes.color = current.color;
  if (current.fit !== initial.fit) changes.fit = current.fit;
  if (current.season !== initial.season) changes.season = current.season;
  if (current.isFavourite !== initial.isFavourite) changes.isFavourite = current.isFavourite;

  if (current.brand !== initial.brand) {
    changes.brand = current.brand === '' ? null : current.brand;
  }
  if (current.gender !== initial.gender) {
    changes.gender = current.gender === '' ? null : current.gender;
  }
  if (current.notes !== initial.notes) {
    changes.notes = current.notes === '' ? null : current.notes;
  }

  const tagsChanged =
    current.tags.length !== initial.tags.length ||
    current.tags.some((tag, idx) => tag !== initial.tags[idx]);
  if (tagsChanged) {
    changes.tags = current.tags;
  }

  if (!file && Object.keys(changes).length === 0) {
    return { isEmpty: true, isMultipart: false, data: null };
  }

  if (!file) {
    return { isEmpty: false, isMultipart: false, data: changes };
  }

  const formData = new FormData();
  formData.append('image', file);

  for (const [key, value] of Object.entries(changes)) {
    if (key === 'tags') {
      formData.append('tags', JSON.stringify(value));
    } else if (key === 'isFavourite') {
      formData.append('isFavourite', value ? 'true' : 'false');
    } else if (value === null) {
      formData.append(key, '');
    } else {
      formData.append(key, value);
    }
  }

  return { isEmpty: false, isMultipart: true, data: formData };
}

/**
 * Formats byte size into a compact uppercase mono label (e.g. "2.4 MB" or "488 KB").
 */
export function formatFileSizeLabel(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
