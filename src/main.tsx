import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
// Self-hosted variable font (no CDN): the theme names "Figtree Variable".
import "@fontsource-variable/figtree";
import "./global.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Theme } from "@astryxdesign/core/theme";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import koKR from "@astryxdesign/core/locales/ko-KR.generated.js";

// Base theme stylesheet and fonts from the generated module.
// The active look comes from the built BrewLog theme (Neutral extended, olive accent).
import "./astryx-themes";
import { brewlogTheme } from "./theme/brewlog";
import "./theme/brewlog.css";
import { getLocale, setLocale } from "./i18n";
import App from "./App";

setLocale(getLocale());

const rootElement = document.getElementById("app");
if (!rootElement) {
  throw new Error("Root element #app was not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <Theme theme={brewlogTheme} mode="system">
      <InternationalizationProvider locale="ko-KR" messages={{ "ko-KR": koKR }}>
        <App />
      </InternationalizationProvider>
    </Theme>
  </StrictMode>,
);
