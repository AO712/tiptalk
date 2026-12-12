import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { relativeTime } from "@/features/tips/format";

/** Layout-stable skeleton: same card footprint as real content. */
export function FeedSkeleton() {
  return (
    <View testID="feed-skeleton" accessibilityLabel="Loading tips" className="mt-1 gap-3">
      {[0, 1, 2].map((index) => (
        <View key={index} className="rounded-2xl border border-border bg-surface p-5">
          <View className="h-3 w-24 rounded-full bg-border" />
          <View className="mt-3 h-5 w-3/4 rounded bg-border" />
          <View className="mt-3 h-3 w-full rounded bg-border" />
          <View className="mt-2 h-3 w-2/3 rounded bg-border" />
        </View>
      ))}
    </View>
  );
}

export function FeedEmpty() {
  return (
    <View className="items-center px-6 py-16">
      <AppText variant="subtitle">Nothing here yet.</AppText>
      <AppText variant="caption" className="mt-2 text-center">
        Once someone shares a tip in this category, it will appear here.
      </AppText>
    </View>
  );
}

type FeedErrorProps = {
  onRetry: () => void;
};

export function FeedError({ onRetry }: FeedErrorProps) {
  return (
    <View className="items-center px-6 py-16">
      <AppText variant="subtitle">{"Couldn't load the feed."}</AppText>
      <AppText variant="caption" className="mt-2 text-center">
        Check your connection and try again.
      </AppText>
      <Button label="Retry" className="mt-5" onPress={onRetry} />
    </View>
  );
}

/** Shown above a cached list when a refresh or the next page failed. */
type FeedStaleBannerProps = FeedErrorProps & {
  /** Epoch millis from React Query; 0 when no cached timestamp is known. */
  updatedAt: number;
};

export function FeedStaleBanner({ onRetry, updatedAt }: FeedStaleBannerProps) {
  return (
    <View className="mt-1 flex-row items-center justify-between gap-3 rounded-xl bg-accent-soft px-4 py-3">
      <AppText variant="caption" className="flex-1 text-ink">
        {updatedAt > 0
          ? `Couldn't refresh. Showing tips from ${relativeTime(new Date(updatedAt).toISOString())}.`
          : "Couldn't refresh. Showing what we last loaded."}
      </AppText>
      <Button label="Retry" variant="secondary" onPress={onRetry} />
    </View>
  );
}
