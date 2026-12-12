import { Heart } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { likeLabel, relativeTime } from "@/features/tips/format";
import type { TipSummary } from "@/features/tips/types";
import { themeColors } from "@/lib/theme";

type TipCardProps = {
  item: TipSummary;
  onPress: () => void;
};

/** One feed card. Title, two-line excerpt, category, author, time, likes. */
export function TipCard({ item, onPress }: TipCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.title}`}
      onPress={onPress}
      className="rounded-2xl border border-border bg-surface p-5"
    >
      <View className="flex-row items-center justify-between">
        <AppText variant="caption" className="font-semibold uppercase tracking-wide text-accent">
          {item.categoryName}
        </AppText>
        <AppText variant="caption">{relativeTime(item.createdAt)}</AppText>
      </View>

      <AppText variant="subtitle" className="mt-2 text-ink">
        {item.title}
      </AppText>

      <AppText variant="body" className="mt-2 text-ink-muted" numberOfLines={2}>
        {item.excerpt}
      </AppText>

      <View className="mt-4 flex-row items-center justify-between">
        <AppText variant="caption">{item.authorName}</AppText>
        <View
          className="flex-row items-center gap-1.5"
          accessibilityLabel={likeLabel(item.likeCount)}
        >
          <Heart size={14} color={themeColors.inkMuted} />
          <AppText variant="caption">{likeLabel(item.likeCount)}</AppText>
        </View>
      </View>
    </Pressable>
  );
}
