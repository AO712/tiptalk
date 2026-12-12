import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";
import type { Session } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase/client";
import { fetchMember } from "../api";
import { AuthProvider, useAuth } from "../auth-provider";

jest.mock("@/lib/supabase/client", () => ({ getSupabase: jest.fn() }));
jest.mock("../api", () => ({ fetchMember: jest.fn() }));

const session = { user: { id: "user-1" } } as unknown as Session;

let authCallback: ((event: string, next: Session | null) => void) | undefined;

function fakeSupabase(initialSession: Session | null) {
  return {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: initialSession } }),
      onAuthStateChange: jest.fn((callback: (event: string, next: Session | null) => void) => {
        authCallback = callback;
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      }),
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn().mockResolvedValue({ error: null }),
    },
  };
}

function Probe() {
  const { session: current, member, loading, signOut } = useAuth();

  return (
    <>
      <Text>{loading ? "loading" : current ? `in:${member?.displayName ?? "none"}` : "out"}</Text>
      <Pressable accessibilityLabel="sign-out" onPress={() => void signOut()}>
        <Text>Sign out</Text>
      </Pressable>
    </>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  authCallback = undefined;
});

test("restores a persisted session on launch", async () => {
  (getSupabase as jest.Mock).mockReturnValue(fakeSupabase(session));
  (fetchMember as jest.Mock).mockResolvedValue({
    id: "user-1",
    displayName: "Maya",
    avatarUrl: null,
  });

  await render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

  await waitFor(() => expect(screen.getByText("in:Maya")).toBeTruthy());
  expect(fetchMember).toHaveBeenCalledWith("user-1");
});

test("starts signed out when there is no session", async () => {
  (getSupabase as jest.Mock).mockReturnValue(fakeSupabase(null));

  await render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

  await waitFor(() => expect(screen.getByText("out")).toBeTruthy());
  expect(fetchMember).not.toHaveBeenCalled();
});

test("reacts to auth state changes", async () => {
  (getSupabase as jest.Mock).mockReturnValue(fakeSupabase(null));
  (fetchMember as jest.Mock).mockResolvedValue({
    id: "user-1",
    displayName: "Maya",
    avatarUrl: null,
  });

  await render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  await waitFor(() => expect(screen.getByText("out")).toBeTruthy());

  await act(async () => {
    authCallback?.("SIGNED_IN", session);
  });

  await waitFor(() => expect(screen.getByText("in:Maya")).toBeTruthy());
});

test("signing out clears the session and member", async () => {
  const supabase = fakeSupabase(session);
  (getSupabase as jest.Mock).mockReturnValue(supabase);
  (fetchMember as jest.Mock).mockResolvedValue({
    id: "user-1",
    displayName: "Maya",
    avatarUrl: null,
  });

  await render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  await waitFor(() => expect(screen.getByText("in:Maya")).toBeTruthy());

  await fireEvent.press(screen.getByLabelText("sign-out"));

  await waitFor(() => expect(screen.getByText("out")).toBeTruthy());
  expect(supabase.auth.signOut).toHaveBeenCalled();
});
