import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import { useAuth } from "@/features/auth/auth-provider";
import { useCategories } from "@/features/categories/queries";

import { FeedScreen } from "../feed-screen";
import { useFeed } from "../queries";

jest.mock("../queries", () => ({ useFeed: jest.fn() }));
jest.mock("@/features/categories/queries", () => ({ useCategories: jest.fn() }));
jest.mock("@/features/auth/auth-provider", () => ({ useAuth: jest.fn() }));
jest.mock("@/features/engagement/use-engagement", () => ({ useEngagement: jest.fn() }));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));

const mockUseFeed = useFeed as jest.Mock;
const mockUseCategories = useCategories as jest.Mock;
const mockUseAuth = useAuth as jest.Mock;
const mockUseEngagement = jest.requireMock("@/features/engagement/use-engagement")
  .useEngagement as jest.Mock;

const categories = [
  { id: "technology", name: "Technology", position: 1 },
  { id: "cooking", name: "Cooking", position: 3 },
  { id: "money", name: "Money", position: 6 },
];

const item = {
  id: "f-1",
  kind: "tip" as const,
  title: "Freeze ginger before grating",
  excerpt: "Frozen ginger grates into fine threads instead of stringy pulp.",
  categoryId: "cooking",
  categoryName: "Cooking",
  authorName: "Maya Chen",
  createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  likeCount: 4,
};

type FeedResult = {
  data?: {
    pages: { items: (typeof item)[]; nextCursor: { createdAt: string; id: string } | null }[];
  };
  isPending?: boolean;
  isSuccess?: boolean;
  isError?: boolean;
  isRefetchError?: boolean;
  isRefetching?: boolean;
  isFetchingNextPage?: boolean;
  isFetchNextPageError?: boolean;
  hasNextPage?: boolean;
  dataUpdatedAt?: number;
  refetch?: jest.Mock;
  fetchNextPage?: jest.Mock;
};

function feed(overrides: FeedResult = {}) {
  return {
    data: { pages: [{ items: [item], nextCursor: null }] },
    isPending: false,
    isSuccess: true,
    isError: false,
    isRefetchError: false,
    isRefetching: false,
    isFetchingNextPage: false,
    hasNextPage: false,
    dataUpdatedAt: Date.now(),
    refetch: jest.fn(),
    fetchNextPage: jest.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuth.mockReturnValue({ session: null, member: null, loading: false, signOut: jest.fn() });
  mockUseCategories.mockReturnValue({ data: categories, isPending: false });
  mockUseFeed.mockReturnValue(feed());
  mockUseEngagement.mockReturnValue({
    liked: false,
    bookmarked: false,
    toggleLike: jest.fn(),
    toggleBookmark: jest.fn(),
  });
});

describe("FeedScreen", () => {
  test("renders cards for a Visitor without an auth gate", async () => {
    await render(<FeedScreen />);

    expect(screen.getByText("Freeze ginger before grating")).toBeTruthy();
    expect(screen.getByText(item.excerpt)).toBeTruthy();
    expect(screen.getByText("Maya Chen")).toBeTruthy();
    expect(screen.getByText("4 likes")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cooking" })).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  test("shows a skeleton while the first page loads", async () => {
    mockUseFeed.mockReturnValue(feed({ data: undefined, isPending: true, isSuccess: false }));

    await render(<FeedScreen />);

    expect(screen.getByTestId("feed-skeleton")).toBeTruthy();
    expect(screen.queryByText(item.title)).toBeNull();
  });

  test("shows an empty state when no tips exist", async () => {
    mockUseFeed.mockReturnValue(feed({ data: { pages: [{ items: [], nextCursor: null }] } }));

    await render(<FeedScreen />);

    expect(screen.getByText("Nothing here yet.")).toBeTruthy();
    expect(screen.queryByTestId("feed-skeleton")).toBeNull();
  });

  test("shows an error state with retry when the first page fails", async () => {
    const refetch = jest.fn();
    mockUseFeed.mockReturnValue(
      feed({ data: undefined, isPending: false, isSuccess: false, isError: true, refetch }),
    );

    await render(<FeedScreen />);
    expect(screen.getByText("Couldn't load the feed.")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalled();
  });

  test("keeps the old list and shows when it was loaded when a refresh fails", async () => {
    const refetch = jest.fn();
    mockUseFeed.mockReturnValue(feed({ isRefetchError: true, refetch }));

    await render(<FeedScreen />);

    expect(screen.getByText(/Showing tips from/)).toBeTruthy();
    expect(screen.getByText(item.title)).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalled();
  });

  test("keeps the old list and offers retry when the next page fails", async () => {
    const refetch = jest.fn();
    mockUseFeed.mockReturnValue(
      feed({
        isFetchNextPageError: true,
        hasNextPage: true,
        refetch,
      }),
    );

    await render(<FeedScreen />);

    expect(screen.getByText(/Showing tips from/)).toBeTruthy();
    expect(screen.getByText(item.title)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
  });

  test('says "1 like" for a single like', async () => {
    mockUseFeed.mockReturnValue(
      feed({ data: { pages: [{ items: [{ ...item, likeCount: 1 }], nextCursor: null }] } }),
    );

    await render(<FeedScreen />);

    expect(screen.getByText("1 like")).toBeTruthy();
  });

  test("appends the next page when the list nears the end", async () => {
    const fetchNextPage = jest.fn();
    mockUseFeed.mockReturnValue(
      feed({
        data: {
          pages: [{ items: [item], nextCursor: { createdAt: item.createdAt, id: item.id } }],
        },
        hasNextPage: true,
        fetchNextPage,
      }),
    );

    await render(<FeedScreen />);
    await fireEvent(screen.getByTestId("feed-list"), "onEndReached");

    expect(fetchNextPage).toHaveBeenCalledTimes(1);
  });

  test("refreshes the feed on pull-to-refresh", async () => {
    const refetch = jest.fn();
    mockUseFeed.mockReturnValue(feed({ refetch }));

    await render(<FeedScreen />);
    await fireEvent(screen.getByTestId("feed-list"), "onRefresh");

    expect(refetch).toHaveBeenCalled();
  });

  test("filters the feed when a category is chosen", async () => {
    await render(<FeedScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Cooking" }));
    expect(useFeed).toHaveBeenLastCalledWith("cooking");

    await fireEvent.press(screen.getByRole("button", { name: "All" }));
    expect(useFeed).toHaveBeenLastCalledWith(null);
  });

  test("offers a way to retry when the category list fails to load", async () => {
    const refetch = jest.fn();
    mockUseCategories.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      refetch,
    });

    await render(<FeedScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Retry categories" }));

    expect(refetch).toHaveBeenCalled();
  });

  test("offers a Visitor a way to sign in from the header", async () => {
    await render(<FeedScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    expect(router.push).toHaveBeenCalledWith("/sign-in");
  });

  test("lets a signed-in Member sign out from the header", async () => {
    const signOut = jest.fn();
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      member: { id: "u-1", displayName: "Maya Chen", avatarUrl: null },
      loading: false,
      signOut,
    });

    await render(<FeedScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));

    expect(signOut).toHaveBeenCalled();
  });

  test("opens a tip detail from a card", async () => {
    await render(<FeedScreen />);

    await fireEvent.press(
      screen.getByRole("button", { name: "Open Freeze ginger before grating" }),
    );

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/tip/[id]",
      params: { id: "f-1" },
    });
  });

  test("offers no publish, edit, or delete actions", async () => {
    await render(<FeedScreen />);

    for (const name of ["Publish", "Edit", "Delete"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  test("a card's like and save call the shared engagement toggles", async () => {
    const toggleLike = jest.fn();
    const toggleBookmark = jest.fn();
    mockUseEngagement.mockReturnValue({
      liked: false,
      bookmarked: false,
      toggleLike,
      toggleBookmark,
    });

    await render(<FeedScreen />);

    await fireEvent.press(
      screen.getByRole("button", { name: "Like Freeze ginger before grating" }),
    );
    expect(toggleLike).toHaveBeenCalled();

    await fireEvent.press(
      screen.getByRole("button", { name: "Save Freeze ginger before grating" }),
    );
    expect(toggleBookmark).toHaveBeenCalled();
  });
});
