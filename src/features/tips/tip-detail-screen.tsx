import { Bookmark, Heart } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { TextButton } from "@/components/ui/text-button";
import { useAuth } from "@/features/auth/auth-provider";
import { likeLabel, relativeTime } from "@/features/tips/format";
import { useTip } from "@/features/tips/queries";
import { themeColors } from "@/lib/theme";

/** One screen for both kinds: a Tip's body, or a Guide's intro + Steps. */
export function TipDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session } = useAuth();
  const tip = useTip(id);

  function promptSignIn() {
    router.push("/sign-in");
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

          <AppText variant="caption" className="mt-2">
            By {tip.data.authorName}
          </AppText>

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
              onPress={session ? undefined : promptSignIn}
              className="flex-row items-center gap-2 py-2"
            >
              <Heart size={20} color={themeColors.accent} />
              <AppText variant="caption">{likeLabel(tip.data.likeCount)}</AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save"
              onPress={session ? undefined : promptSignIn}
              className="flex-row items-center gap-2 py-2"
            >
              <Bookmark size={20} color={themeColors.inkMuted} />
              <AppText variant="caption">Save</AppText>
            </Pressable>
          </View>
        </ScrollView>
      ) : null}
    </Screen>
  );
}
