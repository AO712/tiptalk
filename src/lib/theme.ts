/**
 * Native props (navigator colours, lucide icons) cannot take NativeWind
 * classes, so these hex values mirror the tokens in `tailwind.config.js`.
 * Keep the two files in step; `src/lib/a11y/__tests__/contrast-test.ts` fails
 * if they drift.
 */
export const themeColors = {
  canvas: "#FAF7F2",
  surface: "#FFFFFF",
  ink: "#141414",
  inkMuted: "#5C5752",
  accent: "#C2410C",
  border: "#E7DFD6",
} as const;
