const ADVANCED_KEY = "brewlog.showAdvancedParameters";

/**
 * Client-only preference (AGENTS.md: localStorage is for ephemeral settings,
 * never brew records). Advanced form fields appear only when the user opts in.
 */
export function getShowAdvancedParameters(): boolean {
  try {
    return localStorage.getItem(ADVANCED_KEY) === "1";
  } catch {
    return false;
  }
}

export function setShowAdvancedParameters(value: boolean): void {
  try {
    localStorage.setItem(ADVANCED_KEY, value ? "1" : "0");
  } catch {
    // Private mode or quota: keep the default, never block the screen.
  }
}

export function readLocale() {
  try {
    return localStorage.getItem("brewlog.locale") === "en" ? "en" as const : "ko" as const;
  } catch {
    return "ko" as const;
  }
}

export function writeLocale(locale: "ko" | "en") {
  try {
    localStorage.setItem("brewlog.locale", locale);
  } catch {
    // In private browsing the in-memory selection still works.
  }
}

export type BrewPreferences = { favorites: string[]; grinder: string; water: string };
const preferenceKey = "brewlog.brewPreferences";

export function brewPreferences(): BrewPreferences {
  try {
    const value = JSON.parse(localStorage.getItem(preferenceKey) ?? "{}");
    return {
      favorites: Array.isArray(value.favorites) ? value.favorites.filter((id: unknown) => typeof id === "string") : [],
      grinder: typeof value.grinder === "string" ? value.grinder : "",
      water: typeof value.water === "string" ? value.water : "",
    };
  } catch {
    return { favorites: [], grinder: "", water: "" };
  }
}

export function saveBrewPreferences(change: Partial<BrewPreferences>) {
  try {
    const next = { ...brewPreferences(), ...change };
    localStorage.setItem(preferenceKey, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}
