import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchDashboardSummary, toggleClothingFavourite } from './dashboardService.js';

export function getDashboardQueryKey(userId) {
  return ['dashboard', userId ?? 'anonymous'];
}

export function useDashboard() {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: getDashboardQueryKey(userId),
    queryFn: fetchDashboardSummary,
    enabled: Boolean(!isAuthLoading && isAuthenticated && userId),
    staleTime: 30_000,
  });

  const toggleFavouriteMutation = useMutation({
    mutationFn: ({ id, isFavourite }) => toggleClothingFavourite(id, isFavourite),
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) });
      }
    },
  });

  return {
    ...query,
    user,
    toggleFavourite: toggleFavouriteMutation.mutateAsync,
    isTogglingFavourite: toggleFavouriteMutation.isPending,
  };
}
