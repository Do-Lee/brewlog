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
                  : pathname.startsWith(item.path)
              }
            />
          ))}
        </SideNavSection>
      ))}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LinkProvider component={AppLink}>
        <AppShell
          topNav={
            <div className="mobile-topbar">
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
            </div>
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
          <RouteFocus />
          <Layout contentWidth={640}>
            <Routes>
              {appRoutes.map((route) => (
                <Route
                  key={route.path}
                  path={route.path}
                  element={route.element}
                />
              ))}
            </Routes>
            <div className="mobile-nav-spacer" aria-hidden="true" />
          </Layout>
          <BottomNav />
        </AppShell>
      </LinkProvider>
    </BrowserRouter>
  );
}
