import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { feedKeys } from "@/features/feed/queries";
import { tipKeys } from "@/features/tips/queries";

import { createTip, deleteTip, fetchMyTips, updateTip } from "./api";
import type { EditorPayload } from "./schema";

export const myContentKeys = {
  all: ["my-content"] as const,
  list: (authorId: string) => [...myContentKeys.all, authorId] as const,
};

/** The Member's own Tips and Guides, newest first. */
export function useMyTips(authorId: string) {
  return useQuery({
    queryKey: myContentKeys.list(authorId),
    queryFn: () => fetchMyTips(authorId),
  });
}

function feedAndMineInvalidations(queryClient: ReturnType<typeof useQueryClient>) {
  return [
    queryClient.invalidateQueries({ queryKey: feedKeys.all }),
    queryClient.invalidateQueries({ queryKey: myContentKeys.all }),
  ];
}

export function usePublishTip(authorId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: EditorPayload) => createTip(payload, authorId),
    onSuccess: () => Promise.all(feedAndMineInvalidations(queryClient)),
  });
}

export function useUpdateTip(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: EditorPayload) => updateTip(id, payload),
    onSuccess: () =>
      Promise.all([
        ...feedAndMineInvalidations(queryClient),
        queryClient.invalidateQueries({ queryKey: tipKeys.detail(id) }),
      ]),
  });
}

export function useDeleteTip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteTip(id),
    onSuccess: async (_result, id) => {
      // The row is gone; drop the cached detail instead of refetching a 404.
      queryClient.removeQueries({ queryKey: tipKeys.detail(id) });
      await Promise.all(feedAndMineInvalidations(queryClient));
    },
  });
}
