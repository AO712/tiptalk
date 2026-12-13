import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import { EditorForm } from "../editor-form";

const categories = [
  { id: "technology", name: "Technology", position: 1 },
  { id: "cooking", name: "Cooking", position: 3 },
];

async function form(overrides: Partial<Parameters<typeof EditorForm>[0]> = {}) {
  const onSubmit = jest.fn().mockResolvedValue(undefined);

  const result = await render(
    <EditorForm
      mode="create"
      categories={categories}
      submitting={false}
      onSubmit={onSubmit}
      {...overrides}
    />,
  );

  return { onSubmit, ...result };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("EditorForm kind switching", () => {
  test("starts as a Tip with no Steps editor", async () => {
    await form();

    expect(screen.queryByText("Steps")).toBeNull();
    expect(screen.queryByRole("button", { name: "Add step" })).toBeNull();
  });

  test("switching to a Guide reveals the Steps editor with one empty step", async () => {
    await form();

    await fireEvent.press(screen.getByRole("button", { name: "Guide" }));

    expect(await screen.findByText("Steps")).toBeTruthy();
    expect(screen.getByLabelText("Step 1")).toBeTruthy();
    expect(screen.queryByLabelText("Step 2")).toBeNull();
  });

  test("switching back to a Tip hides Steps but keeps the submit label honest", async () => {
    await form();

    await fireEvent.press(screen.getByRole("button", { name: "Guide" }));
    expect(await screen.findByRole("button", { name: "Publish guide" })).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Tip" }));
    expect(await screen.findByRole("button", { name: "Publish tip" })).toBeTruthy();
    expect(screen.queryByText("Steps")).toBeNull();
  });
});

describe("EditorForm Steps editor", () => {
  test("adds, removes, and reorders steps with up/down controls", async () => {
    await form();
    await fireEvent.press(screen.getByRole("button", { name: "Guide" }));

    await fireEvent.changeText(screen.getByLabelText("Step 1"), "Rinse the rice");
    await fireEvent.press(screen.getByRole("button", { name: "Add step" }));
    await fireEvent.changeText(screen.getByLabelText("Step 2"), "Cover with water");

    await fireEvent.press(screen.getByRole("button", { name: "Move step 2 up" }));

    expect(screen.getByLabelText("Step 1").props.value).toBe("Cover with water");
    expect(screen.getByLabelText("Step 2").props.value).toBe("Rinse the rice");

    await fireEvent.press(screen.getByRole("button", { name: "Remove step 1" }));

    expect(screen.queryByLabelText("Step 2")).toBeNull();
    expect(screen.getByLabelText("Step 1").props.value).toBe("Rinse the rice");
  });

  test("disables moving the first step up and the last step down", async () => {
    await form();
    await fireEvent.press(screen.getByRole("button", { name: "Guide" }));
    await fireEvent.press(screen.getByRole("button", { name: "Add step" }));

    expect(screen.getByRole("button", { name: "Move step 1 up" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Move step 2 down" })).toBeDisabled();
  });

  test("allows removing every step so the one-step minimum can be seen", async () => {
    await form();
    await fireEvent.press(screen.getByRole("button", { name: "Guide" }));

    await fireEvent.press(screen.getByRole("button", { name: "Remove step 1" }));
    await fireEvent.press(screen.getByRole("button", { name: "Publish guide" }));

    expect(await screen.findByText("A guide needs at least one step.")).toBeTruthy();
  });
});

describe("EditorForm validation", () => {
  test("shows inline messages and sends no request for an empty form", async () => {
    const { onSubmit } = await form();

    await fireEvent.press(screen.getByRole("button", { name: "Publish tip" }));

    expect(await screen.findByText("A title needs at least 3 characters.")).toBeTruthy();
    expect(screen.getByText("Choose a category.")).toBeTruthy();
    expect(screen.getByText("Add at least 10 characters.")).toBeTruthy();
    expect(screen.getByText("Fix the highlighted fields to publish.")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("shows a step-level message for a blank step", async () => {
    const { onSubmit } = await form();
    await fireEvent.press(screen.getByRole("button", { name: "Guide" }));

    await fireEvent.changeText(screen.getByLabelText("Title"), "Rinse rice");
    await fireEvent.press(screen.getByRole("button", { name: "Cooking" }));
    await fireEvent.changeText(screen.getByLabelText("Body"), "Rinse until the water runs clear.");
    await fireEvent.press(screen.getByRole("button", { name: "Publish guide" }));

    expect(await screen.findByText("A step needs at least 3 characters.")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("EditorForm submission", () => {
  test("submits a trimmed Tip payload and no Steps", async () => {
    const { onSubmit } = await form();

    await fireEvent.changeText(screen.getByLabelText("Title"), "  Freeze ginger  ");
    await fireEvent.press(screen.getByRole("button", { name: "Cooking" }));
    await fireEvent.changeText(
      screen.getByLabelText("Body"),
      "  Grate it frozen for fine threads.  ",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Publish tip" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        kind: "tip",
        title: "Freeze ginger",
        categoryId: "cooking",
        body: "Grate it frozen for fine threads.",
        steps: [],
      }),
    );
  });

  test("submits Guide steps in their reordered order", async () => {
    const { onSubmit } = await form();
    await fireEvent.press(screen.getByRole("button", { name: "Guide" }));

    await fireEvent.changeText(screen.getByLabelText("Title"), "Make rice");
    await fireEvent.press(screen.getByRole("button", { name: "Cooking" }));
    await fireEvent.changeText(screen.getByLabelText("Body"), "Rinse, measure, and wait.");
    await fireEvent.changeText(screen.getByLabelText("Step 1"), "Rinse the rice");
    await fireEvent.press(screen.getByRole("button", { name: "Add step" }));
    await fireEvent.changeText(screen.getByLabelText("Step 2"), "Cover with water");
    await fireEvent.press(screen.getByRole("button", { name: "Move step 2 up" }));
    await fireEvent.press(screen.getByRole("button", { name: "Publish guide" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        kind: "guide",
        title: "Make rice",
        categoryId: "cooking",
        body: "Rinse, measure, and wait.",
        steps: ["Cover with water", "Rinse the rice"],
      }),
    );
  });

  test("shows the save error passed from the screen without losing the words", async () => {
    await form({ submitError: "Couldn't publish. Your words are still here — try again." });

    await fireEvent.changeText(screen.getByLabelText("Title"), "Freeze ginger");

    expect(screen.getByDisplayValue("Freeze ginger")).toBeTruthy();
    expect(
      screen.getByText("Couldn't publish. Your words are still here — try again."),
    ).toBeTruthy();
  });

  test("shows a busy button while the save is in flight", async () => {
    await form({ submitting: true });

    expect(screen.getByRole("button", { name: "Publish tip" })).toBeDisabled();
    expect(screen.getByText("Please wait…")).toBeTruthy();
  });

  test("reports dirtiness so the edit screen can guard Back", async () => {
    const onDirtyChange = jest.fn();
    await form({ mode: "edit", onDirtyChange, onBack: jest.fn() });

    expect(onDirtyChange).toHaveBeenLastCalledWith(false);

    await fireEvent.changeText(screen.getByLabelText("Title"), "Freeze ginger");

    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true));
  });
});

describe("EditorForm edit mode", () => {
  const initial = {
    kind: "guide" as const,
    title: "Make rice",
    categoryId: "cooking",
    body: "Rinse, measure, and wait.",
    steps: ["Rinse the rice", "Cover with water"],
  };

  test("fills the form from an existing Guide and locks the kind", async () => {
    await form({ mode: "edit", initial, onBack: jest.fn() });

    expect(screen.getByText("Editing a Guide")).toBeTruthy();
    expect(screen.getByDisplayValue("Make rice")).toBeTruthy();
    expect(screen.getByDisplayValue("Rinse, measure, and wait.")).toBeTruthy();
    expect(screen.getByDisplayValue("Rinse the rice")).toBeTruthy();
    expect(screen.getByDisplayValue("Cover with water")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Tip" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Guide" })).toBeNull();
  });

  test("calls onBack from the Back action", async () => {
    const onBack = jest.fn();
    await form({ mode: "edit", initial, onBack });

    await fireEvent.press(screen.getByRole("button", { name: "Back" }));

    expect(onBack).toHaveBeenCalled();
  });

  test("labels the submit action Save changes", async () => {
    await form({ mode: "edit", initial, onBack: jest.fn() });

    expect(screen.getByRole("button", { name: "Save changes" })).toBeTruthy();
  });
});
