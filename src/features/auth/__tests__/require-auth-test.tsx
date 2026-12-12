import { act, renderHook } from "@testing-library/react-native";
import { router } from "expo-router";

import { useAuth } from "../auth-provider";
import { useRequireAuth } from "../use-require-auth";

jest.mock("expo-router", () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
jest.mock("../auth-provider", () => ({ useAuth: jest.fn() }));

const mockUseAuth = useAuth as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

test("sends a Visitor to sign-in and remembers the route", async () => {
  mockUseAuth.mockReturnValue({ session: null });

  const { result } = await renderHook(() => useRequireAuth());
  let allowed: boolean | undefined;

  await act(async () => {
    allowed = result.current("/publish");
  });

  expect(allowed).toBe(false);
  expect(router.push).toHaveBeenCalledWith({
    pathname: "/sign-in",
    params: { next: "/publish" },
  });
});

test("lets a Member continue without navigation", async () => {
  mockUseAuth.mockReturnValue({ session: { user: { id: "user-1" } } });

  const { result } = await renderHook(() => useRequireAuth());
  let allowed: boolean | undefined;

  await act(async () => {
    allowed = result.current("/publish");
  });

  expect(allowed).toBe(true);
  expect(router.push).not.toHaveBeenCalled();
});
