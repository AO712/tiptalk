import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { PropsWithChildren } from "react";

import { feedKeys } from "@/features/feed/queries";
import { tipKeys } from "@/features/tips/queries";
import { createQueryClient } from "@/lib/query-client";

import { fetchProfile, fetchProfileStats, updateDisplayName } from "../api";
import { profileKeys, useProfile, useProfileStats, useUpdateDisplayName } from "../queries";

jest.mock("../api", () => ({
  fetchProfile: jest.fn(),
  fetchProfileStats: jest.fn(),
  updateDisplayName: jest.fn(),
}));

const mockFetchProfile = fetchProfile as jest.Mock;
const mockFetchStats = fetchProfileStats as jest.Mock;
const mockUpdate = updateDisplayName as jest.Mock;

const profile = {
  id: "u-1",
  displayName: "Maya Chen",
  avatarUrl: null,
  joinedAt: "2026-12-13T09:00:00.000Z",
};

function feedData() {
  return {
    pages: [{ items: [], nextCursor: null }],
    pageParams: [null],
  };
}

function wrapperFor(client: ReturnType<typeof createQueryClient>) {
  return function Wrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFetchProfile.mockResolvedValue(profile);
  mockFetchStats.mockResolvedValue({ itemCount: 4, likesReceived: 12 });
  mockUpdate.mockResolvedValue(undefined);
});

test("useProfile exposes the Member's profile", async () => {
  const client = createQueryClient();
  const { result } = await renderHook(() => useProfile("u-1"), {
    wrapper: wrapperFor(client),
  });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));

  expect(mockFetchProfile).toHaveBeenCalledWith("u-1");
  expect(result.current.data).toEqual(profile);
});

test("useProfileStats exposes the item count and likes received", async () => {
  const client = createQueryClient();
  const { result } = await renderHook(() => useProfileStats("u-1"), {
    wrapper: wrapperFor(client),
  });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));

  expect(mockFetchStats).toHaveBeenCalledWith("u-1");
  expect(result.current.data).toEqual({ itemCount: 4, likesReceived: 12 });
});

test("saving a display name updates the profile optimistically and refreshes published content", async () => {
  const client = createQueryClient();
  client.setQueryData(profileKeys.detail("u-1"), profile);
  client.setQueryData(feedKeys.list(null), feedData());
  client.setQueryData(tipKeys.detail("f-1"), { id: "f-1", authorName: "Maya Chen" });

  const { result } = await renderHook(() => useUpdateDisplayName("u-1"), {
    wrapper: wrapperFor(client),
  });

  await act(async () => {
    await result.current.mutateAsync("  Noah Idris  ");
  });

  expect(mockUpdate).toHaveBeenCalledWith("u-1", "Noah Idris");
  expect(client.getQueryData<typeof profile>(profileKeys.detail("u-1"))?.displayName).toBe(
    "Noah Idris",
  );
  expect(client.getQueryState(feedKeys.list(null))?.isInvalidated).toBe(true);
  expect(client.getQueryState(tipKeys.detail("f-1"))?.isInvalidated).toBe(true);
});

test("a failed display-name save rolls the profile back", async () => {
  mockUpdate.mockRejectedValue(new Error("offline"));

  const client = createQueryClient();
  client.setQueryData(profileKeys.detail("u-1"), profile);

  const { result } = await renderHook(() => useUpdateDisplayName("u-1"), {
    wrapper: wrapperFor(client),
  });

  await act(async () => {
    await expect(result.current.mutateAsync("Noah Idris")).rejects.toThrow("offline");
  });

  expect(client.getQueryData<typeof profile>(profileKeys.detail("u-1"))?.displayName).toBe(
    "Maya Chen",
  );
});
