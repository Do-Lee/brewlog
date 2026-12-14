import { defineTheme } from "@astryxdesign/core/theme";
import { stoneTheme } from "@astryxdesign/theme-stone/built";

const layoutTokens = {
  "--rating-filled": ["#a56109", "#ffbd52"],
  "--bed-light":"#825335",
  "--bed-dark":"#321c13",
  "--bed-paper":"#efe7d6",
  "--bed-clay":"#b3ad9b",
  "--bed-guide":"#fff9eb",
  "--bed-water":"#88e9ff",
  "--brew-control": "2.75rem",
  "--radius-element": "0.5rem",
  "--brew-gutter": "clamp(1rem, calc(10vw - 1rem), 2rem)",
  "--brew-block": "clamp(1.5rem, 6vw, 2.5rem)",
  "--brew-stack": "clamp(1rem, 5vw, 1.5rem)",
  "--brew-panel": "clamp(1rem, 4.5vw, 1.5rem)",
};

/**
 * BrewLog theme: warm paper surfaces with one olive accent, on top of Stone.
 * Extends the app's default theme (Stone) instead of forking it (no `theme eject`).
 * Built for production later with `astryx theme build src/theme/brewlog-theme.ts`.
 */
export const brewlogTheme = defineTheme({
  name: "brewlog",
  extends: stoneTheme,
  color: {
    accent: "#4a5a3a",
    neutralStyle: "warm",
    contrast: "standard",
  },
  typography: {
    scale: { base: 17, ratio: 1.2 },
    body: {
      family: "Figtree Variable",
      fallbacks:
        '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif',
    },
    heading: { weight: "bold", weights: { 1: "bold", 2: "bold" } },
  },
  tokens: {
    ...layoutTokens,
    "--color-background-body": ["#faf8f5", "#171310"],
    "--color-background-surface": ["#fffdfa", "#201b17"],
    "--focus-outline-color": "var(--color-accent)",
  },
});
