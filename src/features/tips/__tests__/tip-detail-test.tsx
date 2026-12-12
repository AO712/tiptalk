import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import { useAuth } from "@/features/auth/auth-provider";

import { TipDetailScreen } from "../tip-detail-screen";
import { useTip } from "../queries";

jest.mock("../queries", () => ({ useTip: jest.fn() }));
jest.mock("@/features/auth/auth-provider", () => ({ useAuth: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { back: jest.fn(), canGoBack: jest.fn(() => true), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: "f-1" }),
}));

const mockUseTip = useTip as jest.Mock;
const mockUseAuth = useAuth as jest.Mock;

const base = {
  id: "f-1",
  title: "Freeze ginger before grating",
  excerpt: "Frozen ginger grates into fine threads.",
  categoryId: "cooking",
  categoryName: "Cooking",
  authorName: "Maya Chen",
  createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  likeCount: 4,
};

const tip = {
  ...base,
  kind: "tip" as const,
  body: "Frozen ginger grates into fine threads instead of stringy pulp.",
  steps: [],
};

const guide = {
  ...base,
  id: "f-2",
  kind: "guide" as const,
  title: "Make rice that never sticks",
  body: "Rinse, measure, and leave it alone.",
  steps: [
    { id: "s-1", position: 1, body: "Rinse the rice under cold water." },
    { id: "s-2", position: 2, body: "Measure one and a half cups of water." },
    { id: "s-3", position: 3, body: "Leave it covered for twelve minutes." },
  ],
};

function detail(overrides: Record<string, unknown> = {}) {
  return {
    data: tip,
    isPending: false,
    isSuccess: true,
    isError: false,
    refetch: jest.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuth.mockReturnValue({ session: null, member: null, loading: false });
  mockUseTip.mockReturnValue(detail());
});

describe("TipDetailScreen", () => {
  test("renders a Tip's body, author, category, time, and count", async () => {
    await render(<TipDetailScreen />);

    expect(screen.getByText("Freeze ginger before grating")).toBeTruthy();
    expect(screen.getByText(tip.body)).toBeTruthy();
    expect(screen.getByText(/Maya Chen/)).toBeTruthy();
    expect(screen.getByText(/Cooking/)).toBeTruthy();
    expect(screen.getByText("4 likes")).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  test("renders every Guide step in the order the API supplies", async () => {
    mockUseTip.mockReturnValue(detail({ data: guide }));

    await render(<TipDetailScreen />);

    expect(screen.getByText(guide.body)).toBeTruthy();
    const steps = screen.getAllByTestId("guide-step");
    expect(steps.map((step) => step.props.children)).toEqual([
      "Rinse the rice under cold water.",
      "Measure one and a half cups of water.",
      "Leave it covered for twelve minutes.",
    ]);
  });

  test("shows a skeleton while the tip loads", async () => {
    mockUseTip.mockReturnValue(detail({ data: undefined, isPending: true, isSuccess: false }));

    await render(<TipDetailScreen />);

    expect(screen.getByTestId("detail-skeleton")).toBeTruthy();
  });

  test("shows a missing state when the tip no longer exists", async () => {
    mockUseTip.mockReturnValue(detail({ data: null }));

    await render(<TipDetailScreen />);

    expect(screen.getByText("This tip isn't available anymore.")).toBeTruthy();
  });

  test("shows an error state with retry", async () => {
    const refetch = jest.fn();
    mockUseTip.mockReturnValue(
      detail({ data: undefined, isPending: false, isSuccess: false, isError: true, refetch }),
    );

    await render(<TipDetailScreen />);
    expect(screen.getByText("Couldn't load this tip.")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalled();
  });

  test("a Visitor reading is never gated, but liking prompts sign-in", async () => {
    await render(<TipDetailScreen />);

    expect(router.push).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole("button", { name: "Like" }));
    expect(router.push).toHaveBeenCalledWith("/sign-in");

    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(router.push).toHaveBeenLastCalledWith("/sign-in");
  });

  test("a Member's like and save do not prompt sign-in before Phase 05", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      member: { id: "u-1", displayName: "Maya Chen", avatarUrl: null },
      loading: false,
    });

    await render(<TipDetailScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Like" }));

    expect(router.push).not.toHaveBeenCalled();
  });

  test("navigates back from the detail", async () => {
    await render(<TipDetailScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Back" }));

    expect(router.back).toHaveBeenCalled();
  });

  test("a deep-linked detail goes home instead of to a missing back entry", async () => {
    (router.canGoBack as jest.Mock).mockReturnValueOnce(false);

    await render(<TipDetailScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));

    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith("/");
  });

  test("keeps a cached tip on screen when a refetch fails", async () => {
    mockUseTip.mockReturnValue(detail({ isError: true }));

    await render(<TipDetailScreen />);

    expect(screen.getByText("Freeze ginger before grating")).toBeTruthy();
    expect(screen.queryByText("Couldn't load this tip.")).toBeNull();
  });

  test("offers no publish, edit, or delete actions", async () => {
    await render(<TipDetailScreen />);

    for (const name of ["Publish", "Edit", "Delete"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });
});
