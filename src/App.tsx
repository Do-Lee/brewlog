import { ScreenBoundary } from "./components/ScreenBoundary";
import { Suspense, useEffect } from "react";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Layout } from "@astryxdesign/core/Layout";
import { LinkProvider } from "@astryxdesign/core/Link";
import { TopNav } from "@astryxdesign/core/TopNav";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { AppLink } from "./components/AppLink";
import { BottomNav } from "./components/BottomNav";
import { RouteFocus } from "./components/RouteFocus";
import { t } from "./i18n";
import { appRoutes, navSections } from "./routes";

function NavSections() {
  const { pathname } = useLocation();

  return (
    <>
      {navSections.map((section) => (
        <SideNavSection key={section.title} title={t(section.title)}>
          {section.items.map((item) => (
            <SideNavItem
              key={item.path}
              href={item.path}
              label={t(item.label)}
              isSelected={
                item.path === "/"
                  ? pathname === "/"
                  : item.path === "/my"
                    ? pathname.startsWith("/equipment") || pathname === "/my" || pathname === "/settings/water-brands"
                    : item.path === "/settings"
                      ? pathname.startsWith("/settings") && pathname !== "/settings/water-brands"
                      : pathname.startsWith(item.path) || (item.path === "/brew" && pathname === "/timer")
              }
            />
          ))}
        </SideNavSection>
      ))}
    </>
  );
}

export default function App() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    const update = () => {
      const inset = window.innerHeight - viewport.height - viewport.offsetTop;
      const editing = document.activeElement?.matches("input:not([type=range]):not([type=checkbox]), textarea");
      if (editing && viewport.scale === 1 && window.innerHeight - viewport.height > 100) {
        root.style.setProperty("--keyboard-inset", Math.max(0, inset) + "px");
        root.toggleAttribute("data-keyboard", true);
      } else {
        root.removeAttribute("data-keyboard");
        root.style.removeProperty("--keyboard-inset");
      }
    };
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    document.addEventListener("focusin", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      document.removeEventListener("focusin", update);
    };
  }, []);
  return (
    <BrowserRouter>
      <LinkProvider component={AppLink}>
        <AppShell
          topNav={
            <VStack className="mobile-topbar">
              <TopNav
                heading={
                  <Link className="mobile-topbar__brand" to="/">
                    BrewLog
                  </Link>
                }
                endContent={
                  <Link
                    className="mobile-topbar__action"
                    to="/settings"
                    aria-label={t("nav.settings")}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
                      <circle cx="16" cy="7" r="2" />
                      <circle cx="10" cy="17" r="2" />
                    </svg>
                  </Link>
                }
              />
            </VStack>
          }
          sideNav={
            <SideNav
              header={<SideNavHeading heading="BrewLog" headingHref="/" />}
            >
              <NavSections />
            </SideNav>
          }
          mobileNav={false}
        >
          <Layout contentWidth={560}>
            <section className="brew-screen">
            <ScreenBoundary>
              <Suspense fallback={<Text aria-live="polite">{t("common.loading")}</Text>}>
                <RouteFocus />
                <Routes>
                  {appRoutes.map((route) => (
                    <Route
                      key={route.path}
                      path={route.path}
                      element={route.element}
                    />
                  ))}
                </Routes>
              </Suspense>
            </ScreenBoundary>
            </section>
            <VStack className="mobile-nav-spacer" aria-hidden="true" />
          </Layout>
          <BottomNav />
        </AppShell>
      </LinkProvider>
    </BrowserRouter>
  );
}
