import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextButton } from "@/components/ui/text-button";
import { relativeTime } from "@/features/tips/format";

import { useDeleteTip, useMyTips } from "./queries";

/**
 * The Member's own Tips and Guides, with the edit and delete paths. Lives on
 * the Create tab now; the Profile phase can reuse it without a data rewrite.
 */
export function MyContentList({ authorId }: { authorId: string }) {
  const mine = useMyTips(authorId);
  const remove = useDeleteTip();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);

  async function confirmDelete(id: string) {
    setFailedId(null);

    try {
      await remove.mutateAsync(id);
      setConfirmingId(null);
    } catch {
      setFailedId(id);
    }
  }

  return (
    <View className="mt-10 gap-3">
      <AppText variant="subtitle">My content</AppText>

      {mine.isPending ? <AppText variant="caption">Loading your content…</AppText> : null}

      {mine.isError ? (
        <View className="gap-2">
          <AppText variant="caption">{"Couldn't load your content."}</AppText>
          <TextButton
            label="Retry my content"
            tone="muted"
            className="self-start"
            onPress={() => void mine.refetch()}
          />
        </View>
      ) : null}

      {mine.data?.length === 0 && !mine.isPending && !mine.isError ? (
        <AppText variant="caption">{"You haven't shared anything yet."}</AppText>
      ) : null}

      {(mine.data ?? []).map((item) => (
        <View key={item.id} className="gap-2 rounded-xl border border-border bg-surface p-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.title}`}
            onPress={() => router.push({ pathname: "/tip/[id]", params: { id: item.id } })}
            hitSlop={12}
            className="min-h-11 justify-center"
          >
            <AppText className="font-semibold text-ink">{item.title}</AppText>
            <AppText variant="caption" className="mt-1">
              {item.kind === "guide" ? "Guide" : "Tip"} · {item.categoryName} ·{" "}
              {relativeTime(item.createdAt)}
            </AppText>
          </Pressable>

          {confirmingId === item.id ? (
            <View className="gap-2">
              <AppText variant="caption">{"Delete this tip? This can't be undone."}</AppText>
              {failedId === item.id ? (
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
                    setConfirmingId(null);
                    setFailedId(null);
                  }}
                />
                <Button
                  label="Delete"
                  variant="danger"
                  className="flex-1"
                  loading={remove.isPending}
                  onPress={() => void confirmDelete(item.id)}
                />
              </View>
            </View>
          ) : (
            <View className="flex-row gap-5">
              <TextButton
                label="Edit"
                accessibilityLabel={`Edit ${item.title}`}
                onPress={() => router.push({ pathname: "/tip/edit/[id]", params: { id: item.id } })}
              />
              <TextButton
                label="Delete"
                accessibilityLabel={`Delete ${item.title}`}
                tone="danger"
                onPress={() => {
                  setConfirmingId(item.id);
                  setFailedId(null);
                }}
              />
            </View>
          )}
        </View>
      ))}
    </View>
  );
}
