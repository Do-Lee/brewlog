import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

/**
 * Keeps a form's input in sessionStorage, so a reload (for example after the
 * session expires and the user signs in again) restores what was typed.
 * Same-tab only by design: a new tab starts clean.
 */
export function useDraft<T>(
  key: string,
  initial: T,
): [T, Dispatch<SetStateAction<T>>, () => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private mode or quota: drafts are best effort and never block the form.
    }
  }, [key, value]);

  const clear = () => {
    try {
      sessionStorage.removeItem(key);
    } catch {
      // A blocked storage API must not turn a committed save into a retry.
    }
    setValue(initial);
  };

  return [value, setValue, clear];
}
