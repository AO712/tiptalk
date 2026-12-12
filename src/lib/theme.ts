/**
 * Native props (navigator colours, lucide icons) cannot take NativeWind
 * classes, so these hex values mirror the tokens in `tailwind.config.js`.
 * Keep the two files in step.
 */
export const themeColors = {
  surface: "#FFFFFF",
  inkMuted: "#5C5752",
  accent: "#E8590C",
  border: "#E7DFD6",
} as const;
