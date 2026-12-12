import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import SignUpScreen from "../../../../app/(auth)/sign-up";
import { useAuth } from "../auth-provider";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn().mockReturnValue({}),
}));
jest.mock("../auth-provider", () => ({ useAuth: jest.fn() }));

const mockUseAuth = useAuth as jest.Mock;
let signUp: jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  signUp = jest.fn().mockResolvedValue({ needsConfirmation: true });
  mockUseAuth.mockReturnValue({ signUp, session: null, member: null, loading: false });
});

async function fillForm() {
  await fireEvent.changeText(screen.getByLabelText("Display name"), "Maya Chen");
  await fireEvent.changeText(screen.getByLabelText("Email"), "maya@example.com");
  await fireEvent.changeText(screen.getByLabelText("Password"), "secret123");
  await fireEvent.press(screen.getByRole("button", { name: "Create account" }));
}

test("passes the display name through sign-up metadata", async () => {
  await render(<SignUpScreen />);

  await fillForm();

  await waitFor(() =>
    expect(signUp).toHaveBeenCalledWith({
      displayName: "Maya Chen",
      email: "maya@example.com",
      password: "secret123",
    }),
  );
});

test("tells the Member to confirm their email", async () => {
  await render(<SignUpScreen />);

  await fillForm();

  await waitFor(() => expect(screen.getByText(/confirm your email/i)).toBeTruthy());
  expect(router.replace).not.toHaveBeenCalled();
});

test("enters the app when confirmation is not required", async () => {
  signUp.mockResolvedValue({ needsConfirmation: false });

  await render(<SignUpScreen />);

  await fillForm();

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
});
