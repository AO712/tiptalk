import { useState } from "react";
import { Bookmark, Heart } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { TextButton } from "@/components/ui/text-button";
import { useAuth } from "@/features/auth/auth-provider";
import { useDeleteTip } from "@/features/editor/queries";
import { useCompletePendingEngagement, useEngagement } from "@/features/engagement/use-engagement";
import { likeLabel, relativeTime } from "@/features/tips/format";
import { useTip } from "@/features/tips/queries";
import { useReadinessMeasure } from "@/lib/monitoring/performance";
import { themeColors } from "@/lib/theme";

/** One screen for both kinds: a Tip's body, or a Guide's intro + Steps. */
export function TipDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session } = useAuth();
  const tip = useTip(id);
  const remove = useDeleteTip();
  const engagement = useEngagement(tip.data?.id ?? "");
  useCompletePendingEngagement(tip.data?.id ?? "");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [likeError, setLikeError] = useState<string>();
  const [bookmarkError, setBookmarkError] = useState<string>();

  const isAuthor = Boolean(session && tip.data && session.user.id === tip.data.authorId);

  useReadinessMeasure(`detail-open-${tip.data?.kind ?? "unknown"}`, Boolean(tip.data));

  async function toggleLike() {
    setLikeError(undefined);
    try {
      await engagement.toggleLike();
    } catch {
      setLikeError("Couldn't update your like. Try again.");
    }
  }

  async function toggleBookmark() {
    setBookmarkError(undefined);
    try {
      await engagement.toggleBookmark();
    } catch {
      setBookmarkError("Couldn't save this tip. Try again.");
    }
  }

  function openEdit() {
    if (!tip.data) return;
    router.push({ pathname: "/tip/edit/[id]", params: { id: tip.data.id } });
  }

  async function handleDelete() {
    if (!tip.data) return;

    setDeleteFailed(false);

    try {
      await remove.mutateAsync(tip.data.id);
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/");
      }
    } catch {
      setDeleteFailed(true);
    }
  }

  return (
    <Screen>
      <View className="mt-1">
        <TextButton
          label="Back"
          tone="muted"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        />
      </View>

      {tip.isPending ? (
        <View testID="detail-skeleton" accessibilityLabel="Loading tip" className="mt-4 gap-3">
          <View className="h-3 w-24 rounded-full bg-border" />
          <View className="h-8 w-4/5 rounded bg-border" />
          <View className="h-3 w-32 rounded bg-border" />
          <View className="mt-4 h-4 w-full rounded bg-border" />
          <View className="h-4 w-full rounded bg-border" />
          <View className="h-4 w-2/3 rounded bg-border" />
        </View>
      ) : null}

      {tip.isError && !tip.data ? (
        <View className="items-center px-6 py-16">
          <AppText variant="subtitle">{"Couldn't load this tip."}</AppText>
          <AppText variant="caption" className="mt-2 text-center">
            Check your connection and try again.
          </AppText>
          <Button label="Retry" className="mt-5" onPress={() => void tip.refetch()} />
        </View>
      ) : null}

      {tip.isSuccess && !tip.data ? (
        <View className="items-center px-6 py-16">
          <AppText variant="subtitle">{"This tip isn't available anymore."}</AppText>
        </View>
      ) : null}

      {tip.data ? (
        <ScrollView className="flex-1" contentContainerClassName="pb-10">
          <AppText
            variant="caption"
            className="mt-2 font-semibold uppercase tracking-wide text-accent"
          >
            {tip.data.categoryName} · {relativeTime(tip.data.createdAt)}
          </AppText>

          <AppText variant="title" className="mt-2">
            {tip.data.title}
          </AppText>

          <View className="mt-2 flex-row items-center justify-between">
            <AppText variant="caption">By {tip.data.authorName}</AppText>

            {isAuthor ? (
              <View className="flex-row gap-4">
                <TextButton label="Edit" accessibilityLabel="Edit this tip" onPress={openEdit} />
                <TextButton
                  label="Delete"
                  accessibilityLabel="Delete this tip"
                  tone="danger"
                  onPress={() => {
                    setConfirmingDelete(true);
                    setDeleteFailed(false);
                  }}
                />
              </View>
            ) : null}
          </View>

          {confirmingDelete ? (
            <View className="mt-4 gap-3 rounded-xl border border-border bg-surface p-4">
              <AppText variant="caption">{"Delete this tip? This can't be undone."}</AppText>
              {deleteFailed ? (
                <AppText variant="caption" className="text-red-600">
                  {"Couldn't delete this tip. Try again."}
                </AppText>
              ) : null}
              <View className="flex-row gap-3">
                <Button
                  label="Cancel"
                  variant="secondary"
                  className="flex-1"
                  onPress={() => {
                    setConfirmingDelete(false);
                    setDeleteFailed(false);
                  }}
                />
                <Button
                  label="Delete"
                  variant="danger"
                  className="flex-1"
                  loading={remove.isPending}
                  onPress={() => void handleDelete()}
                />
              </View>
            </View>
          ) : null}

          <AppText variant="body" className="mt-5">
            {tip.data.body}
          </AppText>

          {tip.data.kind === "guide" && tip.data.steps.length > 0 ? (
            <View className="mt-8 gap-4">
              <AppText variant="subtitle">Steps</AppText>
              {tip.data.steps.map((step) => (
                <View key={step.id} className="flex-row gap-3">
                  <AppText className="font-semibold text-accent">{step.position}.</AppText>
                  <AppText testID="guide-step" variant="body" className="flex-1">
                    {step.body}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}

          <View className="mt-10 flex-row items-center gap-6">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Like"
              accessibilityState={{ selected: engagement.liked }}
              onPress={() => void toggleLike()}
              hitSlop={12}
              className="min-h-11 flex-row items-center gap-2 py-2"
            >
              <Heart
                size={20}
                color={engagement.liked ? themeColors.accent : themeColors.inkMuted}
                fill={engagement.liked ? themeColors.accent : "none"}
              />
              <AppText variant="caption">{likeLabel(tip.data.likeCount)}</AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save"
              accessibilityState={{ selected: engagement.bookmarked }}
              onPress={() => void toggleBookmark()}
              hitSlop={12}
              className="min-h-11 flex-row items-center gap-2 py-2"
            >
              <Bookmark
                size={20}
                color={engagement.bookmarked ? themeColors.accent : themeColors.inkMuted}
                fill={engagement.bookmarked ? themeColors.accent : "none"}
              />
              <AppText variant="caption">Save</AppText>
            </Pressable>
          </View>

          {likeError ? (
            <AppText variant="caption" className="mt-3 text-red-600">
              {likeError}
            </AppText>
          ) : null}
          {bookmarkError ? (
            <AppText variant="caption" className="mt-3 text-red-600">
              {bookmarkError}
            </AppText>
          ) : null}
        </ScrollView>
      ) : null}
    </Screen>
  );
}
