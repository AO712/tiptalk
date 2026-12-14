import { useState } from "react";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useAuth } from "@/features/auth/auth-provider";
import { authErrorMessage } from "@/features/auth/errors";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { validateSignUp, type FieldErrors, type SignUpValues } from "@/features/auth/validation";

export default function SignUpScreen() {
  const { signUp } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors<SignUpValues>>({});
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState<string>();

  async function submit() {
    const found = validateSignUp({ displayName, email, password });
    setErrors(found);
    setFormError(undefined);

    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const result = await signUp({ displayName, email, password });

      if (result.needsConfirmation) {
        setConfirmationEmail(email.trim());
        return;
      }

      router.replace("/");
    } catch (error) {
      setFormError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmationEmail) {
    return (
      <AuthShell
        title="Check your inbox"
        subtitle="Confirming your email keeps Tip Talk a real community."
      >
        <AppText variant="body">
          We sent a confirmation link to {confirmationEmail}. Open it to confirm your email, then
          sign in.
        </AppText>
        <Button label="Back to sign in" onPress={() => router.replace("/sign-in")} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create an account" subtitle="Share the small things that make a day easier.">
      <TextField
        label="Display name"
        value={displayName}
        onChangeText={setDisplayName}
        error={errors.displayName}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
      />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        autoComplete="email"
        inputMode="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        autoComplete="new-password"
        secureTextEntry
        textContentType="newPassword"
      />

      {formError ? (
        <AppText variant="caption" className="text-red-600">
          {formError}
        </AppText>
      ) : null}

      <Button label="Create account" loading={submitting} onPress={() => void submit()} />

      <View className="items-center">
        <Pressable
          accessibilityRole="link"
          hitSlop={12}
          className="min-h-11 justify-center"
          onPress={() => router.push("/sign-in")}
        >
          <AppText variant="caption">
            Already a Member?{" "}
            <AppText variant="caption" className="font-semibold text-accent">
              Sign in
            </AppText>
          </AppText>
        </Pressable>
      </View>
    </AuthShell>
  );
}
