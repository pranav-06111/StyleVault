import { apiClient } from '../../services/apiClient.js';

export function buildClothingQueryParams(filters = {}) {
  const params = {};
  if (filters.search) params.search = filters.search;
  if (filters.category) params.category = filters.category;
  if (filters.color) params.color = filters.color;
  if (filters.fit) params.fit = filters.fit;
  if (filters.season) params.season = filters.season;
  if (filters.gender) params.gender = filters.gender;
  if (filters.favourite === true) params.favourite = true;
  if (filters.tag) params.tag = filters.tag;
  if (filters.sort) params.sort = filters.sort;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;
  return params;
}

export async function fetchClothingList(filters = {}, { signal } = {}) {
  const response = await apiClient.get('/clothing', {
    params: buildClothingQueryParams(filters),
    signal,
  });
  const rawMeta = response.data?.meta;
  const pagination = rawMeta?.pagination ?? rawMeta;

  return {
    items: response.data?.data ?? [],
    pagination: {
      page: pagination?.page ?? filters.page ?? 1,
      limit: pagination?.limit ?? filters.limit ?? 12,
      total: pagination?.total ?? 0,
      totalPages: pagination?.totalPages ?? 1,
    },
  };
}

export async function fetchClothingById(clothingId, { signal } = {}) {
  const response = await apiClient.get(`/clothing/${clothingId}`, { signal });
  return response.data?.data ?? null;
}

export async function toggleClothingFavourite(clothingId, isFavourite) {
  const response = await apiClient.patch(`/clothing/${clothingId}`, { isFavourite });
  return response.data?.data ?? null;
}

export async function deleteClothingById(clothingId) {
  const response = await apiClient.delete(`/clothing/${clothingId}`);
  return response.data?.data ?? { message: 'Clothing item deleted.' };
}

export async function createClothingItem(formData, { onUploadProgress } = {}) {
  const response = await apiClient.post('/clothing', formData, {
    onUploadProgress,
  });
  return response.data?.data ?? null;
}

export async function updateClothingItem(clothingId, payload, { onUploadProgress } = {}) {
  const response = await apiClient.patch(`/clothing/${clothingId}`, payload, {
    onUploadProgress,
  });
  return response.data?.data ?? null;
}
