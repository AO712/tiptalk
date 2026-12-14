import type { PressableProps } from "react-native";
import { Pressable } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { cn } from "@/lib/cn";

type ButtonProps = Omit<PressableProps, "children"> & {
  label: string;
  variant?: "primary" | "secondary" | "danger";
  loading?: boolean;
};

const variants = {
  primary: "bg-accent",
  secondary: "border border-border bg-surface",
  danger: "bg-red-600",
} as const;

const labelVariants = {
  primary: "text-white",
  secondary: "text-ink",
  danger: "text-white",
} as const;

/** The one button primitive. Screens never hand-roll pressables. */
export function Button({
  label,
  variant = "primary",
  loading = false,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(inactive), busy: loading }}
      disabled={inactive}
      hitSlop={12}
      className={cn(
        "min-h-11 items-center justify-center rounded-xl px-5 py-3.5",
        variants[variant],
        inactive && "opacity-50",
        className,
      )}
      {...props}
    >
      <AppText className={cn("text-base font-semibold", labelVariants[variant])}>
        {loading ? "Please wait…" : label}
      </AppText>
    </Pressable>
  );
}
