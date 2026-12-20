import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext.jsx';
import { getDashboardQueryKey } from '../dashboard/useDashboard.js';
import {
  createOutfit,
  deleteOutfitById,
  fetchOutfitById,
  fetchOutfitsList,
  updateOutfit,
} from './outfitService.js';

export function getOutfitsListQueryKey(userId, filters) {
  return ['outfits', userId ?? 'anonymous', filters ?? {}];
}

export function getOutfitDetailQueryKey(userId, outfitId) {
  return ['outfit-detail', userId ?? 'anonymous', outfitId ?? null];
}

export function useOutfitsList(filters) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id ?? null;

  return useQuery({
    queryKey: getOutfitsListQueryKey(userId, filters),
    queryFn: ({ signal }) => fetchOutfitsList(filters, { signal }),
    enabled: Boolean(!isAuthLoading && isAuthenticated && userId),
    staleTime: 30_000,
  });
}

export function useOutfitDetail(outfitId, initialData = null) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id ?? null;

  return useQuery({
    queryKey: getOutfitDetailQueryKey(userId, outfitId),
    queryFn: ({ signal }) => fetchOutfitById(outfitId, { signal }),
    enabled: Boolean(!isAuthLoading && isAuthenticated && userId && outfitId),
    initialData: initialData || undefined,
    staleTime: 30_000,
  });
}

export function useCreateOutfit() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  return useMutation({
    mutationFn: (payload) => createOutfit(payload),
    onSuccess: (createdOutfit) => {
      if (!userId) return;
      if (createdOutfit?.id) {
        queryClient.setQueryData(
          getOutfitDetailQueryKey(userId, createdOutfit.id),
          createdOutfit
        );
      }
      queryClient.invalidateQueries({ queryKey: ['outfits', userId] });
      queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) });
    },
  });
}

export function useUpdateOutfit() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  return useMutation({
    mutationFn: ({ id, payload }) => updateOutfit(id, payload),
    onSuccess: (updatedOutfit, { id }) => {
      if (!userId) return;
      if (updatedOutfit) {
        queryClient.setQueryData(
          getOutfitDetailQueryKey(userId, id),
          updatedOutfit
        );
      }
      queryClient.invalidateQueries({ queryKey: ['outfits', userId] });
      queryClient.invalidateQueries({ queryKey: getOutfitDetailQueryKey(userId, id) });
      queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) });
    },
  });
}

export function useDeleteOutfit() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  return useMutation({
    mutationFn: (outfitId) => deleteOutfitById(outfitId),
    onSuccess: (_data, outfitId) => {
      if (!userId) return;
      queryClient.removeQueries({ queryKey: getOutfitDetailQueryKey(userId, outfitId) });
      queryClient.invalidateQueries({ queryKey: ['outfits', userId] });
      queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) });
    },
  });
}

export function useToggleOutfitFavourite() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  return useMutation({
    mutationFn: ({ id, isFavourite }) => updateOutfit(id, { isFavourite }),
    onMutate: async ({ id, isFavourite }) => {
      if (!userId) return {};
      await queryClient.cancelQueries({ queryKey: ['outfits', userId] });

      const previousLists = queryClient.getQueriesData({ queryKey: ['outfits', userId] });
      const previousDetail = queryClient.getQueryData(getOutfitDetailQueryKey(userId, id));

      for (const [key, data] of previousLists) {
        if (!data?.outfits) continue;
        queryClient.setQueryData(key, {
          ...data,
          outfits: data.outfits.map((outfit) =>
            outfit.id === id ? { ...outfit, isFavourite } : outfit
          ),
        });
      }

      if (previousDetail) {
        queryClient.setQueryData(getOutfitDetailQueryKey(userId, id), {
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
          getOutfitDetailQueryKey(userId, context.id),
          context.previousDetail
        );
      }
    },
    onSettled: (_data, _err, vars) => {
      if (!userId) return;
      queryClient.invalidateQueries({ queryKey: ['outfits', userId] });
      queryClient.invalidateQueries({ queryKey: getOutfitDetailQueryKey(userId, vars.id) });
      queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) });
    },
  });
}
