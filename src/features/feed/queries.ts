import { useInfiniteQuery } from "@tanstack/react-query";

import { fetchFeedPage, type FeedCursor } from "./api";

export const feedKeys = {
  all: ["feed"] as const,
  list: (categoryId: string | null) => [...feedKeys.all, "list", categoryId] as const,
};

/** Newest-first feed, one cursor page at a time. */
export function useFeed(categoryId: string | null) {
  return useInfiniteQuery({
    queryKey: feedKeys.list(categoryId),
    queryFn: ({ pageParam }) => fetchFeedPage({ categoryId, cursor: pageParam }),
    initialPageParam: null as FeedCursor | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}
