import { Pressable, ScrollView } from "react-native";

import { AppText } from "@/components/ui/app-text";
import type { Category } from "@/features/categories/types";
import { cn } from "@/lib/cn";

type CategoryFilterProps = {
  categories: Category[];
  /** `null` means All. */
  value: string | null;
  onSelect: (categoryId: string | null) => void;
};

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={12}
      className={cn(
        "min-h-11 justify-center rounded-full px-4 py-2",
        selected ? "bg-accent" : "border border-border bg-surface",
      )}
    >
      <AppText className={cn("text-sm font-semibold", selected ? "text-white" : "text-ink")}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** All + the eight fixed Categories, horizontally scrollable. */
export function CategoryFilter({ categories, value, onSelect }: CategoryFilterProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // The web ScrollView base style is `flexGrow: 1, flexBasis: 0`, which
      // would stretch this row to half the screen; size it to its chips.
      className="grow-0 basis-auto"
      contentContainerClassName="gap-2 py-3"
    >
      <Chip label="All" selected={value === null} onPress={() => onSelect(null)} />
      {categories.map((category) => (
        <Chip
          key={category.id}
          label={category.name}
          selected={value === category.id}
          onPress={() => onSelect(category.id)}
        />
      ))}
    </ScrollView>
  );
}
