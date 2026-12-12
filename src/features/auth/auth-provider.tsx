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

import { getSupabase } from "@/lib/supabase/client";
import { fetchMember } from "./api";
import type { Member, SignUpInput, SignUpResult } from "./types";

type AuthContextValue = {
  session: Session | null;
  member: Member | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  refreshMember: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Owns the Supabase session for the whole app. Mounted once in the root
 * layout, so every screen reads the same state and sessions survive reloads.
 */
export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMember = useCallback(async (next: Session | null) => {
    if (!next) {
      setMember(null);
      return;
    }

    try {
      setMember(await fetchMember(next.user.id));
    } catch {
      // A profile read failure must not lock the person out of the app.
      setMember(null);
    }
  }, []);

  useEffect(() => {
    const supabase = getSupabase();
    let active = true;

    const apply = async (next: Session | null) => {
      if (!active) return;
      setSession(next);
      await loadMember(next);
      if (active) setLoading(false);
    };

    void supabase.auth.getSession().then(({ data }) => apply(data.session));

    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      void apply(next);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [loadMember]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await getSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      setSession(data.session);
      await loadMember(data.session);
      setLoading(false);
    },
    [loadMember],
  );

  const signUp = useCallback(
    async (input: SignUpInput): Promise<SignUpResult> => {
      const { data, error } = await getSupabase().auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: { data: { display_name: input.displayName.trim() } },
      });

      if (error) throw error;

      if (data.session) {
        setSession(data.session);
        await loadMember(data.session);
        setLoading(false);
      }

      return { needsConfirmation: !data.session };
    },
    [loadMember],
  );

  const signOut = useCallback(async () => {
    const { error } = await getSupabase().auth.signOut();
    if (error) throw error;

    setSession(null);
    setMember(null);
  }, []);

  const refreshMember = useCallback(async () => {
    await loadMember(session);
  }, [loadMember, session]);

  const value = useMemo(
    () => ({ session, member, loading, signIn, signUp, signOut, refreshMember }),
    [session, member, loading, signIn, signUp, signOut, refreshMember],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
