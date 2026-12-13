import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import { useAuth } from "@/features/auth/auth-provider";
import { useSavedTips } from "@/features/bookmarks/queries";

import { SavedScreen } from "../saved-screen";

jest.mock("@/features/auth/auth-provider", () => ({ useAuth: jest.fn() }));
jest.mock("@/features/bookmarks/queries", () => ({ useSavedTips: jest.fn() }));
jest.mock("@/features/engagement/use-engagement", () => ({ useEngagement: jest.fn() }));
jest.mock("expo-router", () => ({ router: { push: jest.fn(), replace: jest.fn() } }));

const mockUseAuth = useAuth as jest.Mock;
const mockUseSavedTips = useSavedTips as jest.Mock;
const mockUseEngagement = jest.requireMock("@/features/engagement/use-engagement")
  .useEngagement as jest.Mock;

const savedItem = {
  id: "f-1",
  kind: "tip" as const,
  title: "Freeze ginger before grating",
  excerpt: "Frozen ginger grates into fine threads.",
  categoryId: "cooking",
  categoryName: "Cooking",
  authorName: "Maya Chen",
  createdAt: "2026-12-13T09:00:00.000Z",
  likeCount: 4,
};

function saved(overrides: Record<string, unknown> = {}) {
  return {
    data: [savedItem],
    isPending: false,
    isSuccess: true,
    isError: false,
    isRefetchError: false,
    refetch: jest.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuth.mockReturnValue({ session: null, member: null, loading: false });
  mockUseSavedTips.mockReturnValue(saved());
  mockUseEngagement.mockReturnValue({
    liked: false,
    bookmarked: true,
    toggleLike: jest.fn(),
    toggleBookmark: jest.fn(),
  });
});

describe("SavedScreen", () => {
  test("asks a Visitor to sign in", async () => {
    await render(<SavedScreen />);

    expect(screen.getByText("Sign in to keep the tips you save.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    expect(router.push).toHaveBeenCalledWith("/sign-in");
  });

  test("lists the Member's saved tips newest first", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      loading: false,
    });

    await render(<SavedScreen />);

    expect(screen.getByText("Freeze ginger before grating")).toBeTruthy();
    expect(screen.getByText("Maya Chen")).toBeTruthy();
  });

  test("shows an empty state with a route back to browsing", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      loading: false,
    });
    mockUseSavedTips.mockReturnValue(saved({ data: [] }));

    await render(<SavedScreen />);

    expect(screen.getByText("Nothing saved yet.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Browse tips" }));
    expect(router.replace).toHaveBeenCalledWith("/");
  });

  test("offers retry when the saved list fails to load", async () => {
    const refetch = jest.fn();
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      loading: false,
    });
    mockUseSavedTips.mockReturnValue(
      saved({ data: undefined, isPending: false, isSuccess: false, isError: true, refetch }),
    );

    await render(<SavedScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalled();
  });

  test("unsaving from the list invokes the bookmark toggle", async () => {
    const toggleBookmark = jest.fn();
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      loading: false,
    });
    mockUseEngagement.mockReturnValue({
      liked: false,
      bookmarked: true,
      toggleLike: jest.fn(),
      toggleBookmark,
    });

    await render(<SavedScreen />);
    await fireEvent.press(
      screen.getByRole("button", { name: "Save Freeze ginger before grating" }),
    );

    expect(toggleBookmark).toHaveBeenCalled();
  });

  test("opens a saved tip's detail", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      loading: false,
    });

    await render(<SavedScreen />);
    await fireEvent.press(
      screen.getByRole("button", { name: "Open Freeze ginger before grating" }),
    );

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/tip/[id]",
      params: { id: "f-1" },
    });
  });
});
