import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { TextButton } from "@/components/ui/text-button";
import { TextField } from "@/components/ui/text-field";
import { useAuth } from "@/features/auth/auth-provider";
import { MyContentList } from "@/features/editor/my-content-list";
import { captureTestError, monitoringEnabled } from "@/lib/monitoring";

import { initials, joinLabel } from "./format";
import { useProfile, useProfileStats, useUpdateDisplayName } from "./queries";

/** The Profile tab: the Member's identity, counts, content, and sign-out. */
export function ProfileScreen() {
  const { session } = useAuth();

  if (!session) {
    return (
      <Screen>
        <AppText variant="title" className="mt-2">
          Profile
        </AppText>

        <View className="mt-6 gap-3">
          <AppText variant="body" className="text-ink-muted">
            Sign in to see your profile.
          </AppText>
          <Button label="Sign in" onPress={() => router.push("/sign-in")} />
        </View>
      </Screen>
    );
  }

  return <MemberProfile userId={session.user.id} />;
}

function MemberProfile({ userId }: { userId: string }) {
  const { member, refreshMember, signOut } = useAuth();
  const profile = useProfile(userId);
  const stats = useProfileStats(userId);
  const update = useUpdateDisplayName(userId);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string>();
  const [saveError, setSaveError] = useState<string>();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const displayName = profile.data?.displayName ?? member?.displayName ?? "Member";

  function startEditing() {
    setName(profile.data?.displayName ?? member?.displayName ?? "");
    setNameError(undefined);
    setSaveError(undefined);
    setEditing(true);
  }

  async function save() {
    const trimmed = name.trim();

    if (!trimmed) {
      setNameError("Enter your display name.");
      return;
    }

    setNameError(undefined);
    setSaveError(undefined);

    try {
      await update.mutateAsync(trimmed);
      await refreshMember();
      setEditing(false);
    } catch {
      setSaveError("Couldn't save your name. Try again.");
    }
  }

  async function doSignOut() {
    setSigningOut(true);

    try {
      await signOut();
      router.replace("/");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <Screen>
      <AppText variant="title" className="mt-2">
        Profile
      </AppText>

      {profile.isPending ? (
        <AppText variant="caption" className="mt-6">
          Loading your profile…
        </AppText>
      ) : null}

      {profile.isError ? (
        <View className="mt-6 gap-2">
          <AppText variant="caption">{"Couldn't load your profile."}</AppText>
          <TextButton
            label="Retry profile"
            tone="muted"
            className="self-start"
            onPress={() => void profile.refetch()}
          />
        </View>
      ) : null}

      {profile.data ? (
        <>
          <View className="mt-6 flex-row items-center gap-4 rounded-2xl border border-border bg-surface p-5">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-accent">
              <AppText className="text-xl font-bold text-white">{initials(displayName)}</AppText>
            </View>
            <View className="flex-1">
              <AppText variant="subtitle" className="text-ink">
                {displayName}
              </AppText>
              <AppText variant="caption" className="mt-1">
                {joinLabel(profile.data.joinedAt)}
              </AppText>
            </View>
          </View>

          <View className="mt-4 flex-row gap-4">
            <Stat value={stats.data?.itemCount} label="Published" />
            <Stat value={stats.data?.likesReceived} label="Likes received" />
          </View>

          {editing ? (
            <View className="mt-5 gap-3">
              <TextField
                label="Display name"
                value={name}
                onChangeText={setName}
                error={nameError}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
              />

              {saveError ? (
                <AppText variant="caption" className="text-red-600">
                  {saveError}
                </AppText>
              ) : null}

              <View className="flex-row gap-3">
                <Button
                  label="Cancel"
                  variant="secondary"
                  className="flex-1"
                  onPress={() => setEditing(false)}
                />
                <Button
                  label="Save name"
                  className="flex-1"
                  loading={update.isPending}
                  onPress={() => void save()}
                />
              </View>
            </View>
          ) : (
            <TextButton label="Edit name" className="mt-4 self-start" onPress={startEditing} />
          )}
        </>
      ) : null}

      {/* The content list and sign-out own their own state. A failed profile
          read must not trap the Member: they can still manage content or leave. */}
      <MyContentList authorId={userId} />

      {/* Release checklist only: proves a deliberate error reaches Sentry with
          a readable stack trace. Hidden unless a DSN is configured. */}
      {__DEV__ && monitoringEnabled() ? (
        <TextButton
          label="Send test error"
          tone="muted"
          className="mt-6 self-start"
          onPress={() => captureTestError()}
        />
      ) : null}

      <View className="mt-8 border-t border-border pt-5">
        {confirmingSignOut ? (
          <View className="gap-3">
            <AppText variant="body">Sign out of Tip Talk?</AppText>
            <View className="flex-row gap-3">
              <Button
                label="Cancel"
                variant="secondary"
                className="flex-1"
                onPress={() => setConfirmingSignOut(false)}
              />
              <Button
                label="Sign out"
                variant="danger"
                className="flex-1"
                loading={signingOut}
                onPress={() => void doSignOut()}
              />
            </View>
          </View>
        ) : (
          <TextButton
            label="Sign out"
            tone="danger"
            className="self-start"
            onPress={() => setConfirmingSignOut(true)}
          />
        )}
      </View>
    </Screen>
  );
}

function Stat({ value, label }: { value?: number; label: string }) {
  return (
    <View className="flex-1 rounded-xl border border-border bg-surface p-4">
      <AppText variant="title">{value ?? "—"}</AppText>
      <AppText variant="caption" className="mt-1">
        {label}
      </AppText>
    </View>
  );
}
