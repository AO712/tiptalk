import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { PropsWithChildren } from "react";

import { createQueryClient } from "@/lib/query-client";

import { bookmarkTip, unbookmarkTip, fetchMyBookmarkedTipIds } from "../api";
import { bookmarkKeys, useMyBookmarks, useToggleBookmark } from "../queries";

jest.mock("../api", () => ({
  fetchMyBookmarkedTipIds: jest.fn(),
  fetchSavedTips: jest.fn(),
  bookmarkTip: jest.fn(),
  unbookmarkTip: jest.fn(),
}));

const mockFetch = fetchMyBookmarkedTipIds as jest.Mock;
const mockBookmark = bookmarkTip as jest.Mock;
const mockUnbookmark = unbookmarkTip as jest.Mock;

const savedItem = {
  id: "f-1",
  kind: "tip" as const,
  title: "Freeze ginger",
  excerpt: "…",
  categoryId: "cooking",
  categoryName: "Cooking",
  authorName: "Maya Chen",
  createdAt: "2026-12-13T09:00:00.000Z",
  likeCount: 4,
};

function setup() {
  const client = createQueryClient();
  client.setQueryData(bookmarkKeys.mine("u-1"), ["f-2"]);
  client.setQueryData(bookmarkKeys.saved("u-1"), [savedItem]);

  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return { client, wrapper };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFetch.mockResolvedValue(["f-2"]);
  mockBookmark.mockResolvedValue(undefined);
  mockUnbookmark.mockResolvedValue(undefined);
});

test("useMyBookmarks exposes the Member's saves as a Set", async () => {
  const client = createQueryClient();
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  const { result } = await renderHook(() => useMyBookmarks("u-1"), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));

  expect(mockFetch).toHaveBeenCalledWith("u-1");
  expect(result.current.data?.has("f-2")).toBe(true);
  expect(result.current.data?.has("f-1")).toBe(false);
});

test("bookmarking adds to the mine set", async () => {
  const { client, wrapper } = setup();
  const { result } = await renderHook(() => useToggleBookmark(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync({ tipId: "f-1", userId: "u-1", liked: false });
  });

  expect(mockBookmark).toHaveBeenCalledWith("f-1", "u-1");
  expect(client.getQueryData<string[]>(bookmarkKeys.mine("u-1"))).toContain("f-1");
});

test("unbookmarking removes from mine and drops the Saved row immediately", async () => {
  const { client, wrapper } = setup();
  client.setQueryData(bookmarkKeys.mine("u-1"), ["f-1", "f-2"]);

  const { result } = await renderHook(() => useToggleBookmark(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync({ tipId: "f-1", userId: "u-1", liked: true });
  });

  expect(mockUnbookmark).toHaveBeenCalledWith("f-1", "u-1");
  expect(client.getQueryData<string[]>(bookmarkKeys.mine("u-1"))).not.toContain("f-1");
  expect(client.getQueryData<(typeof savedItem)[]>(bookmarkKeys.saved("u-1"))).toEqual([]);
});

test("a failed unbookmark restores the Saved row and the mine set", async () => {
  mockUnbookmark.mockRejectedValue(new Error("offline"));

  const { client, wrapper } = setup();
  client.setQueryData(bookmarkKeys.mine("u-1"), ["f-1", "f-2"]);

  const { result } = await renderHook(() => useToggleBookmark(), { wrapper });

  await act(async () => {
    await expect(
      result.current.mutateAsync({ tipId: "f-1", userId: "u-1", liked: true }),
    ).rejects.toThrow("offline");
  });

  expect(client.getQueryData<string[]>(bookmarkKeys.mine("u-1"))).toEqual(["f-1", "f-2"]);
  expect(client.getQueryData<(typeof savedItem)[]>(bookmarkKeys.saved("u-1"))).toEqual([savedItem]);
});
