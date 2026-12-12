import { useEffect, useRef, useState } from "react";
import { router } from "expo-router";
import * as Linking from "expo-linking";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { updatePassword } from "@/features/auth/api";
import { completeAuthRedirect, parseAuthRedirect } from "@/features/auth/auth-redirect";
import { authErrorMessage } from "@/features/auth/errors";
import { AuthShell } from "@/features/auth/components/auth-shell";

export default function ResetPasswordScreen() {
  const url = Linking.useURL();
  const handledUrl = useRef<string | null>(null);
  const exchange = useRef<Promise<void> | null>(null);

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!url || handledUrl.current === url) return;

    const redirect = parseAuthRedirect(url);
    const hasPayload = Boolean(
      redirect.error || redirect.code || (redirect.accessToken && redirect.refreshToken),
    );
    if (!hasPayload) return;

    handledUrl.current = url;
    const pending = completeAuthRedirect(url);
    // The submit handler awaits the same promise; this only surfaces early.
    pending.catch((cause) => setFormError(authErrorMessage(cause)));
    exchange.current = pending;
  }, [url]);

  async function submit() {
    if (!password) {
      setError("Enter a new password.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }

    setError(undefined);
    setFormError(undefined);
    setSubmitting(true);

    try {
      await exchange.current;
      await updatePassword(password);
      setDone(true);
    } catch (cause) {
      setFormError(authErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <AuthShell title="Password updated" subtitle="You can use the new password from now on.">
        <Button label="Go to home" onPress={() => router.replace("/")} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Make it something you will remember.">
      <TextField
        label="New password"
        value={password}
        onChangeText={setPassword}
        autoComplete="new-password"
        secureTextEntry
        textContentType="newPassword"
      />
      <TextField
        label="Confirm new password"
        value={confirmation}
        onChangeText={setConfirmation}
        error={error}
        autoComplete="new-password"
        secureTextEntry
        textContentType="newPassword"
      />

      {formError ? (
        <AppText variant="caption" className="text-red-600">
          {formError}
        </AppText>
      ) : null}

      <Button label="Update password" loading={submitting} onPress={() => void submit()} />

      <Button
        label="Request a new link"
        variant="secondary"
        onPress={() => router.replace("/forgot-password")}
      />
    </AuthShell>
  );
}
