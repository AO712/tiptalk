import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import { MyContentList } from "../my-content-list";
import { useDeleteTip, useMyTips } from "../queries";

jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("../queries", () => ({ useMyTips: jest.fn(), useDeleteTip: jest.fn() }));

const mockUseMyTips = useMyTips as jest.Mock;
const mockUseDelete = useDeleteTip as jest.Mock;

const mine = {
  id: "f-1",
  kind: "tip" as const,
  title: "Freeze ginger",
  categoryName: "Cooking",
  createdAt: "2026-12-12T09:00:00.000Z",
};

let remove: jest.Mock;

function list(overrides: Record<string, unknown> = {}) {
  return {
    data: [mine],
    isPending: false,
    isError: false,
    refetch: jest.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  remove = jest.fn().mockResolvedValue(undefined);
  mockUseMyTips.mockReturnValue(list());
  mockUseDelete.mockReturnValue({ mutateAsync: remove, isPending: false });
});

test("lists the Member's own content and opens an edit", async () => {
  await render(<MyContentList authorId="u-1" />);

  expect(screen.getByText("My content")).toBeTruthy();
  expect(screen.getByText("Freeze ginger")).toBeTruthy();

  await fireEvent.press(screen.getByRole("button", { name: "Edit Freeze ginger" }));

  expect(router.push).toHaveBeenCalledWith({
    pathname: "/tip/edit/[id]",
    params: { id: "f-1" },
  });
});

test("asks before deleting and only deletes after confirmation", async () => {
  await render(<MyContentList authorId="u-1" />);
  await fireEvent.press(screen.getByRole("button", { name: "Delete Freeze ginger" }));

  expect(screen.getByText("Delete this tip? This can't be undone.")).toBeTruthy();
  expect(remove).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByText("Delete this tip? This can't be undone.")).toBeNull();
  expect(remove).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole("button", { name: "Delete Freeze ginger" }));
  await fireEvent.press(screen.getByRole("button", { name: "Delete" }));

  await waitFor(() => expect(remove).toHaveBeenCalledWith("f-1"));
});

test("shows an empty state before the Member shares anything", async () => {
  mockUseMyTips.mockReturnValue(list({ data: [] }));

  await render(<MyContentList authorId="u-1" />);

  expect(screen.getByText("You haven't shared anything yet.")).toBeTruthy();
});

test("offers retry when My content fails to load", async () => {
  const refetch = jest.fn();
  mockUseMyTips.mockReturnValue(list({ data: undefined, isError: true, refetch }));

  await render(<MyContentList authorId="u-1" />);
  await fireEvent.press(screen.getByRole("button", { name: "Retry my content" }));

  expect(refetch).toHaveBeenCalled();
});
