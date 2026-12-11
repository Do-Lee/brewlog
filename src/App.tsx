import { AppShell } from "@astryxdesign/core/AppShell";
import { Layout } from "@astryxdesign/core/Layout";
import { LinkProvider } from "@astryxdesign/core/Link";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { useMediaQuery } from "@astryxdesign/core/hooks";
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

function AppNav() {
  const { pathname } = useLocation();

  return (
    <SideNav header={<SideNavHeading heading="BrewLog" headingHref="/" />}>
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
    </SideNav>
  );
}

function MobileHeader() {
  return (
    <header className="mobile-header">
      <Link to="/" className="mobile-header__brand">
        BrewLog
      </Link>
      <Link to="/settings" className="mobile-header__action">
        설정
      </Link>
    </header>
  );
}

export default function App() {
  const isMobile = useMediaQuery("(max-width: 767px)");

  return (
    <BrowserRouter>
      <LinkProvider component={AppLink}>
        <AppShell sideNav={isMobile ? undefined : <AppNav />}>
          {isMobile ? <MobileHeader /> : null}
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
          </Layout>
          {isMobile ? <BottomNav /> : null}
        </AppShell>
      </LinkProvider>
    </BrowserRouter>
  );
}
