import "../global.css";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          // Keep in sync with the `canvas` token in tailwind.config.js.
          contentStyle: { backgroundColor: "#FAF7F2" },
        }}
      />
    </SafeAreaProvider>
  );
}
