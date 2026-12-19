import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext.jsx';
import { getDashboardQueryKey } from '../dashboard/useDashboard.js';
import {
  createClothingItem,
  deleteClothingById,
  fetchClothingById,
  fetchClothingList,
  toggleClothingFavourite,
  updateClothingItem,
} from './clothingService.js';

export function getClothingListQueryKey(userId, filters) {
  return ['clothing', userId ?? 'anonymous', filters ?? {}];
}

export function getClothingDetailQueryKey(userId, clothingId) {
  return ['clothing-detail', userId ?? 'anonymous', clothingId ?? null];
}

export function useClothingList(filters) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id ?? null;

  return useQuery({
    queryKey: getClothingListQueryKey(userId, filters),
    queryFn: ({ signal }) => fetchClothingList(filters, { signal }),
    enabled: Boolean(!isAuthLoading && isAuthenticated && userId),
    staleTime: 30_000,
  });
}

export function useClothingDetail(clothingId, initialData = null) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id ?? null;

  return useQuery({
    queryKey: getClothingDetailQueryKey(userId, clothingId),
    queryFn: ({ signal }) => fetchClothingById(clothingId, { signal }),
    enabled: Boolean(!isAuthLoading && isAuthenticated && userId && clothingId),
    initialData: initialData || undefined,
    staleTime: 30_000,
  });
}

export function useToggleClothingFavourite() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  return useMutation({
    mutationFn: ({ id, isFavourite }) => toggleClothingFavourite(id, isFavourite),
    onMutate: async ({ id, isFavourite }) => {
      if (!userId) return {};
      await queryClient.cancelQueries({ queryKey: ['clothing', userId] });

      const previousLists = queryClient.getQueriesData({ queryKey: ['clothing', userId] });
      const previousDetail = queryClient.getQueryData(getClothingDetailQueryKey(userId, id));

      for (const [key, data] of previousLists) {
        if (!data?.items) continue;
        queryClient.setQueryData(key, {
          ...data,
          items: data.items.map((item) =>
            item.id === id ? { ...item, isFavourite } : item
          ),
        });
      }

      if (previousDetail) {
        queryClient.setQueryData(getClothingDetailQueryKey(userId, id), {
          ...previousDetail,
          isFavourite,
        });
      }

      return { previousLists, previousDetail, id };
    },
    onError: (_err, _vars, context) => {
      if (!userId || !context) return;
      for (const [key, data] of context.previousLists || []) {
        queryClient.setQueryData(key, data);
      }
      if (context.previousDetail) {
        queryClient.setQueryData(
          getClothingDetailQueryKey(userId, context.id),
          context.previousDetail
        );
      }
    },
    onSettled: (_data, _err, vars) => {
      if (!userId) return;
      queryClient.invalidateQueries({ queryKey: ['clothing', userId] });
      queryClient.invalidateQueries({ queryKey: getClothingDetailQueryKey(userId, vars.id) });
      queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) });
    },
  });
}

export function useDeleteClothing() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  return useMutation({
    mutationFn: (clothingId) => deleteClothingById(clothingId),
    onSuccess: (_data, clothingId) => {
      if (!userId) return;
      queryClient.removeQueries({ queryKey: getClothingDetailQueryKey(userId, clothingId) });
      queryClient.invalidateQueries({ queryKey: ['clothing', userId] });
      queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) });
      queryClient.invalidateQueries({ queryKey: ['outfits', userId] });
    },
  });
}

export function useCreateClothing() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  return useMutation({
    mutationFn: ({ formData, onUploadProgress }) =>
      createClothingItem(formData, { onUploadProgress }),
    onSuccess: (createdItem) => {
      if (!userId) return;
      if (createdItem?.id) {
        queryClient.setQueryData(
          getClothingDetailQueryKey(userId, createdItem.id),
          createdItem
        );
      }
      queryClient.invalidateQueries({ queryKey: ['clothing', userId] });
      queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) });
    },
  });
}

export function useUpdateClothing() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  return useMutation({
    mutationFn: ({ id, payload, onUploadProgress }) =>
      updateClothingItem(id, payload, { onUploadProgress }),
    onSuccess: (updatedItem, { id }) => {
      if (!userId) return;
      if (updatedItem) {
        queryClient.setQueryData(
          getClothingDetailQueryKey(userId, id),
          updatedItem
        );
      }
      queryClient.invalidateQueries({ queryKey: ['clothing', userId] });
      queryClient.invalidateQueries({ queryKey: getClothingDetailQueryKey(userId, id) });
      queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) });
      queryClient.invalidateQueries({ queryKey: ['outfits', userId] });
    },
  });
}
