import { useState } from "react";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextButton } from "@/components/ui/text-button";
import { TextField } from "@/components/ui/text-field";
import { useAuth } from "@/features/auth/auth-provider";
import { authErrorMessage } from "@/features/auth/errors";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { validateSignIn, type FieldErrors, type SignInValues } from "@/features/auth/validation";

export default function SignInScreen() {
  const { signIn } = useAuth();
  const params = useLocalSearchParams<{ next?: string }>();
  // `next` comes from useRequireAuth; later phases add the routes it names.
  const next =
    typeof params.next === "string" && params.next.startsWith("/")
      ? (params.next as Href)
      : undefined;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors<SignInValues>>({});
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const found = validateSignIn({ email, password });
    setErrors(found);
    setFormError(undefined);

    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await signIn(email, password);
      router.replace(next ?? "/");
    } catch (error) {
      setFormError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to publish, like, and save tips.">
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
        autoComplete="current-password"
        secureTextEntry
        textContentType="password"
      />

      {formError ? (
        <AppText variant="caption" className="text-red-600">
          {formError}
        </AppText>
      ) : null}

      <Button label="Sign in" loading={submitting} onPress={() => void submit()} />

      <View className="items-center gap-3">
        <Pressable
          accessibilityRole="link"
          hitSlop={12}
          className="min-h-11 justify-center"
          onPress={() => router.push("/forgot-password")}
        >
          <AppText variant="caption">Forgot your password?</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          hitSlop={12}
          className="min-h-11 justify-center"
          onPress={() => router.push("/sign-up")}
        >
          <AppText variant="caption">
            New here?{" "}
            <AppText variant="caption" className="font-semibold text-accent">
              Create an account
            </AppText>
          </AppText>
        </Pressable>
      </View>

      {/* Browsing is public. A Visitor can leave this screen without an
          account and still read every Tip and Guide. */}
      <View className="items-center border-t border-border pt-4">
        <TextButton
          label="Continue as a guest"
          tone="muted"
          onPress={() => router.replace(next ?? "/")}
        />
      </View>
    </AuthShell>
  );
}
