import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";

export default function Index() {
  return (
    <Screen className="justify-center">
      <View className="mb-6 h-1.5 w-12 rounded-full bg-accent" />
      <AppText variant="display">Tip Talk</AppText>
      <AppText variant="subtitle" className="mt-3">
        Small tips. Big difference.
      </AppText>
      <AppText variant="caption" className="mt-10">
        Foundation build. Product features land next.
      </AppText>
    </Screen>
  );
}
