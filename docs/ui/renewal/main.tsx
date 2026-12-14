import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
// Self-hosted variable font (no CDN): the theme names "Figtree Variable".
import "@fontsource-variable/figtree";
import "../../../src/global.css";

import { StrictMode, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { Theme } from "@astryxdesign/core/theme";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import koKR from "@astryxdesign/core/locales/ko-KR.generated.js";

// Base theme stylesheet and fonts from the generated module.
// The active look comes from the built BrewLog theme (Stone extended, olive accent).
import "../../../src/astryx-themes";
import { brewlogTheme } from "../../../src/theme/brewlog";
import "../../../src/theme/brewlog.css";
import { getLocale, localeTag, subscribeLocale } from "../../../src/i18n";
import App from "./App";

document.documentElement.lang = getLocale();

function LocalizedApp() {
  useSyncExternalStore(subscribeLocale, getLocale);
  return (
    <InternationalizationProvider
      locale={localeTag()}
      messages={{ "ko-KR": koKR }}
    >
      <App />
    </InternationalizationProvider>
  );
}

const rootElement = document.getElementById("app");
if (!rootElement) {
  throw new Error("Root element #app was not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <Theme theme={brewlogTheme} mode="system">
      <LocalizedApp />
    </Theme>
  </StrictMode>,
);
