import { useState } from "react";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { requestPasswordReset } from "@/features/auth/api";
import { authErrorMessage } from "@/features/auth/errors";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { validateEmail } from "@/features/auth/validation";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit() {
    const found = validateEmail(email);
    setError(found);
    setFormError(undefined);

    if (found) return;

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (cause) {
      setFormError(authErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <AuthShell title="Check your inbox" subtitle="We only send a link when an account exists.">
        <AppText variant="body">
          If {email.trim()} has an account, a reset link is on its way. Open it on this device to
          choose a new password.
        </AppText>
        <Button label="Back to sign in" onPress={() => router.replace("/sign-in")} />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email you signed up with and we will send a reset link."
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={error}
        autoCapitalize="none"
        autoComplete="email"
        inputMode="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />

      {formError ? (
        <AppText variant="caption" className="text-red-600">
          {formError}
        </AppText>
      ) : null}

      <Button label="Send reset link" loading={submitting} onPress={() => void submit()} />

      <View className="items-center">
        <Pressable
          accessibilityRole="link"
          hitSlop={12}
          className="min-h-11 justify-center"
          onPress={() => router.push("/sign-in")}
        >
          <AppText variant="caption">Back to sign in</AppText>
        </Pressable>
      </View>
    </AuthShell>
  );
}
