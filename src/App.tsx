import { AppShell } from "@astryxdesign/core/AppShell";
import { Layout } from "@astryxdesign/core/Layout";
import { LinkProvider } from "@astryxdesign/core/Link";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";

import { AppLink } from "./components/AppLink";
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
          sideNav={
            <SideNav
              header={<SideNavHeading heading="BrewLog" headingHref="/" />}
            >
              <NavSections />
            </SideNav>
          }
          mobileNav={{ hasToggle: true, content: <NavSections /> }}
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
          </Layout>
        </AppShell>
      </LinkProvider>
    </BrowserRouter>
  );
}
