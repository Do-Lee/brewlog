import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Theme } from "@astryxdesign/core/theme";

import { themes, defaultThemeSlug } from "./astryx-themes";
import App from "./App";

const rootElement = document.getElementById("app");
if (!rootElement) {
  throw new Error("Root element #app was not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <Theme theme={themes[defaultThemeSlug]}>
      <App />
    </Theme>
  </StrictMode>,
);
