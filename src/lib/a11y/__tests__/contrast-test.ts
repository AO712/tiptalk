/// <reference types="node" />
import { themeColors } from "@/lib/theme";

import { contrastRatio, meetsAA, relativeLuminance } from "../contrast";

// The tailwind config is CommonJS and lives outside `src/`, so a typed import
// is not available; requiring it here lets this test detect drift between the
// two palette mirrors.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const tailwindConfig = require("../../../../tailwind.config") as {
  theme: {
    extend: {
      colors: {
        canvas: string;
        surface: string;
        ink: { DEFAULT: string; muted: string };
        accent: { DEFAULT: string; soft: string };
        border: string;
      };
    };
  };
};

const tw = tailwindConfig.theme.extend.colors;

/**
 * The contrast palette is read from the real sources — `src/lib/theme.ts` and
 * `tailwind.config.js` — so a token change that drops below WCAG AA fails this
 * suite instead of drifting silently. `danger` is Tailwind's built-in red-600,
 * which is not part of the Tip Talk palette and therefore not mirrored.
 */
const tokens = {
  canvas: tw.canvas,
  surface: tw.surface,
  ink: tw.ink.DEFAULT,
  inkMuted: tw.ink.muted,
  accent: tw.accent.DEFAULT,
  danger: "#DC2626",
} as const;

describe("the palette is a single source, mirrored everywhere", () => {
  test("theme.ts matches tailwind.config.js for every shared token", () => {
    expect(themeColors.canvas).toBe(tw.canvas);
    expect(themeColors.surface).toBe(tw.surface);
    expect(themeColors.ink).toBe(tw.ink.DEFAULT);
    expect(themeColors.inkMuted).toBe(tw.ink.muted);
    expect(themeColors.accent).toBe(tw.accent.DEFAULT);
  });
});

describe("contrastRatio", () => {
  test("black on white is the maximum 21:1", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
  });

  test("a colour against itself is 1:1", () => {
    expect(contrastRatio(tokens.canvas, tokens.canvas)).toBeCloseTo(1, 5);
  });

  test("is symmetric", () => {
    expect(contrastRatio(tokens.ink, tokens.canvas)).toBeCloseTo(
      contrastRatio(tokens.canvas, tokens.ink),
      5,
    );
  });

  test("relative luminance of white is 1 and of black is 0", () => {
    expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 5);
    expect(relativeLuminance("#000000")).toBeCloseTo(0, 5);
  });
});

describe("the Tip Talk palette meets WCAG AA", () => {
  test.each([
    ["ink on canvas", tokens.ink, tokens.canvas],
    ["muted ink on canvas", tokens.inkMuted, tokens.canvas],
    ["muted ink on surface", tokens.inkMuted, tokens.surface],
    ["accent text on canvas", tokens.accent, tokens.canvas],
    ["accent text on surface", tokens.accent, tokens.surface],
    ["white on accent", tokens.surface, tokens.accent],
    ["white on danger", tokens.surface, tokens.danger],
    ["danger text on canvas", tokens.danger, tokens.canvas],
  ])(`%s is at least 4.5:1`, (_name, foreground, background) => {
    expect(meetsAA(foreground, background)).toBe(true);
  });
});
