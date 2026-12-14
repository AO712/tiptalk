import { useEffect, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextButton } from "@/components/ui/text-button";
import { TextField } from "@/components/ui/text-field";
import type { Category } from "@/features/categories/types";
import type { TipKind } from "@/features/tips/types";
import { cn } from "@/lib/cn";
import { measureAsync } from "@/lib/monitoring/performance";

import {
  editorSchema,
  emptyEditorValues,
  STEPS_MAX,
  toPayload,
  type EditorPayload,
  type EditorValues,
} from "./schema";

export type EditorInitial = {
  kind: TipKind;
  title: string;
  categoryId: string;
  body: string;
  steps: string[];
};

export type EditorFormProps = {
  mode: "create" | "edit";
  categories: Category[];
  initial?: EditorInitial;
  submitting: boolean;
  submitError?: string;
  onSubmit: (payload: EditorPayload) => void | Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
  onBack?: () => void;
};

function initialValues(initial?: EditorInitial): EditorValues {
  if (!initial) return { ...emptyEditorValues, steps: [] };

  return {
    kind: initial.kind,
    title: initial.title,
    categoryId: initial.categoryId,
    body: initial.body,
    steps: initial.steps.map((body) => ({ body })),
  };
}

/**
 * The one authoring form. It owns validation and Step ordering; the screens
 * own the mutation, navigation, and the dirty-form guard.
 */
export function EditorForm({
  mode,
  categories,
  initial,
  submitting,
  submitError,
  onSubmit,
  onDirtyChange,
  onBack,
}: EditorFormProps) {
  const defaultValues = useMemo(() => initialValues(initial), [initial]);
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isDirty, isSubmitted },
  } = useForm<EditorValues>({
    resolver: zodResolver(editorSchema),
    defaultValues,
    mode: "onBlur",
  });

  const kind = useWatch({ control, name: "kind" });
  const { fields, append, remove, move } = useFieldArray({ control, name: "steps" });
  const hasErrors = Object.keys(errors).length > 0;
  const stepsRoot = (errors.steps as unknown as { root?: { message?: string } } | undefined)?.root;
  const submittingLabel = mode === "create" ? "publish" : "save";

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  function chooseKind(next: TipKind) {
    if (next === kind) return;

    setValue("kind", next, { shouldDirty: true, shouldValidate: isSubmitted });

    if (next === "guide" && fields.length === 0) append({ body: "" });
  }

  async function submit(values: EditorValues) {
    await measureAsync(mode === "create" ? "publish" : "save-changes", async () => {
      await onSubmit(toPayload(values));
    });
  }

  return (
    <View className="gap-5">
      <View className="flex-row items-center justify-between">
        {onBack ? (
          <TextButton label="Back" tone="muted" onPress={onBack} />
        ) : (
          <AppText variant="caption" className="font-semibold uppercase tracking-wide text-accent">
            New
          </AppText>
        )}

        {mode === "edit" ? (
          <AppText variant="caption">Editing a {kind === "guide" ? "Guide" : "Tip"}</AppText>
        ) : (
          <View className="flex-row gap-2">
            {(["tip", "guide"] as const).map((value) => {
              const selected = kind === value;

              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={value === "tip" ? "Tip" : "Guide"}
                  accessibilityState={{ selected }}
                  onPress={() => chooseKind(value)}
                  hitSlop={12}
                  className={cn(
                    "min-h-11 justify-center rounded-full px-4 py-1.5",
                    selected ? "bg-accent" : "border border-border bg-surface",
                  )}
                >
                  <AppText
                    className={cn("text-sm font-semibold", selected ? "text-white" : "text-ink")}
                  >
                    {value === "tip" ? "Tip" : "Guide"}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <Controller
        control={control}
        name="title"
        render={({ field, fieldState }) => (
          <TextField
            label="Title"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            autoCapitalize="sentences"
          />
        )}
      />

      <Controller
        control={control}
        name="categoryId"
        render={({ field, fieldState }) => (
          <View className="gap-2">
            <AppText variant="caption" className="font-medium text-ink">
              Category
            </AppText>
            <View className="flex-row flex-wrap gap-2">
              {categories.map((category) => {
                const selected = field.value === category.id;

                return (
                  <Pressable
                    key={category.id}
                    accessibilityRole="button"
                    accessibilityLabel={category.name}
                    accessibilityState={{ selected }}
                    onPress={() => field.onChange(category.id)}
                    hitSlop={12}
                    className={cn(
                      "min-h-11 justify-center rounded-full px-4 py-2",
                      selected ? "bg-accent" : "border border-border bg-surface",
                    )}
                  >
                    <AppText
                      className={cn("text-sm font-semibold", selected ? "text-white" : "text-ink")}
                    >
                      {category.name}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
            {fieldState.error?.message ? (
              <AppText variant="caption" className="text-red-600">
                {fieldState.error.message}
              </AppText>
            ) : null}
          </View>
        )}
      />

      <Controller
        control={control}
        name="body"
        render={({ field, fieldState }) => (
          <TextField
            label="Body"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            className="min-h-32"
          />
        )}
      />

      {kind === "guide" ? (
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <AppText variant="subtitle">Steps</AppText>
            <TextButton
              label="Add step"
              disabled={fields.length >= STEPS_MAX}
              onPress={() => append({ body: "" })}
            />
          </View>

          {fields.map((field, index) => (
            <View key={field.id} className="gap-2 rounded-xl border border-border bg-surface p-3">
              <Controller
                control={control}
                name={`steps.${index}.body`}
                render={({ field: input, fieldState }) => (
                  <TextField
                    label={`Step ${index + 1}`}
                    value={input.value}
                    onChangeText={input.onChange}
                    onBlur={input.onBlur}
                    error={fieldState.error?.message}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                )}
              />

              <View className="flex-row gap-5">
                <TextButton
                  label="Up"
                  accessibilityLabel={`Move step ${index + 1} up`}
                  disabled={index === 0}
                  onPress={() => move(index, index - 1)}
                />
                <TextButton
                  label="Down"
                  accessibilityLabel={`Move step ${index + 1} down`}
                  disabled={index === fields.length - 1}
                  onPress={() => move(index, index + 1)}
                />
                <TextButton
                  label="Remove"
                  accessibilityLabel={`Remove step ${index + 1}`}
                  tone="muted"
                  onPress={() => remove(index)}
                />
              </View>
            </View>
          ))}

          {stepsRoot?.message ? (
            <AppText variant="caption" className="text-red-600">
              {stepsRoot.message}
            </AppText>
          ) : null}
        </View>
      ) : null}

      {submitError ? (
        <AppText variant="caption" className="text-red-600" accessibilityLiveRegion="polite">
          {submitError}
        </AppText>
      ) : null}

      {isSubmitted && hasErrors ? (
        <AppText variant="caption">Fix the highlighted fields to {submittingLabel}.</AppText>
      ) : null}

      <Button
        label={mode === "create" ? `Publish ${kind}` : "Save changes"}
        loading={submitting}
        onPress={() => void handleSubmit(submit)()}
      />
    </View>
  );
}
