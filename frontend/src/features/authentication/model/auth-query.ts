import { useQuery } from '@tanstack/react-query';

import { QUERY_STALE_TIME_MS } from '../../../app/providers/query-client';
import { API_HTTP_STATUS, ApiClientError } from '../../../shared/api/api-client';
import { authApi, type AuthenticatedUser } from '../api/auth-api';

export const authQueryKeys = Object.freeze({
  currentUser: ['authentication', 'current-user'] as const,
});

async function fetchCurrentUser(signal: AbortSignal): Promise<AuthenticatedUser | null> {
  try {
    return await authApi.me(signal);
  } catch (error) {
    if (
      error instanceof ApiClientError &&
      error.statusCode === API_HTTP_STATUS.UNAUTHORIZED &&
      error.code === 'UNAUTHENTICATED'
    ) {
      return null;
    }
    throw error;
  }
}

export function useAuthState() {
  const query = useQuery({
    queryKey: authQueryKeys.currentUser,
    queryFn: ({ signal }) => fetchCurrentUser(signal),
    staleTime: QUERY_STALE_TIME_MS,
    refetchOnWindowFocus: true,
  });

  if (query.isPending) return { status: 'loading' as const };
  if (query.isError) {
    return {
      status: 'error' as const,
      error: query.error,
      retry: () => query.refetch(),
    };
  }
  if (query.data === null) return { status: 'unauthenticated' as const };
  return { status: 'authenticated' as const, user: query.data };
}

export { fetchCurrentUser };
