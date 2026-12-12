import { renderHook, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import { useAuth } from "../auth-provider";
import { useProfileRepair } from "../use-profile-repair";

jest.mock("expo-router", () => ({ router: { replace: jest.fn() } }));
jest.mock("../auth-provider", () => ({ useAuth: jest.fn() }));

const mockUseAuth = useAuth as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

test("sends a signed-in Member with a blank name to onboarding", async () => {
  mockUseAuth.mockReturnValue({
    session: { user: { id: "u-1" } },
    member: { id: "u-1", displayName: "", avatarUrl: null },
    loading: false,
    memberLoading: false,
  });

  await renderHook(() => useProfileRepair());

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/onboarding"));
});

test("waits for the profile read before redirecting a fresh sign-in", async () => {
  mockUseAuth.mockReturnValue({
    session: { user: { id: "u-1" } },
    member: null,
    loading: false,
    memberLoading: true,
  });

  await renderHook(() => useProfileRepair());

  expect(router.replace).not.toHaveBeenCalled();
});

test("does not send a Member to onboarding when the profile read failed", async () => {
  mockUseAuth.mockReturnValue({
    session: { user: { id: "u-1" } },
    member: null,
    loading: false,
    memberLoading: false,
    memberFailed: true,
  });

  await renderHook(() => useProfileRepair());

  expect(router.replace).not.toHaveBeenCalled();
});

test("never redirects a Visitor", async () => {
  mockUseAuth.mockReturnValue({
    session: null,
    member: null,
    loading: false,
    memberLoading: false,
  });

  await renderHook(() => useProfileRepair());

  expect(router.replace).not.toHaveBeenCalled();
});

test("leaves a Member with a name on the feed", async () => {
  mockUseAuth.mockReturnValue({
    session: { user: { id: "u-1" } },
    member: { id: "u-1", displayName: "Maya Chen", avatarUrl: null },
    loading: false,
    memberLoading: false,
  });

  await renderHook(() => useProfileRepair());

  expect(router.replace).not.toHaveBeenCalled();
});
