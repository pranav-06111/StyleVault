import { apiClient } from '../../services/apiClient.js';

export function buildOutfitQueryParams(filters = {}) {
  const params = {};
  if (filters.search) params.search = filters.search;
  if (filters.occasion) params.occasion = filters.occasion;
  if (filters.season) params.season = filters.season;
  if (filters.gender) params.gender = filters.gender;
  if (filters.favourite === true) params.favourite = true;
  if (filters.sort) params.sort = filters.sort;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;
  return params;
}

export async function fetchOutfitsList(filters = {}, { signal } = {}) {
  const response = await apiClient.get('/outfits', {
    params: buildOutfitQueryParams(filters),
    signal,
  });
  const rawMeta = response.data?.meta;
  const pagination = rawMeta?.pagination ?? rawMeta;

  return {
    outfits: response.data?.data ?? [],
    pagination: {
      page: pagination?.page ?? filters.page ?? 1,
      limit: pagination?.limit ?? filters.limit ?? 12,
      total: pagination?.total ?? 0,
      totalPages: pagination?.totalPages ?? 1,
    },
  };
}

export async function fetchOutfitById(outfitId, { signal } = {}) {
  const response = await apiClient.get(`/outfits/${outfitId}`, { signal });
  return response.data?.data ?? null;
}

export async function createOutfit(payload) {
  const response = await apiClient.post('/outfits', payload);
  return response.data?.data ?? null;
}

export async function updateOutfit(outfitId, payload) {
  const response = await apiClient.patch(`/outfits/${outfitId}`, payload);
  return response.data?.data ?? null;
}

export async function deleteOutfitById(outfitId) {
  const response = await apiClient.delete(`/outfits/${outfitId}`);
  return response.data?.data ?? { message: 'Outfit deleted.' };
}
