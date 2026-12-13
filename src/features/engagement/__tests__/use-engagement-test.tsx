import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import type { PropsWithChildren } from "react";

import { useAuth } from "@/features/auth/auth-provider";
import { useMyLikes, useToggleLike } from "@/features/likes/queries";
import { useMyBookmarks, useToggleBookmark } from "@/features/bookmarks/queries";
import { createQueryClient } from "@/lib/query-client";

import { useCompletePendingEngagement, useEngagement } from "../use-engagement";
import { clearPendingAction, setPendingAction } from "../pending-action";

jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("@/features/auth/auth-provider", () => ({ useAuth: jest.fn() }));
jest.mock("@/features/likes/queries", () => ({
  useMyLikes: jest.fn(),
  useToggleLike: jest.fn(),
}));
jest.mock("@/features/bookmarks/queries", () => ({
  useMyBookmarks: jest.fn(),
  useToggleBookmark: jest.fn(),
}));

const mockUseAuth = useAuth as jest.Mock;
const mockUseMyLikes = useMyLikes as jest.Mock;
const mockUseToggleLike = useToggleLike as jest.Mock;
const mockUseMyBookmarks = useMyBookmarks as jest.Mock;
const mockUseToggleBookmark = useToggleBookmark as jest.Mock;

const like = { mutateAsync: jest.fn(), mutate: jest.fn() };
const bookmark = { mutateAsync: jest.fn(), mutate: jest.fn() };

function wrapper({ children }: PropsWithChildren) {
  return <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  jest.clearAllMocks();
  clearPendingAction();

  mockUseAuth.mockReturnValue({ session: null, loading: false });
  mockUseMyLikes.mockReturnValue({ data: new Set(["f-2"]) });
  mockUseMyBookmarks.mockReturnValue({ data: new Set() });
  mockUseToggleLike.mockReturnValue(like);
  mockUseToggleBookmark.mockReturnValue(bookmark);
});

describe("useEngagement", () => {
  test("reflects liked/bookmarked from the mine sets", async () => {
    mockUseMyLikes.mockReturnValue({ data: new Set(["f-1"]) });
    mockUseMyBookmarks.mockReturnValue({ data: new Set(["f-1"]) });

    const { result } = await renderHook(() => useEngagement("f-1"), { wrapper });

    expect(result.current.liked).toBe(true);
    expect(result.current.bookmarked).toBe(true);
  });

  test("a Visitor's like sets the pending action and routes to sign-in", async () => {
    const { result } = await renderHook(() => useEngagement("f-1"), { wrapper });

    await act(async () => {
      await result.current.toggleLike();
    });

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/sign-in",
      params: { next: "/tip/f-1" },
    });
    expect(like.mutateAsync).not.toHaveBeenCalled();
  });

  test("a Visitor's bookmark sets the pending action and routes to sign-in", async () => {
    const { result } = await renderHook(() => useEngagement("f-1"), { wrapper });

    await act(async () => {
      await result.current.toggleBookmark();
    });

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/sign-in",
      params: { next: "/tip/f-1" },
    });
    expect(bookmark.mutateAsync).not.toHaveBeenCalled();
  });

  test("a Member's like calls the toggle mutation with the current state", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      loading: false,
    });

    const { result } = await renderHook(() => useEngagement("f-1"), { wrapper });

    await act(async () => {
      await result.current.toggleLike();
    });

    expect(router.push).not.toHaveBeenCalled();
    expect(like.mutateAsync).toHaveBeenCalledWith({ tipId: "f-1", userId: "u-1", liked: false });
  });

  test("a Member's unlike passes liked: true", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      loading: false,
    });
    mockUseMyLikes.mockReturnValue({ data: new Set(["f-1"]) });

    const { result } = await renderHook(() => useEngagement("f-1"), { wrapper });

    await act(async () => {
      await result.current.toggleLike();
    });

    expect(like.mutateAsync).toHaveBeenCalledWith({ tipId: "f-1", userId: "u-1", liked: true });
  });
});

describe("useCompletePendingEngagement", () => {
  test("applies a pending like once auth resolves", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      loading: false,
    });
    setPendingAction({ type: "like", tipId: "f-1" });

    await renderHook(() => useCompletePendingEngagement("f-1"), { wrapper });
    await waitFor(() =>
      expect(like.mutate).toHaveBeenCalledWith({ tipId: "f-1", userId: "u-1", liked: false }),
    );
  });

  test("applies a pending bookmark once auth resolves", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      loading: false,
    });
    setPendingAction({ type: "bookmark", tipId: "f-1" });

    await renderHook(() => useCompletePendingEngagement("f-1"), { wrapper });
    await waitFor(() =>
      expect(bookmark.mutate).toHaveBeenCalledWith({ tipId: "f-1", userId: "u-1", liked: false }),
    );
  });

  test("does nothing while auth is still loading", async () => {
    mockUseAuth.mockReturnValue({ session: null, loading: true });
    setPendingAction({ type: "like", tipId: "f-1" });

    await renderHook(() => useCompletePendingEngagement("f-1"), { wrapper });

    expect(like.mutate).not.toHaveBeenCalled();
  });

  test("ignores a pending action for a different item", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      loading: false,
    });
    setPendingAction({ type: "like", tipId: "f-2" });

    await renderHook(() => useCompletePendingEngagement("f-1"), { wrapper });

    expect(like.mutate).not.toHaveBeenCalled();
  });
});
