import type { PropsWithChildren, ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";

type AuthShellProps = PropsWithChildren<{
  title: string;
  subtitle: string;
  footer?: ReactNode;
}>;

/**
 * Shared frame for every auth screen: warm canvas, keyboard-safe scrolling,
 * and the same title rhythm. Screens supply fields and actions only.
 */
export function AuthShell({ title, subtitle, footer, children }: AuthShellProps) {
  return (
    <Screen className="px-0">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow justify-center gap-6 px-6 py-10"
        >
          <View className="gap-2">
            <View className="mb-2 h-1.5 w-12 rounded-full bg-accent" />
            <AppText variant="title">{title}</AppText>
            <AppText variant="subtitle">{subtitle}</AppText>
          </View>

          <View className="gap-4">{children}</View>

          {footer ? <View className="items-center gap-3">{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
