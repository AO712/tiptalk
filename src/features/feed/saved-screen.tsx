import { FlatList, View } from "react-native";
import { router } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { TextButton } from "@/components/ui/text-button";
import { useAuth } from "@/features/auth/auth-provider";
import { EngagementCard } from "@/features/feed/components/engagement-card";
import { FeedError } from "@/features/feed/components/feed-states";
import { useSavedTips } from "@/features/bookmarks/queries";

/** The Member's saved Tips and Guides, newest saved first. */
export function SavedScreen() {
  const { session } = useAuth();

  if (!session) {
    return (
      <Screen>
        <AppText variant="title" className="mt-2">
          Saved
        </AppText>

        <View className="mt-6 gap-3">
          <AppText variant="body" className="text-ink-muted">
            Sign in to keep the tips you save.
          </AppText>
          <Button label="Sign in" onPress={() => router.push("/sign-in")} />
        </View>
      </Screen>
    );
  }

  return <SavedList userId={session.user.id} />;
}

function SavedList({ userId }: { userId: string }) {
  const saved = useSavedTips(userId);
  const items = saved.data ?? [];

  return (
    <Screen>
      <AppText variant="title" className="mt-2">
        Saved
      </AppText>

      {saved.isPending ? (
        <AppText variant="caption" className="mt-6">
          Loading your saved tips…
        </AppText>
      ) : null}

      {saved.isError ? (
        <View className="mt-6">
          <FeedError onRetry={() => void saved.refetch()} />
        </View>
      ) : null}

      {saved.isSuccess && items.length === 0 ? (
        <View className="mt-10 items-center gap-3">
          <AppText variant="subtitle">Nothing saved yet.</AppText>
          <AppText variant="caption" className="text-center text-ink-muted">
            {"Save tips as you read, and they'll wait for you here."}
          </AppText>
          <Button label="Browse tips" variant="secondary" onPress={() => router.replace("/")} />
        </View>
      ) : null}

      {!saved.isPending && !saved.isError ? (
        <FlatList
          testID="saved-list"
          className="flex-1"
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pt-5 pb-8"
          renderItem={({ item }) => (
            <EngagementCard
              item={item}
              onPress={() => router.push({ pathname: "/tip/[id]", params: { id: item.id } })}
            />
          )}
        />
      ) : null}

      {saved.isRefetchError ? (
        <TextButton
          label="Retry"
          tone="muted"
          className="mt-3 self-start"
          onPress={() => void saved.refetch()}
        />
      ) : null}
    </Screen>
  );
}
