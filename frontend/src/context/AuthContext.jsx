import { createContext, useContext } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../services/apiClient.js';

const AuthContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const AUTH_QUERY_KEY = ['auth', 'me'];

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();

  const { data: user, isLoading, isError, refetch } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/auth/me');
        return res.data?.data?.user ?? null;
      } catch (err) {
        if (err?.statusCode === 401) {
          return null;
        }
        throw err;
      }
    },
    retry: false,
  });

  function setAuthenticatedUser(nextUser) {
    queryClient.setQueryData(AUTH_QUERY_KEY, nextUser);
  }

  function clearAuthenticatedUser() {
    queryClient.setQueryData(AUTH_QUERY_KEY, null);
    queryClient.clear();
  }

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isAuthenticated: Boolean(user),
        isLoading,
        isError,
        refetchAuth: refetch,
        setAuthenticatedUser,
        clearAuthenticatedUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
