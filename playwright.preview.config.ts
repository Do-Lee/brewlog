import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

const url = "http://127.0.0.1:4174";

export default defineConfig(base, {
  outputDir: "test-results/preview-build",
  testDir: "./tests/preview",
  use: { baseURL: url },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4174 --strictPort",
    url,
    reuseExistingServer: false,
  },
});
