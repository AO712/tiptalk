import type { PressableProps } from "react-native";
import { Pressable } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { cn } from "@/lib/cn";

type TextButtonProps = Omit<PressableProps, "children"> & {
  label: string;
  tone?: "accent" | "muted";
};

const tones = {
  accent: "text-accent",
  muted: "text-ink-muted",
} as const;

/** A small inline action (headers, retry links) that is still a real button. */
export function TextButton({ label, tone = "accent", className, ...props }: TextButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      className={cn("py-1", className)}
      {...props}
    >
      <AppText className={cn("text-base font-semibold", tones[tone])}>{label}</AppText>
    </Pressable>
  );
}
