import { useState } from "react";
import { FlatList, View } from "react-native";
import { router } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { TextButton } from "@/components/ui/text-button";
import { useAuth } from "@/features/auth/auth-provider";
import { CategoryFilter } from "@/features/feed/components/category-filter";
import {
  FeedEmpty,
  FeedError,
  FeedSkeleton,
  FeedStaleBanner,
} from "@/features/feed/components/feed-states";
import { EngagementCard } from "@/features/feed/components/engagement-card";
import { useFeed } from "@/features/feed/queries";
import { useCategories } from "@/features/categories/queries";
import { appStartedAt, useReadinessMeasure } from "@/lib/monitoring/performance";

/** The public feed: readable by Visitors, newest first, filterable. */
export function FeedScreen() {
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const { session } = useAuth();
  const categories = useCategories();
  const feed = useFeed(categoryId);

  const items = feed.data?.pages.flatMap((page) => page.items) ?? [];
  const initialError = feed.isError && items.length === 0;

  useReadinessMeasure("cold-start-to-feed", items.length > 0, appStartedAt);

  return (
    <Screen>
      <View className="mt-2 flex-row items-start justify-between">
        <View>
          <AppText variant="title">Tip Talk</AppText>
          <AppText variant="caption" className="mt-1">
            Small tips. Big difference.
          </AppText>
        </View>
        {!session ? (
          <TextButton label="Sign in" onPress={() => router.push("/sign-in")} className="mt-1" />
        ) : null}
      </View>

      <CategoryFilter
        categories={categories.data ?? []}
        value={categoryId}
        onSelect={setCategoryId}
      />

      {categories.isError ? (
        <TextButton
          label="Retry categories"
          tone="muted"
          onPress={() => void categories.refetch()}
          className="mb-3 self-start"
        />
      ) : null}

      {feed.isPending ? <FeedSkeleton /> : null}

      {initialError ? <FeedError onRetry={() => void feed.refetch()} /> : null}

      {!feed.isPending && !initialError ? (
        <FlatList
          // Remount on a filter change so the reader lands at the newest tip of
          // the new category instead of at the old scroll offset.
          key={categoryId ?? "all"}
          testID="feed-list"
          className="flex-1"
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pb-8"
          renderItem={({ item }) => (
            <EngagementCard
              item={item}
              onPress={() => router.push({ pathname: "/tip/[id]", params: { id: item.id } })}
            />
          )}
          ListHeaderComponent={
            feed.isRefetchError || feed.isFetchNextPageError ? (
              <FeedStaleBanner onRetry={() => void feed.refetch()} updatedAt={feed.dataUpdatedAt} />
            ) : undefined
          }
          ListEmptyComponent={<FeedEmpty />}
          ListFooterComponent={
            feed.isFetchingNextPage ? (
              <AppText variant="caption" className="py-4 text-center">
                Loading more…
              </AppText>
            ) : undefined
          }
          refreshing={feed.isRefetching && !feed.isFetchingNextPage}
          onRefresh={() => void feed.refetch()}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage();
          }}
        />
      ) : null}
    </Screen>
  );
}
