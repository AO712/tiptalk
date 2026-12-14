import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";
import type { Session } from "@supabase/supabase-js";

import { queryClient } from "@/lib/query-client";
import { getSupabase } from "@/lib/supabase/client";
import { fetchMember } from "../api";
import { AuthProvider, useAuth } from "../auth-provider";

jest.mock("@/lib/supabase/client", () => ({ getSupabase: jest.fn() }));
jest.mock("@/lib/query-client", () => ({ queryClient: { clear: jest.fn() } }));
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
  const { session: current, member, loading, memberLoading, signOut } = useAuth();

  return (
    <>
      <Text>{loading ? "loading" : current ? `in:${member?.displayName ?? "none"}` : "out"}</Text>
      <Text>{`member-loading:${String(memberLoading)}`}</Text>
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
  expect(screen.getByText("member-loading:false")).toBeTruthy();
  expect(fetchMember).not.toHaveBeenCalled();
});

test("keeps member loading until the Profile read settles", async () => {
  let resolveMember: (value: unknown) => void = () => undefined;
  (getSupabase as jest.Mock).mockReturnValue(fakeSupabase(session));
  (fetchMember as jest.Mock).mockReturnValue(
    new Promise((resolve) => {
      resolveMember = resolve;
    }),
  );

  await render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  await waitFor(() => expect(screen.getByText("member-loading:true")).toBeTruthy());

  await act(async () => {
    resolveMember({ id: "user-1", displayName: "Maya", avatarUrl: null });
  });

  await waitFor(() => expect(screen.getByText("member-loading:false")).toBeTruthy());
});

test("settles when the stored session cannot be read", async () => {
  const supabase = fakeSupabase(null);
  supabase.auth.getSession.mockRejectedValue(new Error("storage unavailable"));
  (getSupabase as jest.Mock).mockReturnValue(supabase);

  await render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

  await waitFor(() => expect(screen.getByText("out")).toBeTruthy());
});

test("clears the local session when revocation fails", async () => {
  const supabase = fakeSupabase(session);
  supabase.auth.signOut
    .mockResolvedValueOnce({ error: new Error("offline") })
    .mockResolvedValueOnce({ error: null });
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
  expect(supabase.auth.signOut).toHaveBeenLastCalledWith({ scope: "local" });
  expect(queryClient.clear).toHaveBeenCalled();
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
  expect(queryClient.clear).toHaveBeenCalled();
});

test("clears state even when signOut throws", async () => {
  const supabase = fakeSupabase(session);
  supabase.auth.signOut
    .mockRejectedValueOnce(new Error("lock timeout"))
    .mockResolvedValueOnce({ error: null });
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
  expect(supabase.auth.signOut).toHaveBeenLastCalledWith({ scope: "local" });
  expect(queryClient.clear).toHaveBeenCalled();
});
