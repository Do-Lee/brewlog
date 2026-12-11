import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";

/**
 * BrewLog theme: warm paper neutrals with one olive accent.
 * Extends the Neutral package theme instead of forking it (no `theme eject`).
 * Built for production later with `astryx theme build src/theme/brewlog-theme.ts`.
 */
export const brewlogTheme = defineTheme({
  name: "brewlog",
  extends: neutralTheme,
  color: {
    accent: "#4a5a3a",
    neutralStyle: "warm",
    contrast: "standard",
  },
  typography: {
    scale: { base: 17, ratio: 1.2 },
    body: {
      family: "Figtree",
      fallbacks:
        '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif',
    },
    heading: { weight: "bold", weights: { 1: "bold", 2: "bold" } },
  },
  tokens: {
    "--color-background-body": ["#faf8f5", "#171310"],
    "--color-background-surface": ["#fffdfa", "#201b17"],
    "--focus-outline-color": "var(--color-accent)",
  },
});
