import { useEffect } from "react";
import { router } from "expo-router";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { useAuth } from "@/features/auth/auth-provider";

export default function Index() {
  const { session, member, loading, signOut } = useAuth();

  // A signed-in person without a Profile row lands on the repair step first.
  useEffect(() => {
    if (!loading && session && !member) router.replace("/onboarding");
  }, [loading, member, session]);

  if (loading) {
    return (
      <Screen className="justify-center">
        <AppText variant="caption">Loading…</AppText>
      </Screen>
    );
  }

  return (
    <Screen className="justify-center">
      <View className="mb-6 h-1.5 w-12 rounded-full bg-accent" />
      <AppText variant="display">Tip Talk</AppText>
      <AppText variant="subtitle" className="mt-3">
        Small tips. Big difference.
      </AppText>
      <AppText variant="body" className="mt-6 text-ink-muted">
        Browse practical tips from people who figured something out. Sign in when you want to
        publish, like, or save.
      </AppText>

      {session ? (
        <View className="mt-8 gap-3">
          <AppText variant="subtitle">Welcome back, {member?.displayName ?? "Member"}.</AppText>
          <Button label="Sign out" variant="secondary" onPress={() => void signOut()} />
        </View>
      ) : (
        <View className="mt-8 gap-3">
          <Button label="Sign in" onPress={() => router.push("/sign-in")} />
          <Button
            label="Create account"
            variant="secondary"
            onPress={() => router.push("/sign-up")}
          />
        </View>
      )}
    </Screen>
  );
}
