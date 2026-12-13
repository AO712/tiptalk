import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { router } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { TextButton } from "@/components/ui/text-button";
import { useAuth } from "@/features/auth/auth-provider";
import { useCategories } from "@/features/categories/queries";

import { EditorForm } from "./editor-form";
import { MyContentList } from "./my-content-list";
import { usePublishTip } from "./queries";
import type { EditorPayload } from "./schema";

/** The Create tab: Member-only authoring plus the Member's own content. */
export function CreateScreen() {
  const { session } = useAuth();

  if (!session) {
    return (
      <Screen>
        <AppText variant="title" className="mt-2">
          Create
        </AppText>
        <View className="mt-6 gap-3">
          <AppText variant="body" className="text-ink-muted">
            Sign in to share a tip or guide.
          </AppText>
          <Button label="Sign in" onPress={() => router.push("/sign-in")} />
        </View>
      </Screen>
    );
  }

  return <MemberCreate userId={session.user.id} />;
}

function MemberCreate({ userId }: { userId: string }) {
  const categories = useCategories();
  const publish = usePublishTip(userId);
  const [formKey, setFormKey] = useState(0);
  const [submitError, setSubmitError] = useState<string>();
  const inFlight = useRef(false);

  async function submit(payload: EditorPayload) {
    // A double tap can land before React Query re-renders with isPending.
    if (inFlight.current) return;

    inFlight.current = true;
    setSubmitError(undefined);

    try {
      const id = await publish.mutateAsync(payload);
      setFormKey((key) => key + 1);
      router.push({ pathname: "/tip/[id]", params: { id } });
    } catch {
      setSubmitError("Couldn't publish. Your words are still here — try again.");
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pb-16"
        >
          <AppText variant="title" className="mt-2">
            Create
          </AppText>
          <AppText variant="caption" className="mb-5 mt-1">
            Share a small thing that makes a day easier.
          </AppText>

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

          <EditorForm
            key={formKey}
            mode="create"
            categories={categories.data ?? []}
            submitting={publish.isPending}
            submitError={submitError}
            onSubmit={submit}
          />

          <MyContentList authorId={userId} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
