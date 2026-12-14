import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import { useAuth } from "@/features/auth/auth-provider";
import { useDeleteTip, useMyTips } from "@/features/editor/queries";

import { ProfileScreen } from "../profile-screen";
import { useProfile, useProfileStats, useUpdateDisplayName } from "../queries";

jest.mock("@/features/auth/auth-provider", () => ({ useAuth: jest.fn() }));
jest.mock("@/features/editor/queries", () => ({
  useMyTips: jest.fn(),
  useDeleteTip: jest.fn(),
}));
jest.mock("../queries", () => ({
  useProfile: jest.fn(),
  useProfileStats: jest.fn(),
  useUpdateDisplayName: jest.fn(),
}));
jest.mock("expo-router", () => ({ router: { push: jest.fn(), replace: jest.fn() } }));

const mockUseAuth = useAuth as jest.Mock;
const mockUseMyTips = useMyTips as jest.Mock;
const mockUseDelete = useDeleteTip as jest.Mock;
const mockUseProfile = useProfile as jest.Mock;
const mockUseStats = useProfileStats as jest.Mock;
const mockUseUpdate = useUpdateDisplayName as jest.Mock;

const profile = {
  id: "u-1",
  displayName: "Maya Chen",
  avatarUrl: null,
  joinedAt: "2026-12-13T09:00:00.000Z",
};

const emptyMine = {
  data: [],
  isPending: false,
  isError: false,
  refetch: jest.fn(),
};

let update: jest.Mock;
let refreshMember: jest.Mock;
let signOut: jest.Mock;

function signedIn(overrides: Record<string, unknown> = {}) {
  mockUseAuth.mockReturnValue({
    session: { user: { id: "u-1" } },
    member: { id: "u-1", displayName: "Maya Chen", avatarUrl: null },
    loading: false,
    refreshMember,
    signOut,
    ...overrides,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  update = jest.fn().mockResolvedValue(undefined);
  refreshMember = jest.fn().mockResolvedValue(undefined);
  signOut = jest.fn().mockResolvedValue(undefined);

  mockUseAuth.mockReturnValue({
    session: null,
    member: null,
    loading: false,
    refreshMember,
    signOut,
  });
  mockUseProfile.mockReturnValue({
    data: profile,
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  });
  mockUseStats.mockReturnValue({
    data: { itemCount: 4, likesReceived: 12 },
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  });
  mockUseUpdate.mockReturnValue({ mutateAsync: update, isPending: false });
  mockUseMyTips.mockReturnValue(emptyMine);
  mockUseDelete.mockReturnValue({ mutateAsync: jest.fn(), isPending: false });
});

describe("ProfileScreen access", () => {
  test("asks a Visitor to sign in and never reads profile data", async () => {
    await render(<ProfileScreen />);

    expect(screen.getByText("Sign in to see your profile.")).toBeTruthy();
    expect(mockUseProfile).not.toHaveBeenCalled();
    expect(mockUseStats).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    expect(router.push).toHaveBeenCalledWith("/sign-in");
  });
});

describe("ProfileScreen summary", () => {
  test("shows the name, initials, join date, and counts", async () => {
    signedIn();

    await render(<ProfileScreen />);

    expect(screen.getByText("Maya Chen")).toBeTruthy();
    expect(screen.getByText("MC")).toBeTruthy();
    expect(screen.getByText("Joined December 2026")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByText("Published")).toBeTruthy();
    expect(screen.getByText("Likes received")).toBeTruthy();
  });

  test("shows a loading state while the profile read is in flight", async () => {
    signedIn();
    mockUseProfile.mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
      refetch: jest.fn(),
    });

    await render(<ProfileScreen />);

    expect(screen.getByText("Loading your profile…")).toBeTruthy();
  });

  test("offers retry when the profile fails to load", async () => {
    signedIn();
    const refetch = jest.fn();
    mockUseProfile.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      refetch,
    });

    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Retry profile" }));

    expect(refetch).toHaveBeenCalled();
  });

  test("a failed profile read still lets the Member sign out", async () => {
    signedIn();
    mockUseProfile.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      refetch: jest.fn(),
    });

    await render(<ProfileScreen />);

    expect(screen.getByRole("button", { name: "Sign out" })).toBeTruthy();
  });
});

describe("ProfileScreen editing", () => {
  test("rejects an empty display name", async () => {
    signedIn();

    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Edit name" }));
    await fireEvent.changeText(screen.getByLabelText("Display name"), "   ");
    await fireEvent.press(screen.getByRole("button", { name: "Save name" }));

    expect(screen.getByText("Enter your display name.")).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
  });

  test("saves the trimmed name and refreshes the Member", async () => {
    signedIn();

    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Edit name" }));
    await fireEvent.changeText(screen.getByLabelText("Display name"), "  Noah Idris  ");
    await fireEvent.press(screen.getByRole("button", { name: "Save name" }));

    await waitFor(() => expect(update).toHaveBeenCalledWith("Noah Idris"));
    expect(refreshMember).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Save name" })).toBeNull();
  });

  test("shows a message and keeps the form open when the save fails", async () => {
    signedIn();
    update.mockRejectedValue(new Error("offline"));

    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Edit name" }));
    await fireEvent.changeText(screen.getByLabelText("Display name"), "Noah Idris");
    await fireEvent.press(screen.getByRole("button", { name: "Save name" }));

    expect(await screen.findByText("Couldn't save your name. Try again.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save name" })).toBeTruthy();
  });
});

describe("ProfileScreen my content", () => {
  test("shows the Member's content section and its empty state", async () => {
    signedIn();

    await render(<ProfileScreen />);

    expect(screen.getByText("My content")).toBeTruthy();
    expect(screen.getByText("You haven't shared anything yet.")).toBeTruthy();
  });
});

describe("ProfileScreen sign out", () => {
  test("confirms, then clears the session and lands on the public feed", async () => {
    signedIn();

    await render(<ProfileScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));
    expect(screen.getByText("Sign out of Tip Talk?")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Sign out of Tip Talk?")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));
    await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(signOut).toHaveBeenCalled());
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
  });
});
