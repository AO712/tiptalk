import { Text, type TextProps } from "react-native";

import { cn } from "@/lib/cn";

const variants = {
  display: "text-5xl font-bold tracking-tight text-ink",
  title: "text-3xl font-bold tracking-tight text-ink",
  subtitle: "text-lg font-medium text-ink-muted",
  body: "text-base leading-7 text-ink",
  caption: "text-sm text-ink-muted",
} as const;

export type AppTextVariant = keyof typeof variants;

type AppTextProps = TextProps & {
  variant?: AppTextVariant;
};

/** Typed typography across the app. Do not hand-roll text styles in screens. */
export function AppText({ variant = "body", className, ...props }: AppTextProps) {
  return <Text className={cn(variants[variant], className)} {...props} />;
}
