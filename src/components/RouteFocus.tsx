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
    if (navigationType === "POP") return;
    window.scrollTo(0, 0);
    document.querySelector(".astryx-layout-content")?.scrollTo(0,0);
    const main = document.querySelector("main, [role=main]");
    if (!main) return;
    function focusTitle() {
      const heading = main?.querySelector<HTMLElement>('h1, [role="heading"][aria-level="1"]');
      if (!heading) return false;
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
      return true;
    }
    if (focusTitle()) return;
    const observer = new MutationObserver(() => {
      if (focusTitle()) observer.disconnect();
    });
    observer.observe(main, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [location.pathname, navigationType]);

  return null;
}
