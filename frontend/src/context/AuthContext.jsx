import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { logoutUser } from '../features/auth/authService.js';
import { apiClient } from '../services/apiClient.js';

const AuthContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const AUTH_QUERY_KEY = ['auth', 'me'];

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const isLoggingOutRef = useRef(false);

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

  const setAuthenticatedUser = useCallback(
    (nextUser) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, nextUser);
    },
    [queryClient]
  );

  const clearAuthenticatedUser = useCallback(() => {
    void queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEY, exact: true });
    void queryClient.cancelQueries({
      predicate: (query) => query.queryKey[0] !== 'auth',
    });
    queryClient.setQueryData(AUTH_QUERY_KEY, null);
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== 'auth',
    });
  }, [queryClient]);

  const logout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    try {
      await logoutUser();
    } finally {
      clearAuthenticatedUser();
      isLoggingOutRef.current = false;
    }
  }, [clearAuthenticatedUser]);

  useEffect(() => {
    apiClient.setOnAuthFailure?.(clearAuthenticatedUser);
    return () => {
      apiClient.setOnAuthFailure?.(null);
    };
  }, [clearAuthenticatedUser]);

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
        logout,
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
