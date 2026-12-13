import { useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";

import { feedKeys } from "@/features/feed/queries";
import type { FeedPage } from "@/features/feed/api";
import { tipKeys } from "@/features/tips/queries";
import type { TipDetail } from "@/features/tips/types";

import { fetchMyLikedTipIds, likeTip, unlikeTip } from "./api";

export const likeKeys = {
  all: ["likes", "mine"] as const,
  mine: (userId: string) => [...likeKeys.all, userId] as const,
};

/**
 * The Member's liked tip ids, as a Set. The raw query value is a `string[]`;
 * `select` turns it into a Set for O(1) membership checks on every card.
 */
export function useMyLikes(userId: string | undefined) {
  return useQuery({
    queryKey: likeKeys.mine(userId ?? ""),
    queryFn: () => fetchMyLikedTipIds(userId as string),
    enabled: Boolean(userId),
    select: (ids: string[]) => new Set(ids),
  });
}

type ToggleLikeInput = {
  tipId: string;
  userId: string;
  /** Current state: `true` means "unlike", `false` means "like". */
  liked: boolean;
};

/**
 * Optimistic like/unlike. The button state lives in `useMyLikes`; the count
 * lives in the feed pages and the detail cache. All three are updated together
 * on mutate, restored together on error, and reconciled with the server on
 * settle — so the UI never shows a count the server didn't accept.
 */
export function useToggleLike() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tipId, userId, liked }: ToggleLikeInput) =>
      liked ? unlikeTip(tipId, userId) : likeTip(tipId, userId),

    onMutate: async ({ tipId, liked }) => {
      await queryClient.cancelQueries({ queryKey: likeKeys.all });
      await queryClient.cancelQueries({ queryKey: feedKeys.all });
      await queryClient.cancelQueries({ queryKey: tipKeys.detail(tipId) });

      const previous = {
        mine: queryClient.getQueriesData<string[]>({ queryKey: likeKeys.all }),
        feed: queryClient.getQueriesData<InfiniteData<FeedPage>>({ queryKey: feedKeys.all }),
        detail: queryClient.getQueryData<TipDetail>(tipKeys.detail(tipId)),
      };

      const delta = liked ? -1 : 1;

      queryClient.setQueriesData<string[]>({ queryKey: likeKeys.all }, (old) => {
        if (!old) return old;
        return liked ? old.filter((id) => id !== tipId) : [...new Set([...old, tipId])];
      });

      queryClient.setQueriesData<InfiniteData<FeedPage>>({ queryKey: feedKeys.all }, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            items: page.items.map((item) =>
              item.id === tipId ? { ...item, likeCount: item.likeCount + delta } : item,
            ),
          })),
        };
      });

      queryClient.setQueryData<TipDetail>(tipKeys.detail(tipId), (old) =>
        old ? { ...old, likeCount: old.likeCount + delta } : old,
      );

      return previous;
    },

    onError: (_error, { tipId }, previous) => {
      if (!previous) return;
      for (const [key, data] of previous.mine) queryClient.setQueryData(key, data);
      for (const [key, data] of previous.feed) queryClient.setQueryData(key, data);
      if (previous.detail) queryClient.setQueryData(tipKeys.detail(tipId), previous.detail);
    },

    onSettled: (_data, _error, { tipId }) => {
      void queryClient.invalidateQueries({ queryKey: likeKeys.all });
      void queryClient.invalidateQueries({ queryKey: feedKeys.all });
      void queryClient.invalidateQueries({ queryKey: tipKeys.detail(tipId) });
    },
  });
}
