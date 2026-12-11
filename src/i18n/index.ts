export type Locale = "ko" | "en";

const messages = {
  ko: {
    "nav.brew": "브루",
    "nav.library": "라이브러리",
    "nav.more": "더 보기",
    "nav.home": "홈",
    "nav.logs": "기록",
    "nav.timer": "타이머",
    "nav.beans": "원두",
    "nav.recipes": "레시피",
    "nav.equipment": "장비",
    "nav.stats": "통계",
    "nav.settings": "설정",
  },
  en: {
    "nav.brew": "Brew",
    "nav.library": "Library",
    "nav.more": "More",
    "nav.home": "Home",
    "nav.logs": "Logs",
    "nav.timer": "Timer",
    "nav.beans": "Beans",
    "nav.recipes": "Recipes",
    "nav.equipment": "Equipment",
    "nav.stats": "Stats",
    "nav.settings": "Settings",
  },
} satisfies Record<Locale, Record<string, string>>;

export type MessageKey = keyof (typeof messages)["ko"];

// Korean is the product language (DESIGN.md D3 in phase-04b): the UI copy is
// Korean-first, so the prestigious default is ko regardless of browser locale.
// English arrives only when a wired language setting exists (D2).
let locale: Locale = "ko";
document.documentElement.lang = locale;

export function getLocale(): Locale {
  return locale;
}

export function setLocale(next: Locale): void {
  locale = next;
  document.documentElement.lang = next;
}

export function t(key: MessageKey): string {
  return messages[locale][key] ?? key;
}
