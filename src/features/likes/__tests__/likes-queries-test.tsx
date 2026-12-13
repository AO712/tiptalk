import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { PropsWithChildren } from "react";

import { createQueryClient } from "@/lib/query-client";

import { likeTip, unlikeTip, fetchMyLikedTipIds } from "../api";
import { likeKeys, useMyLikes, useToggleLike } from "../queries";

jest.mock("../api", () => ({
  fetchMyLikedTipIds: jest.fn(),
  likeTip: jest.fn(),
  unlikeTip: jest.fn(),
}));

const mockFetch = fetchMyLikedTipIds as jest.Mock;
const mockLike = likeTip as jest.Mock;
const mockUnlike = unlikeTip as jest.Mock;

const detail = {
  id: "f-1",
  kind: "tip" as const,
  title: "Freeze ginger",
  excerpt: "…",
  body: "…",
  categoryId: "cooking",
  categoryName: "Cooking",
  authorId: "u-9",
  authorName: "Maya Chen",
  createdAt: "2026-12-13T09:00:00.000Z",
  likeCount: 4,
  steps: [],
};

function feedData(likeCount: number) {
  return {
    pages: [
      {
        items: [
          {
            id: "f-1",
            kind: "tip" as const,
            title: "Freeze ginger",
            excerpt: "…",
            categoryId: "cooking",
            categoryName: "Cooking",
            authorName: "Maya Chen",
            createdAt: "2026-12-13T09:00:00.000Z",
            likeCount,
          },
        ],
        nextCursor: null,
      },
    ],
    pageParams: [null],
  };
}

function setup() {
  const client = createQueryClient();
  client.setQueryData(likeKeys.mine("u-1"), ["f-2"]);
  client.setQueryData(["feed", "list", null], feedData(4));
  client.setQueryData(["tips", "detail", "f-1"], detail);

  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return { client, wrapper };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFetch.mockResolvedValue(["f-2"]);
  mockLike.mockResolvedValue(undefined);
  mockUnlike.mockResolvedValue(undefined);
});

test("useMyLikes exposes the Member's likes as a Set", async () => {
  const client = createQueryClient();
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  const { result } = await renderHook(() => useMyLikes("u-1"), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));

  expect(mockFetch).toHaveBeenCalledWith("u-1");
  expect(result.current.data?.has("f-2")).toBe(true);
  expect(result.current.data?.has("f-1")).toBe(false);
});

test("liking updates the mine set and both counts optimistically", async () => {
  const { client, wrapper } = setup();
  const { result } = await renderHook(() => useToggleLike(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync({ tipId: "f-1", userId: "u-1", liked: false });
  });

  expect(mockLike).toHaveBeenCalledWith("f-1", "u-1");
  expect(client.getQueryData<string[]>(likeKeys.mine("u-1"))).toContain("f-1");
  expect(
    client.getQueryData<ReturnType<typeof feedData>>(["feed", "list", null])?.pages[0].items[0]
      .likeCount,
  ).toBe(5);
  expect(client.getQueryData<typeof detail>(["tips", "detail", "f-1"])?.likeCount).toBe(5);
});

test("unliking calls unlikeTip and decrements the counts", async () => {
  const { client, wrapper } = setup();
  client.setQueryData(likeKeys.mine("u-1"), ["f-1", "f-2"]);

  const { result } = await renderHook(() => useToggleLike(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync({ tipId: "f-1", userId: "u-1", liked: true });
  });

  expect(mockUnlike).toHaveBeenCalledWith("f-1", "u-1");
  expect(client.getQueryData<string[]>(likeKeys.mine("u-1"))).not.toContain("f-1");
  expect(client.getQueryData<typeof detail>(["tips", "detail", "f-1"])?.likeCount).toBe(3);
});

test("a failed like restores the mine set and the counts", async () => {
  mockLike.mockRejectedValue(new Error("offline"));

  const { client, wrapper } = setup();
  const { result } = await renderHook(() => useToggleLike(), { wrapper });

  await act(async () => {
    await expect(
      result.current.mutateAsync({ tipId: "f-1", userId: "u-1", liked: false }),
    ).rejects.toThrow("offline");
  });

  // Everything rolled back to its previous value.
  expect(client.getQueryData<string[]>(likeKeys.mine("u-1"))).toEqual(["f-2"]);
  expect(
    client.getQueryData<ReturnType<typeof feedData>>(["feed", "list", null])?.pages[0].items[0]
      .likeCount,
  ).toBe(4);
  expect(client.getQueryData<typeof detail>(["tips", "detail", "f-1"])?.likeCount).toBe(4);
});
