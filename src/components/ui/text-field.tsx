import type { TextInputProps } from "react-native";
import { TextInput, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { cn } from "@/lib/cn";

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
};

/** Labelled input with room for a validation message. */
export function TextField({ label, error, className, ...props }: TextFieldProps) {
  return (
    <View className="gap-1.5">
      <AppText variant="caption" className="font-medium text-ink">
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        className={cn(
          "rounded-xl border bg-surface px-4 py-3 text-base text-ink",
          error ? "border-red-500" : "border-border",
          className,
        )}
        {...props}
      />
      {error ? (
        <AppText variant="caption" className="text-red-600">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
