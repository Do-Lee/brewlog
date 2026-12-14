import {useEffect,useRef} from "react"
import { useLinkComponent } from "@astryxdesign/core/Link";
import { useLocation } from "react-router-dom";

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
    path: "/brew",
    label: "nav.recipes",
    icon: (
      <svg {...strokeProps}>
        <path d="M3 5h18l-7 11h-4L3 5ZM5 20h14M7 10h10" />
      </svg>
    ),
  },
  {
    path: "/logs",
    label: "journal.title",
    icon: (
      <svg {...strokeProps}>
        <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
      </svg>
    ),
  },
  {
    path: "/beans",
    label: "nav.beans",
    icon: (
      <svg {...strokeProps}>
        <ellipse cx="12" cy="12" rx="7" ry="10" transform="rotate(40 12 12)" />
        <path d="M18 4c-9 2-3 14-12 16" />
      </svg>
    ),
  },
  {
    path: "/my",
    label: "nav.my",
    icon: (
      <svg {...strokeProps}>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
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
 const Link = useLinkComponent();
 const {pathname} = useLocation()
 const current = /^\/(equipment|settings\/water-brands)(\/|$)/.test(pathname)
   ? "/my"
   : /^\/(recipes|timer)(\/|$)/.test(pathname)
     ? "/brew"
     : "/" + pathname.split("/")[1]
 const nav=useRef<HTMLElement>(null)
 useEffect(()=>{
 const el=nav.current
 const root=document.getElementById("app")
 if(!el||!root)return
 const observer=new ResizeObserver(()=>root.style.setProperty("--tab-space",el.getBoundingClientRect().height+"px"))
 observer.observe(el)
 return ()=>observer.disconnect()
 },[])
  return (
    <nav ref={nav} className="bottom-nav" aria-label={t("controls.main-navigation")}>
      {TABS.map((tab) => (
        <Link
          key={tab.path}
          href={tab.path}
          aria-current={current === tab.path ? "page" : undefined}
          className="bottom-nav__link"
        >
          {tab.icon}
          {t(tab.label)}
        </Link>
      ))}
    </nav>
  );
}
