/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // Class-based dark mode keeps NativeWind's web runtime from throwing while
  // styles are injected; Tip Talk is light-only, so no `dark:` variants exist.
  darkMode: "class",
  theme: {
    extend: {
      // Type scale and spacing use Tailwind's defaults; add named sizes here
      // only when a screen needs something the defaults cannot express.
      colors: {
        canvas: "#FAF7F2",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#141414",
          muted: "#5C5752",
        },
        accent: {
          DEFAULT: "#E8590C",
          soft: "#FFE9DC",
        },
        border: "#E7DFD6",
      },
    },
  },
  plugins: [],
};
