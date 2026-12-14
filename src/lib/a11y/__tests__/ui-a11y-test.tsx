import { fireEvent, render, screen } from "@testing-library/react-native";

import { Button } from "@/components/ui/button";
import { TextButton } from "@/components/ui/text-button";
import { CategoryFilter } from "@/features/feed/components/category-filter";
import { TipCard } from "@/features/feed/components/tip-card";
import { EditorForm } from "@/features/editor/editor-form";
import type { TipSummary } from "@/features/tips/types";

const categories = [
  { id: "technology", name: "Technology", position: 1 },
  { id: "cooking", name: "Cooking", position: 2 },
];

const item: TipSummary = {
  id: "t-1",
  kind: "tip",
  title: "Freeze ginger",
  excerpt: "Grate it first.",
  categoryId: "cooking",
  categoryName: "Cooking",
  authorName: "Maya Chen",
  createdAt: "2026-12-12T09:00:00.000Z",
  likeCount: 2,
};

/** Every interactive control must be named and expose a 44pt-safe tap area. */
function expectAccessibleButtons() {
  const buttons = screen.getAllByRole("button");

  expect(buttons.length).toBeGreaterThan(0);

  for (const button of buttons) {
    const label =
      button.props.accessibilityLabel ??
      button.props["aria-label"] ??
      (typeof button.props.children === "string" ? button.props.children : undefined);

    expect(label).toBeTruthy();
    expect(button.props.hitSlop).toBeGreaterThanOrEqual(12);
  }
}

test("the Button primitive is named and tappable", async () => {
  await render(<Button label="Publish tip" onPress={jest.fn()} />);

  expect(screen.getByRole("button", { name: "Publish tip" })).toBeTruthy();
  expectAccessibleButtons();
});

test("the TextButton primitive is named and tappable", async () => {
  await render(<TextButton label="Retry" onPress={jest.fn()} />);

  expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
  expectAccessibleButtons();
});

test("category chips are named, selected-state aware, and tappable", async () => {
  await render(<CategoryFilter categories={categories} value={null} onSelect={jest.fn()} />);

  expect(screen.getByRole("button", { name: "All" }).props.accessibilityState).toEqual({
    selected: true,
  });
  expectAccessibleButtons();
});

test("card like and save controls are named and tappable", async () => {
  const onPress = jest.fn();
  const onToggleLike = jest.fn();
  const onToggleBookmark = jest.fn();

  await render(
    <TipCard
      item={item}
      onPress={onPress}
      liked
      bookmarked={false}
      onToggleLike={onToggleLike}
      onToggleBookmark={onToggleBookmark}
    />,
  );

  expect(screen.getByRole("button", { name: "Open Freeze ginger" })).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "Like Freeze ginger" }).props.accessibilityState,
  ).toEqual({ selected: true });
  expect(screen.getByRole("button", { name: "Save Freeze ginger" })).toBeTruthy();
  expectAccessibleButtons();

  await fireEvent.press(screen.getByRole("button", { name: "Like Freeze ginger" }));
  expect(onToggleLike).toHaveBeenCalled();
});

test("the authoring form labels every control and keeps targets tappable", async () => {
  await render(
    <EditorForm mode="create" categories={categories} submitting={false} onSubmit={jest.fn()} />,
  );

  expect(screen.getByLabelText("Title")).toBeTruthy();
  expect(screen.getByLabelText("Body")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Tip" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Guide" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Technology" })).toBeTruthy();
  expectAccessibleButtons();
});
