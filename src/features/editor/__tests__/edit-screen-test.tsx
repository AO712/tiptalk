import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router, usePreventRemove } from "expo-router";

import { useAuth } from "@/features/auth/auth-provider";
import { useCategories } from "@/features/categories/queries";
import { useTip } from "@/features/tips/queries";

import { EditScreen } from "../edit-screen";
import { useUpdateTip } from "../queries";

jest.mock("expo-router", () => ({
  router: { back: jest.fn(), canGoBack: jest.fn(() => true), replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: "f-1" }),
  usePreventRemove: jest.fn(),
}));
jest.mock("@/features/auth/auth-provider", () => ({ useAuth: jest.fn() }));
jest.mock("@/features/categories/queries", () => ({ useCategories: jest.fn() }));
jest.mock("@/features/tips/queries", () => ({ useTip: jest.fn() }));
jest.mock("../queries", () => ({ useUpdateTip: jest.fn() }));

const mockUseAuth = useAuth as jest.Mock;
const mockUseCategories = useCategories as jest.Mock;
const mockUseTip = useTip as jest.Mock;
const mockUseUpdate = useUpdateTip as jest.Mock;
const mockUsePreventRemove = usePreventRemove as jest.Mock;

const categories = [
  { id: "technology", name: "Technology", position: 1 },
  { id: "cooking", name: "Cooking", position: 3 },
];

const guide = {
  id: "f-1",
  kind: "guide" as const,
  title: "Make rice",
  excerpt: "Rinse, measure, and leave it alone.",
  body: "Rinse, measure, and leave it alone.",
  categoryId: "cooking",
  categoryName: "Cooking",
  authorId: "u-1",
  authorName: "Maya Chen",
  createdAt: "2026-12-12T09:00:00.000Z",
  likeCount: 2,
  steps: [
    { id: "s-1", position: 1, body: "Rinse the rice" },
    { id: "s-2", position: 2, body: "Cover with water" },
  ],
};

function detail(overrides: Record<string, unknown> = {}) {
  return {
    data: guide,
    isPending: false,
    isSuccess: true,
    isError: false,
    refetch: jest.fn(),
    ...overrides,
  };
}

function signedInAs(id: string) {
  mockUseAuth.mockReturnValue({
    session: { user: { id } },
    member: { id, displayName: "Maya Chen", avatarUrl: null },
    loading: false,
  });
}

let update: jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  update = jest.fn().mockResolvedValue(undefined);
  mockUseAuth.mockReturnValue({ session: null, member: null, loading: false });
  mockUseCategories.mockReturnValue({ data: categories, isPending: false });
  mockUseTip.mockReturnValue(detail());
  mockUseUpdate.mockReturnValue({ mutateAsync: update, isPending: false });
  mockUsePreventRemove.mockReturnValue(jest.fn());
});

describe("EditScreen access", () => {
  test("shows a skeleton while the Tip loads", async () => {
    signedInAs("u-1");
    mockUseTip.mockReturnValue(detail({ data: undefined, isPending: true, isSuccess: false }));

    await render(<EditScreen />);

    expect(screen.getByTestId("edit-skeleton")).toBeTruthy();
  });

  test("asks a Visitor to sign in", async () => {
    await render(<EditScreen />);

    expect(screen.getByText("Sign in to edit your content.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    expect(router.push).toHaveBeenCalledWith("/sign-in");
  });

  test("refuses to edit another Member's content", async () => {
    signedInAs("u-2");

    await render(<EditScreen />);

    expect(screen.getByText("You can only edit your own content.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
  });

  test("shows a missing state when the Tip is gone", async () => {
    signedInAs("u-1");
    mockUseTip.mockReturnValue(detail({ data: null }));

    await render(<EditScreen />);

    expect(screen.getByText("This tip isn't available anymore.")).toBeTruthy();
  });
});

describe("EditScreen form", () => {
  test("fills the form from the existing Guide without switching kind", async () => {
    signedInAs("u-1");

    await render(<EditScreen />);

    expect(screen.getByText("Editing a Guide")).toBeTruthy();
    expect(screen.getByDisplayValue("Make rice")).toBeTruthy();
    expect(screen.getByDisplayValue("Rinse, measure, and leave it alone.")).toBeTruthy();
    expect(screen.getByDisplayValue("Rinse the rice")).toBeTruthy();
    expect(screen.getByDisplayValue("Cover with water")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cooking" })).toBeSelected();
  });

  test("saves a Guide with its reordered Steps and goes back", async () => {
    signedInAs("u-1");

    await render(<EditScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Move step 2 up" }));
    await fireEvent.press(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith({
        kind: "guide",
        title: "Make rice",
        categoryId: "cooking",
        body: "Rinse, measure, and leave it alone.",
        steps: ["Cover with water", "Rinse the rice"],
      }),
    );
    expect(router.back).toHaveBeenCalled();
  });

  test("shows the save error and keeps the edits", async () => {
    signedInAs("u-1");
    update.mockRejectedValueOnce(new Error("offline"));

    await render(<EditScreen />);
    await fireEvent.changeText(screen.getByLabelText("Title"), "Make perfect rice");
    await fireEvent.press(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByText("Couldn't save your changes. Your edits are still here."),
    ).toBeTruthy();
    expect(screen.getByDisplayValue("Make perfect rice")).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
  });

  test("disables the submit button while saving", async () => {
    signedInAs("u-1");
    mockUseUpdate.mockReturnValue({ mutateAsync: update, isPending: true });

    await render(<EditScreen />);

    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });
});

describe("EditScreen unsaved-changes guard", () => {
  test("guards Back only after the form becomes dirty", async () => {
    signedInAs("u-1");
    const disablePrevention = jest.fn();
    mockUsePreventRemove.mockReturnValue(disablePrevention);

    await render(<EditScreen />);
    expect(mockUsePreventRemove).toHaveBeenLastCalledWith(false, expect.any(Function));

    await fireEvent.changeText(screen.getByLabelText("Title"), "Make perfect rice");

    await waitFor(() =>
      expect(mockUsePreventRemove).toHaveBeenLastCalledWith(true, expect.any(Function)),
    );
  });

  test("asks before discarding and can keep editing or leave", async () => {
    signedInAs("u-1");

    await render(<EditScreen />);
    await fireEvent.changeText(screen.getByLabelText("Title"), "Make perfect rice");

    const repeat = jest.fn();
    const callback = mockUsePreventRemove.mock.calls.at(-1)?.[1] as (options: {
      data: { action: unknown };
      repeat: () => void;
    }) => void;

    await act(async () => {
      callback({ data: { action: {} }, repeat });
    });

    expect(screen.getByText("Discard your changes?")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.queryByText("Discard your changes?")).toBeNull();
    expect(repeat).not.toHaveBeenCalled();

    await act(async () => {
      callback({ data: { action: {} }, repeat });
    });
    await fireEvent.press(screen.getByRole("button", { name: "Discard" }));

    expect(repeat).toHaveBeenCalled();
  });

  test("a successful save disables prevention before leaving", async () => {
    signedInAs("u-1");
    const disablePrevention = jest.fn();
    mockUsePreventRemove.mockReturnValue(disablePrevention);

    await render(<EditScreen />);
    await fireEvent.changeText(screen.getByLabelText("Title"), "Make perfect rice");
    await fireEvent.press(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(disablePrevention).toHaveBeenCalled();
  });

  test("Back leaves immediately when nothing changed", async () => {
    signedInAs("u-1");

    await render(<EditScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));

    expect(router.back).toHaveBeenCalled();
  });
});
