import { useCallback } from "react";
import { router } from "expo-router";

import { useAuth } from "./auth-provider";

/**
 * Returns a guard for Member-only actions.
 *
 *   const requireAuth = useRequireAuth();
 *   const like = () => { if (requireAuth("/tips/123")) doLike(); };
 *
 * A Visitor is sent to sign-in with the route they came from, so they land
 * back there after signing in.
 */
export function useRequireAuth() {
  const { session } = useAuth();

  return useCallback(
    (next?: string): boolean => {
      if (session) return true;

      router.push(next ? { pathname: "/sign-in", params: { next } } : "/sign-in");
      return false;
    },
    [session],
  );
}
