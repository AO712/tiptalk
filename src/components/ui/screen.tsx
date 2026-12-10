import type { PropsWithChildren } from "react";
import { View, type ViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { cn } from "@/lib/cn";

type ScreenProps = ViewProps & PropsWithChildren;

/**
 * Full-screen canvas with safe-area padding and the warm background token.
 * Screens compose this; route files stay thin.
 */
export function Screen({ className, children, style, ...props }: ScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      {...props}
      className={cn("flex-1 bg-canvas px-6", className)}
      style={[{ paddingTop: insets.top, paddingBottom: insets.bottom }, style]}
    >
      {children}
    </View>
  );
}
