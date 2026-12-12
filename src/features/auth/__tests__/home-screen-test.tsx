import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import HomeScreen from "../../../../app/index";
import { useAuth } from "../auth-provider";

jest.mock("expo-router", () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
jest.mock("../auth-provider", () => ({ useAuth: jest.fn() }));

const mockUseAuth = useAuth as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

test("a Visitor can read the public home screen", async () => {
  mockUseAuth.mockReturnValue({
    session: null,
    member: null,
    loading: false,
    signOut: jest.fn(),
  });

  await render(<HomeScreen />);

  expect(screen.getByText("Tip Talk")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Sign in" })).toBeTruthy();
});

test("a Member sees their name and can sign out", async () => {
  const signOut = jest.fn();
  mockUseAuth.mockReturnValue({
    session: { user: { id: "user-1" } },
    member: { id: "user-1", displayName: "Maya Chen", avatarUrl: null },
    loading: false,
    memberLoading: false,
    signOut,
  });

  await render(<HomeScreen />);

  expect(screen.getByText(/Maya Chen/)).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));
  expect(signOut).toHaveBeenCalled();
});

test("sends a Member with a blank name to onboarding", async () => {
  mockUseAuth.mockReturnValue({
    session: { user: { id: "user-1" } },
    member: { id: "user-1", displayName: "", avatarUrl: null },
    loading: false,
    memberLoading: false,
    signOut: jest.fn(),
  });

  await render(<HomeScreen />);

  expect(router.replace).toHaveBeenCalledWith("/onboarding");
});

test("waits for the profile read before redirecting a fresh sign-in", async () => {
  mockUseAuth.mockReturnValue({
    session: { user: { id: "user-1" } },
    member: null,
    loading: false,
    memberLoading: true,
    signOut: jest.fn(),
  });

  await render(<HomeScreen />);

  expect(router.replace).not.toHaveBeenCalled();
});
