import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { TipSummary } from "@/features/tips/types";

import { bookmarkTip, fetchMyBookmarkedTipIds, fetchSavedTips, unbookmarkTip } from "./api";

export const bookmarkKeys = {
  all: ["bookmarks"] as const,
  mine: (userId: string) => [...bookmarkKeys.all, "mine", userId] as const,
  saved: (userId: string) => [...bookmarkKeys.all, "saved", userId] as const,
};

/** The Member's bookmarked tip ids, as a Set, for the save button state. */
export function useMyBookmarks(userId: string | undefined) {
  return useQuery({
    queryKey: bookmarkKeys.mine(userId ?? ""),
    queryFn: () => fetchMyBookmarkedTipIds(userId as string),
    enabled: Boolean(userId),
    select: (ids: string[]) => new Set(ids),
  });
}

/** The Saved tab list, newest saved first. */
export function useSavedTips(userId: string | undefined) {
  return useQuery({
    queryKey: bookmarkKeys.saved(userId ?? ""),
    queryFn: () => fetchSavedTips(userId as string),
    enabled: Boolean(userId),
  });
}

type ToggleBookmarkInput = {
  tipId: string;
  userId: string;
  /** Current state: `true` means "unsave", `false` means "save". */
  liked: boolean;
};

/**
 * Optimistic bookmark/unbookmark. The button state lives in `useMyBookmarks`;
 * unbookmarking also drops the row from the Saved list immediately. Errors
 * restore everything, and settle reconciles with the server.
 */
export function useToggleBookmark() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tipId, userId, liked }: ToggleBookmarkInput) =>
      liked ? unbookmarkTip(tipId, userId) : bookmarkTip(tipId, userId),

    onMutate: async ({ tipId, userId, liked }) => {
      await queryClient.cancelQueries({ queryKey: bookmarkKeys.all });

      const previous = {
        mine: queryClient.getQueriesData<string[]>({ queryKey: bookmarkKeys.mine(userId) }),
        saved: queryClient.getQueriesData<TipSummary[]>({ queryKey: bookmarkKeys.saved(userId) }),
      };

      queryClient.setQueriesData<string[]>({ queryKey: bookmarkKeys.mine(userId) }, (old) => {
        if (!old) return old;
        return liked ? old.filter((id) => id !== tipId) : [...new Set([...old, tipId])];
      });

      if (liked) {
        queryClient.setQueriesData<TipSummary[]>({ queryKey: bookmarkKeys.saved(userId) }, (old) =>
          old?.filter((item) => item.id !== tipId),
        );
      }

      return previous;
    },

    onError: (_error, _vars, previous) => {
      if (!previous) return;
      for (const [key, data] of previous.mine) queryClient.setQueryData(key, data);
      for (const [key, data] of previous.saved) queryClient.setQueryData(key, data);
    },

    onSettled: (_data, _error, { userId }) => {
      void queryClient.invalidateQueries({ queryKey: bookmarkKeys.mine(userId) });
      void queryClient.invalidateQueries({ queryKey: bookmarkKeys.saved(userId) });
    },
  });
}
