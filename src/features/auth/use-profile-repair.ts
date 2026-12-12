import { useEffect } from "react";
import { router } from "expo-router";

import { useAuth } from "./auth-provider";

/**
 * A signed-in Member without a Profile row, or with a blank name, lands on the
 * repair step first. Wait for the profile read so a fresh sign-in does not
 * bounce through onboarding unnecessarily.
 */
export function useProfileRepair() {
  const { session, member, loading, memberLoading, memberFailed } = useAuth();

  useEffect(() => {
    if (
      !loading &&
      !memberLoading &&
      !memberFailed &&
      session &&
      (!member || !member.displayName)
    ) {
      router.replace("/onboarding");
    }
  }, [loading, member, memberLoading, memberFailed, session]);
}
