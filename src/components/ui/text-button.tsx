import type { PressableProps } from "react-native";
import { Pressable } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { cn } from "@/lib/cn";

type TextButtonProps = Omit<PressableProps, "children"> & {
  label: string;
  tone?: "accent" | "muted" | "danger";
};

const tones = {
  accent: "text-accent",
  muted: "text-ink-muted",
  danger: "text-red-600",
} as const;

/** A small inline action (headers, retry links) that is still a real button. */
export function TextButton({
  label,
  tone = "accent",
  className,
  disabled,
  accessibilityLabel,
  ...props
}: TextButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      hitSlop={12}
      className={cn("min-h-11 justify-center py-1", disabled && "opacity-40", className)}
    >
      <AppText className={cn("text-base font-semibold", tones[tone])}>{label}</AppText>
    </Pressable>
  );
}
