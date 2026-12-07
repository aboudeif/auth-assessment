import type { QueryClient } from '@tanstack/react-query';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { API_HTTP_STATUS, ApiClientError } from '../../../shared/api/api-client';
import { authApi } from '../api/auth-api';
import { authQueryKeys, fetchCurrentUser } from '../model/auth-query';

async function verifyNewSession(queryClient: QueryClient): Promise<void> {
  const user = await queryClient.fetchQuery({
    queryKey: authQueryKeys.currentUser,
    queryFn: ({ signal }) => fetchCurrentUser(signal),
    staleTime: 0,
  });

  if (user === null) throw new ApiClientError('UNAUTHENTICATED', API_HTTP_STATUS.UNAUTHORIZED);
}

export function useSignUp() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.signUp,
    onSuccess: () => verifyNewSession(queryClient),
  });
}

export function useSignIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.signIn,
    onSuccess: () => verifyNewSession(queryClient),
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.signOut,
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: authQueryKeys.currentUser });
      // Drop the cached user outright instead of writing null over it: no signed-in
      // UI can render from stale data afterwards, and any still-mounted /me
      // observer re-verifies against the server (401 -> null -> unauthenticated).
      queryClient.removeQueries({ queryKey: authQueryKeys.currentUser });
    },
  });
}
