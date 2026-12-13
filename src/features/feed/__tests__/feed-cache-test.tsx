import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react-native";

import { createQueryClient } from "@/lib/query-client";

import { FeedScreen } from "../feed-screen";
import { fetchFeedPage } from "../api";
import { fetchCategories } from "@/features/categories/api";

jest.mock("../api", () => ({ fetchFeedPage: jest.fn() }));
jest.mock("@/features/categories/api", () => ({ fetchCategories: jest.fn() }));
jest.mock("@/features/auth/auth-provider", () => ({
  useAuth: () => ({ session: null, member: null, loading: false, signOut: jest.fn() }),
}));
jest.mock("@/features/engagement/use-engagement", () => ({
  useEngagement: () => ({
    liked: false,
    bookmarked: false,
    toggleLike: jest.fn(),
    toggleBookmark: jest.fn(),
  }),
}));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));

const mockFetchFeedPage = fetchFeedPage as jest.Mock;
const mockFetchCategories = fetchCategories as jest.Mock;

const item = {
  id: "f-1",
  kind: "tip",
  title: "Freeze ginger before grating",
  excerpt: "Frozen ginger grates into fine threads.",
  categoryId: "cooking",
  categoryName: "Cooking",
  authorName: "Maya Chen",
  createdAt: "2026-12-12T09:00:00.000Z",
  likeCount: 4,
};

beforeEach(() => {
  jest.clearAllMocks();
  // React Query schedules a long gc timer after the first screen unmounts.
  // Fake only the timer APIs; leaving setImmediate/queueMicrotask real keeps
  // React's act() sequencing intact.
  jest.useFakeTimers({ doNotFake: ["setImmediate", "queueMicrotask", "nextTick"] });
  mockFetchFeedPage.mockResolvedValue({ items: [item], nextCursor: null });
  mockFetchCategories.mockResolvedValue([{ id: "cooking", name: "Cooking", position: 3 }]);
});

afterEach(() => {
  jest.useRealTimers();
});

test("does not re-fetch the feed when returning from a detail screen", async () => {
  const queryClient = createQueryClient();
  // A short gc window keeps this test's cache timers finite; the remount
  // clears the pending timer, so nothing outlives the assertion.
  queryClient.setDefaultOptions({
    queries: { ...queryClient.getDefaultOptions().queries, gcTime: 10_000 },
  });

  const first = await render(
    <QueryClientProvider client={queryClient}>
      <FeedScreen />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(screen.getByText(item.title)).toBeTruthy());
  first.unmount();

  await render(
    <QueryClientProvider client={queryClient}>
      <FeedScreen />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(screen.getByText(item.title)).toBeTruthy());

  expect(mockFetchFeedPage).toHaveBeenCalledTimes(1);
});
