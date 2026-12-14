import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import type { Session } from "@supabase/supabase-js";

import { queryClient } from "@/lib/query-client";
import { getSupabase } from "@/lib/supabase/client";
import { fetchMember } from "./api";
import type { Member, SignUpInput, SignUpResult } from "./types";

type AuthContextValue = {
  session: Session | null;
  member: Member | null;
  loading: boolean;
  memberLoading: boolean;
  /** True when the profile read for the current session failed. */
  memberFailed: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  refreshMember: () => Promise<void>;
};

type ProfileState = { userId: string; member: Member | null; failed: boolean };

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Owns the Supabase session for the whole app. Mounted once in the root
 * layout, so every screen reads the same state and sessions survive reloads.
 */
export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileState | null>(null);
  const [loading, setLoading] = useState(true);

  const userId = session?.user.id ?? null;

  // The Profile belongs to exactly one session. Tagging it with the user id
  // means a signed-out state or a different Member never sees a stale row, and
  // it keeps `memberLoading` honest while the first read is in flight.
  const member = userId && profile?.userId === userId ? profile.member : null;
  const memberLoading = Boolean(userId) && profile?.userId !== userId;
  // A failed read is not the same as "no profile": the repair step must not
  // fire on a network blip, or a signed-in Member gets bounced into onboarding.
  const memberFailed = Boolean(userId) && profile?.userId === userId && profile.failed;

  // Restore once, then follow auth events. The callback only stores the
  // session: Supabase runs it under its auth lock, so querying another table
  // from inside it is a deadlock hazard.
  useEffect(() => {
    const supabase = getSupabase();
    let active = true;

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session);
      })
      .catch(() => {
        // A broken stored session must not pin the splash screen forever.
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // The Profile follows the session, outside the auth callback. Keying on the
  // user id means a refreshed token does not refetch, and the `active` flag
  // keeps a slow response from landing after the session already changed.
  useEffect(() => {
    if (!userId) return;

    let active = true;

    fetchMember(userId)
      .then((next) => {
        if (active) setProfile({ userId, member: next, failed: false });
      })
      .catch(() => {
        // A profile read failure must not lock the person out of the app, and
        // it must not look like "you have no profile" either.
        if (active) setProfile({ userId, member: null, failed: true });
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await getSupabase().auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) throw error;

    setSession(data.session);
  }, []);

  const signUp = useCallback(async (input: SignUpInput): Promise<SignUpResult> => {
    const { data, error } = await getSupabase().auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: { data: { display_name: input.displayName.trim() } },
    });

    if (error) throw error;

    if (data.session) setSession(data.session);

    return { needsConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabase();

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        // Server revocation can fail offline. Drop the local session anyway so
        // the device is not left signed in; the next launch starts fresh.
        await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      }
    } catch {
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    } finally {
      setSession(null);
      setProfile(null);
      // A signed-out device keeps no Member-scoped reads: feed pages, saved
      // items, likes, and the profile itself are all dropped here.
      queryClient.clear();
    }
  }, []);

  const refreshMember = useCallback(async () => {
    if (!userId) return;

    try {
      setProfile({ userId, member: await fetchMember(userId), failed: false });
    } catch {
      setProfile({ userId, member: null, failed: true });
    }
  }, [userId]);

  const value = useMemo(
    () => ({
      session,
      member,
      loading,
      memberLoading,
      memberFailed,
      signIn,
      signUp,
      signOut,
      refreshMember,
    }),
    [session, member, loading, memberLoading, memberFailed, signIn, signUp, signOut, refreshMember],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
