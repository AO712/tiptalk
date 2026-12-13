import type { TipSummary } from "@/features/tips/types";
import { useEngagement } from "@/features/engagement/use-engagement";

import { TipCard } from "./tip-card";

type EngagementCardProps = {
  item: TipSummary;
  onPress: () => void;
};

/**
 * A TipCard wired to the shared like/save state. Hooks must not run inside a
 * FlatList render callback, so the engagement lives here, one component per
 * row, and the presentational TipCard stays reusable and testable.
 */
export function EngagementCard({ item, onPress }: EngagementCardProps) {
  const { liked, bookmarked, toggleLike, toggleBookmark } = useEngagement(item.id);

  return (
    <TipCard
      item={item}
      onPress={onPress}
      liked={liked}
      bookmarked={bookmarked}
      onToggleLike={() => void toggleLike()}
      onToggleBookmark={() => void toggleBookmark()}
    />
  );
}
