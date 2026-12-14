import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "theme", test: /(?:@astryxdesign\/(?:core\/dist\/theme|theme-stone)|src\/theme)\// },
            { name: "react", test: /node_modules\/(?:react|react-dom|scheduler|react-router|react-router-dom)\// },
            { name: "motion", test: /@astryxdesign\/core\/dist\/(?:motion|gestures|Layer)\// },
          ],
        },
      },
    },
  },
  server: {
    host: true,
  },
});
