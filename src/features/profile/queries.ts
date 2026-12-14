import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { feedKeys } from "@/features/feed/queries";
import { tipKeys } from "@/features/tips/queries";

import { fetchProfile, fetchProfileStats, updateDisplayName, type Profile } from "./api";

export const profileKeys = {
  all: ["profile"] as const,
  detail: (userId: string) => [...profileKeys.all, "detail", userId] as const,
  stats: (userId: string) => [...profileKeys.all, "stats", userId] as const,
};

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: profileKeys.detail(userId ?? ""),
    queryFn: () => fetchProfile(userId as string),
    enabled: Boolean(userId),
  });
}

export function useProfileStats(userId: string | undefined) {
  return useQuery({
    queryKey: profileKeys.stats(userId ?? ""),
    queryFn: () => fetchProfileStats(userId as string),
    enabled: Boolean(userId),
  });
}

/**
 * Rename optimistically: the summary swaps immediately, the previous name is
 * restored on error, and feed/detail caches are invalidated on settle so the
 * Member's published content shows the new author name.
 */
export function useUpdateDisplayName(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (displayName: string) => updateDisplayName(userId, displayName.trim()),

    onMutate: async (displayName) => {
      await queryClient.cancelQueries({ queryKey: profileKeys.detail(userId) });

      const previous = queryClient.getQueryData<Profile>(profileKeys.detail(userId));

      if (previous) {
        queryClient.setQueryData<Profile>(profileKeys.detail(userId), {
          ...previous,
          displayName: displayName.trim(),
        });
      }

      return { previous };
    },

    onError: (_error, _displayName, context) => {
      if (context?.previous) {
        queryClient.setQueryData(profileKeys.detail(userId), context.previous);
      }
    },

    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: profileKeys.all });
      void queryClient.invalidateQueries({ queryKey: feedKeys.all });
      void queryClient.invalidateQueries({ queryKey: tipKeys.all });
    },
  });
}
