import { apiClient } from '../../services/apiClient.js';

export async function fetchDashboardSummary() {
  const response = await apiClient.get('/dashboard');
  return response.data?.data;
}

export async function toggleClothingFavourite(clothingId, isFavourite) {
  const response = await apiClient.patch(`/clothing/${clothingId}`, {
    isFavourite,
  });
  return response.data?.data;
}
