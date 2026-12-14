import { Component, type ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/VStack";
import { useLocation } from "react-router-dom";
import { t } from "../i18n";

// A missing lazy chunk must leave navigation and already-loaded local tools usable.
class ScreenError extends Component<{ children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <VStack gap={2}>
        <Heading level={1}>{t("nav.loadError")}</Heading>
        <Button label={t("nav.reload")} onClick={() => window.location.reload()} />
      </VStack>
    );
  }
}

export function ScreenBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <ScreenError key={pathname}>{children}</ScreenError>;
}
