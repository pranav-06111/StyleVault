import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext.jsx';
import { getDashboardQueryKey } from '../dashboard/useDashboard.js';
import { updateMyPassword, updateMyProfile } from './profileService.js';

export function useUpdateProfile() {
  const { user, setAuthenticatedUser } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  return useMutation({
    mutationFn: (payload) => updateMyProfile(payload),
    onSuccess: (updatedUser) => {
      if (updatedUser) {
        setAuthenticatedUser(updatedUser);
      }
      if (userId) {
        queryClient.invalidateQueries({ queryKey: getDashboardQueryKey(userId) });
      }
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload) => updateMyPassword(payload),
  });
}
