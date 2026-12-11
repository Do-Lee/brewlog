import { NavLink } from "react-router-dom";

import { t, type MessageKey } from "../i18n";

interface Tab {
  path: string;
  label: MessageKey;
  icon: React.ReactNode;
}

const strokeProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  "aria-hidden": true,
  focusable: false,
} as const;

const TABS: Tab[] = [
  {
    path: "/",
    label: "nav.home",
    icon: (
      <svg {...strokeProps}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
      </svg>
    ),
  },
  {
    path: "/logs",
    label: "nav.logs",
    icon: (
      <svg {...strokeProps}>
        <path d="M7 3h10l-1 5H8z" />
        <path d="M8 8v9a4 4 0 0 0 8 0V8" />
        <path d="M10 12h4" />
      </svg>
    ),
  },
  {
    path: "/timer",
    label: "nav.timer",
    icon: (
      <svg {...strokeProps}>
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2.5M9 2h6" />
      </svg>
    ),
  },
  {
    path: "/recipes",
    label: "nav.recipes",
    icon: (
      <svg {...strokeProps}>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </svg>
    ),
  },
  {
    path: "/beans",
    label: "nav.beans",
    icon: (
      <svg {...strokeProps}>
        <ellipse cx="12" cy="12" rx="5.5" ry="8" transform="rotate(32 12 12)" />
        <path d="M8.5 18c2.5-3 3-7 1.5-11" />
      </svg>
    ),
  },
];

/**
 * Mobile bottom tab bar (DESIGN.md §4). Rendered only below 768px via CSS;
 * the SideNav owns navigation at wider widths. Settings stays reachable
 * through the mobile top bar, equipment through Settings > 관리.
 */
export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="주요 화면">
      {TABS.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end={tab.path === "/"}
          className="bottom-nav__link"
        >
          {tab.icon}
          {t(tab.label)}
        </NavLink>
      ))}
    </nav>
  );
}
