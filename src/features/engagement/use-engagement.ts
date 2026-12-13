import { useEffect } from "react";
import { router } from "expo-router";

import { useAuth } from "@/features/auth/auth-provider";
import { useToggleBookmark, useMyBookmarks } from "@/features/bookmarks/queries";
import { useToggleLike, useMyLikes } from "@/features/likes/queries";

import { setPendingAction, takePendingAction } from "./pending-action";

export type Engagement = {
  liked: boolean;
  bookmarked: boolean;
  toggleLike: () => Promise<void>;
  toggleBookmark: () => Promise<void>;
};

/**
 * The shared like/save state and toggles for one item, used by feed cards,
 * Saved cards, and the detail screen. Signed-out taps remember the intent and
 * route to sign-in with a `next` back to the item; signed-in taps mutate.
 */
export function useEngagement(tipId: string): Engagement {
  const { session } = useAuth();
  const userId = session?.user.id;

  const likedQuery = useMyLikes(userId);
  const bookmarkedQuery = useMyBookmarks(userId);
  const like = useToggleLike();
  const bookmark = useToggleBookmark();

  const liked = Boolean(tipId) && (likedQuery.data?.has(tipId) ?? false);
  const bookmarked = Boolean(tipId) && (bookmarkedQuery.data?.has(tipId) ?? false);

  function continueAfterSignIn(type: "like" | "bookmark") {
    setPendingAction({ type, tipId });
    router.push({ pathname: "/sign-in", params: { next: `/tip/${tipId}` } });
  }

  async function toggleLike() {
    if (!userId) {
      continueAfterSignIn("like");
      return;
    }

    await like.mutateAsync({ tipId, userId, liked });
  }

  async function toggleBookmark() {
    if (!userId) {
      continueAfterSignIn("bookmark");
      return;
    }

    await bookmark.mutateAsync({ tipId, userId, liked: bookmarked });
  }

  return { liked, bookmarked, toggleLike, toggleBookmark };
}

/**
 * Fires the Visitor's pending action once auth resolves. Mounted on the detail
 * screen — the `next` target every signed-out tap returns to.
 */
export function useCompletePendingEngagement(tipId: string): void {
  const { session, loading } = useAuth();
  const userId = session?.user.id;
  const like = useToggleLike();
  const bookmark = useToggleBookmark();

  useEffect(() => {
    if (loading || !userId || !tipId) return;

    const action = takePendingAction(tipId);
    if (!action) return;

    // A Visitor could not have liked/saved while signed out, so the pending
    // action is always an add. Insert (not toggle) so a returning account that
    // already saved the item is not silently unsaved.
    if (action.type === "like") {
      like.mutate({ tipId, userId, liked: false });
    } else {
      bookmark.mutate({ tipId, userId, liked: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, userId, tipId]);
}
