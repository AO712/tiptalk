import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { router, useLocalSearchParams, usePreventRemove } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { TextButton } from "@/components/ui/text-button";
import { useAuth } from "@/features/auth/auth-provider";
import { useCategories } from "@/features/categories/queries";
import { useTip } from "@/features/tips/queries";

import { EditorForm } from "./editor-form";
import { useUpdateTip } from "./queries";
import type { EditorPayload } from "./schema";

/** Edit an existing Tip or Guide. Only its author may open the form. */
export function EditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session } = useAuth();
  const tip = useTip(id);
  const categories = useCategories();
  const update = useUpdateTip(id ?? "");
  const [dirty, setDirty] = useState(false);
  const [pendingDiscard, setPendingDiscard] = useState<(() => void) | null>(null);
  const [saveError, setSaveError] = useState<string>();
  const inFlight = useRef(false);

  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    setPendingDiscard(() => repeat);
  });

  const isAuthor = Boolean(session && tip.data && session.user.id === tip.data.authorId);

  async function save(payload: EditorPayload) {
    // A double tap can land before React Query re-renders with isPending.
    if (inFlight.current) return;

    inFlight.current = true;
    setSaveError(undefined);

    try {
      await update.mutateAsync(payload);
      // The form may still be dirty; dropping prevention lets the saved edit
      // leave without the discard prompt.
      disablePrevention();
      if (router.canGoBack()) {
        router.back();
      } else if (id) {
        router.replace({ pathname: "/tip/[id]", params: { id } });
      }
    } catch {
      setSaveError("Couldn't save your changes. Your edits are still here.");
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <Screen>
      {tip.isPending ? (
        <View testID="edit-skeleton" accessibilityLabel="Loading tip" className="mt-4 gap-3">
          <View className="h-3 w-24 rounded-full bg-border" />
          <View className="h-8 w-4/5 rounded bg-border" />
          <View className="mt-3 h-4 w-full rounded bg-border" />
          <View className="h-4 w-full rounded bg-border" />
        </View>
      ) : null}

      {tip.isSuccess && !tip.data ? (
        <View className="items-center px-6 py-16">
          <AppText variant="subtitle">{"This tip isn't available anymore."}</AppText>
        </View>
      ) : null}

      {tip.isError && !tip.data ? (
        <View className="items-center px-6 py-16">
          <AppText variant="subtitle">{"Couldn't load this tip."}</AppText>
          <Button label="Retry" className="mt-5" onPress={() => void tip.refetch()} />
        </View>
      ) : null}

      {tip.data && !session ? (
        <View className="mt-6 gap-3">
          <AppText variant="subtitle">Sign in to edit your content.</AppText>
          <Button label="Sign in" onPress={() => router.push("/sign-in")} />
        </View>
      ) : null}

      {tip.data && session && !isAuthor ? (
        <View className="mt-6 gap-2">
          <AppText variant="subtitle">You can only edit your own content.</AppText>
          <TextButton
            label="Back"
            tone="muted"
            className="self-start"
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          />
        </View>
      ) : null}

      {isAuthor && tip.data ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1"
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerClassName="pb-16"
          >
            {categories.isError ? (
              <View className="mb-4 gap-2">
                <AppText variant="caption">{"Couldn't load categories."}</AppText>
                <TextButton
                  label="Retry categories"
                  tone="muted"
                  className="self-start"
                  onPress={() => void categories.refetch()}
                />
              </View>
            ) : null}

            {pendingDiscard ? (
              <View className="mb-4 gap-3 rounded-xl border border-border bg-surface p-4">
                <AppText variant="subtitle">Discard your changes?</AppText>
                <View className="flex-row gap-3">
                  <Button
                    label="Keep editing"
                    variant="secondary"
                    className="flex-1"
                    onPress={() => setPendingDiscard(null)}
                  />
                  <Button
                    label="Discard"
                    variant="danger"
                    className="flex-1"
                    onPress={() => {
                      const repeat = pendingDiscard;
                      setPendingDiscard(null);
                      repeat?.();
                    }}
                  />
                </View>
              </View>
            ) : null}

            <EditorForm
              mode="edit"
              categories={categories.data ?? []}
              initial={{
                kind: tip.data.kind,
                title: tip.data.title,
                categoryId: tip.data.categoryId,
                body: tip.data.body,
                steps: tip.data.steps.map((step) => step.body),
              }}
              submitting={update.isPending}
              submitError={saveError}
              onSubmit={save}
              onDirtyChange={setDirty}
              onBack={() => router.back()}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      ) : null}
    </Screen>
  );
}
