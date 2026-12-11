import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Moves focus to the route heading and keeps scroll predictable:
 * new navigations start at the top, back/forward leaves scroll restoration to
 * the browser.
 */
export function RouteFocus() {
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== "POP") {
      window.scrollTo(0, 0);
    }
    const heading = document.querySelector<HTMLElement>("main h1");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  }, [location.pathname, navigationType]);

  return null;
}
