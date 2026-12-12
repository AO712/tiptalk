import { QueryClient } from "@tanstack/react-query";

/**
 * Server-state defaults for the whole app.
 *
 * `staleTime` is deliberately generous: browsing screens must not re-fetch
 * pages when the reader returns from a detail screen. Freshness comes from
 * pull-to-refresh, not from remounts.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export const queryClient = createQueryClient();
