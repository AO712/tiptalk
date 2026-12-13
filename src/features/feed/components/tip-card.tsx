import { Bookmark, Heart } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { likeLabel, relativeTime } from "@/features/tips/format";
import type { TipSummary } from "@/features/tips/types";
import { themeColors } from "@/lib/theme";

type TipCardProps = {
  item: TipSummary;
  onPress: () => void;
  liked?: boolean;
  bookmarked?: boolean;
  onToggleLike?: () => void;
  onToggleBookmark?: () => void;
};

/**
 * One card. Title, two-line excerpt, category, author, time, and a like count.
 * When the toggle handlers are supplied (feed and Saved), the heart and bookmark
 * become live buttons with an on state; without them the card is read-only.
 */
export function TipCard({
  item,
  onPress,
  liked = false,
  bookmarked = false,
  onToggleLike,
  onToggleBookmark,
}: TipCardProps) {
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

        <View className="flex-row items-center gap-4">
          {onToggleLike ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Like ${item.title}`}
              accessibilityState={{ selected: liked }}
              onPress={onToggleLike}
              className="flex-row items-center gap-1.5 py-1"
            >
              <Heart
                size={14}
                color={liked ? themeColors.accent : themeColors.inkMuted}
                fill={liked ? themeColors.accent : "none"}
              />
              <AppText variant="caption">{likeLabel(item.likeCount)}</AppText>
            </Pressable>
          ) : (
            <View
              className="flex-row items-center gap-1.5"
              accessibilityLabel={likeLabel(item.likeCount)}
            >
              <Heart size={14} color={themeColors.inkMuted} />
              <AppText variant="caption">{likeLabel(item.likeCount)}</AppText>
            </View>
          )}

          {onToggleBookmark ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Save ${item.title}`}
              accessibilityState={{ selected: bookmarked }}
              onPress={onToggleBookmark}
              className="py-1"
            >
              <Bookmark
                size={14}
                color={bookmarked ? themeColors.accent : themeColors.inkMuted}
                fill={bookmarked ? themeColors.accent : "none"}
              />
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
