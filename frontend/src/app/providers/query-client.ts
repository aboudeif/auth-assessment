import { QueryClient } from '@tanstack/react-query';

import { API_HTTP_STATUS, ApiClientError } from '../../shared/api/api-client';

export const QUERY_STALE_TIME_MS = 30_000;
const MAX_QUERY_RETRIES = 1;

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: QUERY_STALE_TIME_MS,
        refetchOnWindowFocus: true,
        retry: (failureCount, error) => {
          if (
            error instanceof ApiClientError &&
            error.statusCode !== undefined &&
            error.statusCode < API_HTTP_STATUS.SERVER_ERROR
          ) {
            return false;
          }
          return failureCount < MAX_QUERY_RETRIES;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export const appQueryClient = createAppQueryClient();
