import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import { useAuth } from "@/features/auth/auth-provider";
import { useCategories } from "@/features/categories/queries";

import { CreateScreen } from "../create-screen";
import { usePublishTip } from "../queries";

jest.mock("expo-router", () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
jest.mock("@/features/auth/auth-provider", () => ({ useAuth: jest.fn() }));
jest.mock("@/features/categories/queries", () => ({ useCategories: jest.fn() }));
jest.mock("../queries", () => ({ usePublishTip: jest.fn() }));

const mockUseAuth = useAuth as jest.Mock;
const mockUseCategories = useCategories as jest.Mock;
const mockUsePublish = usePublishTip as jest.Mock;

const categories = [
  { id: "technology", name: "Technology", position: 1 },
  { id: "cooking", name: "Cooking", position: 3 },
];

let publish: jest.Mock;

function member() {
  mockUseAuth.mockReturnValue({
    session: { user: { id: "u-1" } },
    member: { id: "u-1", displayName: "Maya Chen", avatarUrl: null },
    loading: false,
  });
}

async function fillTip() {
  await fireEvent.changeText(screen.getByLabelText("Title"), "Freeze ginger");
  await fireEvent.press(screen.getByRole("button", { name: "Cooking" }));
  await fireEvent.changeText(
    screen.getByLabelText("Body"),
    "Grate it frozen for fine threads instead of stringy pulp.",
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  publish = jest.fn().mockResolvedValue("f-9");
  mockUseAuth.mockReturnValue({ session: null, member: null, loading: false });
  mockUseCategories.mockReturnValue({ data: categories, isPending: false });
  mockUsePublish.mockReturnValue({ mutateAsync: publish, isPending: false });
});

describe("CreateScreen access", () => {
  test("asks a Visitor to sign in instead of showing the form", async () => {
    await render(<CreateScreen />);

    expect(screen.getByText("Sign in to share a tip or guide.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Publish tip" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    expect(router.push).toHaveBeenCalledWith("/sign-in");
  });
});

describe("CreateScreen publishing", () => {
  test("publishes a Tip, clears the form, and opens it", async () => {
    member();
    mockUsePublish.mockReturnValue({ mutateAsync: publish, isPending: false });

    await render(<CreateScreen />);
    await fillTip();
    await fireEvent.press(screen.getByRole("button", { name: "Publish tip" }));

    await waitFor(() =>
      expect(publish).toHaveBeenCalledWith({
        kind: "tip",
        title: "Freeze ginger",
        categoryId: "cooking",
        body: "Grate it frozen for fine threads instead of stringy pulp.",
        steps: [],
      }),
    );
    expect(router.push).toHaveBeenCalledWith({ pathname: "/tip/[id]", params: { id: "f-9" } });
    expect(screen.getByLabelText("Title").props.value).toBe("");
  });

  test("keeps the words and offers retry when publishing fails", async () => {
    member();
    publish.mockRejectedValueOnce(new Error("offline"));

    await render(<CreateScreen />);
    await fillTip();
    await fireEvent.press(screen.getByRole("button", { name: "Publish tip" }));

    expect(
      await screen.findByText("Couldn't publish. Your words are still here — try again."),
    ).toBeTruthy();
    expect(screen.getByLabelText("Title").props.value).toBe("Freeze ginger");
    expect(screen.getByLabelText("Body").props.value).toBe(
      "Grate it frozen for fine threads instead of stringy pulp.",
    );
    expect(router.push).not.toHaveBeenCalled();

    publish.mockResolvedValueOnce("f-9");
    await fireEvent.press(screen.getByRole("button", { name: "Publish tip" }));

    await waitFor(() => expect(publish).toHaveBeenCalledTimes(2));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/tip/[id]", params: { id: "f-9" } });
  });

  test("disables the submit button while publishing", async () => {
    member();
    mockUsePublish.mockReturnValue({ mutateAsync: publish, isPending: true });

    await render(<CreateScreen />);

    expect(screen.getByRole("button", { name: "Publish tip" })).toBeDisabled();
  });
});
