import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";

import SignInScreen from "../../../../app/(auth)/sign-in";
import { useAuth } from "../auth-provider";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));
jest.mock("../auth-provider", () => ({ useAuth: jest.fn() }));

const mockUseAuth = useAuth as jest.Mock;
let signIn: jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  signIn = jest.fn().mockResolvedValue(undefined);
  mockUseAuth.mockReturnValue({ signIn, session: null, member: null, loading: false });
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
});

test("requires both fields before calling Supabase", async () => {
  await render(<SignInScreen />);

  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));

  await waitFor(() => expect(screen.getByText("Enter your email.")).toBeTruthy());
  expect(screen.getByText("Enter your password.")).toBeTruthy();
  expect(signIn).not.toHaveBeenCalled();
});

test("signs in and returns to the public home", async () => {
  await render(<SignInScreen />);

  await fireEvent.changeText(screen.getByLabelText("Email"), "maya@example.com");
  await fireEvent.changeText(screen.getByLabelText("Password"), "secret123");
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));

  await waitFor(() => expect(signIn).toHaveBeenCalledWith("maya@example.com", "secret123"));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
});

test("returns to the route that asked for sign-in", async () => {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ next: "/onboarding" });

  await render(<SignInScreen />);

  await fireEvent.changeText(screen.getByLabelText("Email"), "maya@example.com");
  await fireEvent.changeText(screen.getByLabelText("Password"), "secret123");
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/onboarding"));
});

test("lets a Visitor keep browsing without entering credentials", async () => {
  await render(<SignInScreen />);

  await fireEvent.press(screen.getByRole("button", { name: "Continue as a guest" }));

  expect(signIn).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith("/");
});

test("a guest returns to the public item that asked for sign-in", async () => {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ next: "/tip/f-1" });

  await render(<SignInScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "Continue as a guest" }));

  expect(router.replace).toHaveBeenCalledWith("/tip/f-1");
});

test("shows readable copy when credentials are wrong", async () => {
  signIn.mockRejectedValue({ code: "invalid_credentials", message: "Invalid login credentials" });

  await render(<SignInScreen />);

  await fireEvent.changeText(screen.getByLabelText("Email"), "maya@example.com");
  await fireEvent.changeText(screen.getByLabelText("Password"), "wrong-password");
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));

  await waitFor(() => expect(screen.getByText("Email or password is incorrect.")).toBeTruthy());
  expect(router.replace).not.toHaveBeenCalled();
});
