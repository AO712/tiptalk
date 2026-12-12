import { useEffect, useState } from "react";
import { router } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { saveDisplayName } from "@/features/auth/api";
import { useAuth } from "@/features/auth/auth-provider";
import { authErrorMessage } from "@/features/auth/errors";
import { AuthShell } from "@/features/auth/components/auth-shell";

/**
 * One-field repair for a Member whose Profile row is missing or nameless.
 * Home sends them here before they can post under a blank identity.
 */
export default function OnboardingScreen() {
  const { session, member, loading, refreshMember } = useAuth();

  const [displayName, setDisplayName] = useState(member?.displayName ?? "");
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !session) router.replace("/sign-in");
  }, [loading, session]);

  async function submit() {
    if (!session) return;

    if (!displayName.trim()) {
      setError("Enter your display name.");
      return;
    }

    setError(undefined);
    setFormError(undefined);
    setSubmitting(true);

    try {
      await saveDisplayName(session.user.id, displayName);
      await refreshMember();
      router.replace("/");
    } catch (cause) {
      setFormError(authErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Finish your profile"
      subtitle="Choose the name other Members will see on your tips."
    >
      <TextField
        label="Display name"
        value={displayName}
        onChangeText={setDisplayName}
        error={error}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
      />

      {formError ? (
        <AppText variant="caption" className="text-red-600">
          {formError}
        </AppText>
      ) : null}

      <Button label="Save and continue" loading={submitting} onPress={() => void submit()} />
    </AuthShell>
  );
}
