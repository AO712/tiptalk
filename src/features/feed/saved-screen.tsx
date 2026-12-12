import { View } from "react-native";
import { router } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { useAuth } from "@/features/auth/auth-provider";

/** Placeholder until bookmarks land in Phase 05. */
export function SavedScreen() {
  const { session } = useAuth();

  return (
    <Screen>
      <AppText variant="title" className="mt-2">
        Saved
      </AppText>

      <View className="mt-6 gap-3">
        {session ? (
          <AppText variant="body" className="text-ink-muted">
            Saved tips are coming with likes and bookmarks.
          </AppText>
        ) : (
          <>
            <AppText variant="body" className="text-ink-muted">
              Sign in to keep the tips you save.
            </AppText>
            <Button label="Sign in" onPress={() => router.push("/sign-in")} />
          </>
        )}
      </View>
    </Screen>
  );
}
