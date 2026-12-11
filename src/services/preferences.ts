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
