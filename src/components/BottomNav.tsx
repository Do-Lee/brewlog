import { NavLink } from "react-router-dom";

const ITEMS = [
  { to: "/", label: "홈", end: true },
  { to: "/logs", label: "기록" },
  { to: "/timer", label: "타이머" },
  { to: "/recipes", label: "레시피" },
  { to: "/beans", label: "원두" },
] as const;

/**
 * Mobile primary navigation. The Astryx SideNav is not rendered below the
 * 768px breakpoint (DESIGN.md §4): five thumb-reachable destinations instead
 * of a drawer.
 */
export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="주요 화면">
      {ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={"end" in item ? item.end : undefined}
          className="bottom-nav__link"
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
