import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import { useAuth } from "@/features/auth/auth-provider";
import { useDeleteTip } from "@/features/editor/queries";

import { TipDetailScreen } from "../tip-detail-screen";
import { useTip } from "../queries";

jest.mock("../queries", () => ({ useTip: jest.fn() }));
jest.mock("@/features/auth/auth-provider", () => ({ useAuth: jest.fn() }));
jest.mock("@/features/editor/queries", () => ({ useDeleteTip: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { back: jest.fn(), canGoBack: jest.fn(() => true), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: "f-1" }),
}));

const mockUseTip = useTip as jest.Mock;
const mockUseAuth = useAuth as jest.Mock;
const mockUseDelete = useDeleteTip as jest.Mock;

const base = {
  id: "f-1",
  title: "Freeze ginger before grating",
  excerpt: "Frozen ginger grates into fine threads.",
  categoryId: "cooking",
  categoryName: "Cooking",
  authorId: "u-1",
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
  mockUseDelete.mockReturnValue({ mutateAsync: jest.fn(), isPending: false });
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

  test("offers a Visitor no publish, edit, or delete actions", async () => {
    await render(<TipDetailScreen />);

    for (const name of ["Publish", "Edit this tip", "Delete this tip"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  test("offers Edit and Delete to the author", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      member: { id: "u-1", displayName: "Maya Chen", avatarUrl: null },
      loading: false,
    });

    await render(<TipDetailScreen />);

    expect(screen.getByRole("button", { name: "Edit this tip" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete this tip" })).toBeTruthy();
  });

  test("offers no Edit or Delete to another Member", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-2" } },
      member: { id: "u-2", displayName: "Noah Idris", avatarUrl: null },
      loading: false,
    });

    await render(<TipDetailScreen />);

    expect(screen.queryByRole("button", { name: "Edit this tip" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete this tip" })).toBeNull();
  });

  test("opens the editor for the author", async () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      member: { id: "u-1", displayName: "Maya Chen", avatarUrl: null },
      loading: false,
    });

    await render(<TipDetailScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Edit this tip" }));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/tip/edit/[id]",
      params: { id: "f-1" },
    });
  });

  test("deletes only after confirmation and then goes back", async () => {
    const remove = jest.fn().mockResolvedValue(undefined);
    mockUseDelete.mockReturnValue({ mutateAsync: remove, isPending: false });
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      member: { id: "u-1", displayName: "Maya Chen", avatarUrl: null },
      loading: false,
    });

    await render(<TipDetailScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Delete this tip" }));

    expect(screen.getByText("Delete this tip? This can't be undone.")).toBeTruthy();
    expect(remove).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Delete this tip? This can't be undone.")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Delete this tip" }));
    await fireEvent.press(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(remove).toHaveBeenCalledWith("f-1"));
    expect(router.back).toHaveBeenCalled();
  });

  test("keeps the tip and shows an error when deletion fails", async () => {
    const remove = jest.fn().mockRejectedValue(new Error("offline"));
    mockUseDelete.mockReturnValue({ mutateAsync: remove, isPending: false });
    mockUseAuth.mockReturnValue({
      session: { user: { id: "u-1" } },
      member: { id: "u-1", displayName: "Maya Chen", avatarUrl: null },
      loading: false,
    });

    await render(<TipDetailScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Delete this tip" }));
    await fireEvent.press(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Couldn't delete this tip. Try again.")).toBeTruthy();
    expect(screen.getByText("Freeze ginger before grating")).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
  });
});
