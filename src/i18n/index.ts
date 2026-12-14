import ko from "./ko.json";
import en from "./en.json";
import { readLocale, writeLocale } from "../services/preferences";

export type Locale = "ko" | "en";
export type MessageKey = keyof typeof ko;
const messages: Record<Locale, Record<MessageKey, string>> = { ko, en };
const listeners = new Set<() => void>();
let locale: Locale = readLocale();

export const getLocale = () => locale;
export const localeTag = () => locale === "ko" ? "ko-KR" : "en-US";

export function subscribeLocale(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function setLocale(next: Locale) {
  locale = next;
  document.documentElement.lang = next;
  writeLocale(next);
  for (const notify of listeners) notify();
}

export function translate(language: Locale, key: MessageKey, ...args: unknown[]): string {
  return messages[language][key].replace(/\{(\d+)\}/g, (_, index) => String(args[Number(index)]));
}

export function t(key: MessageKey, ...args: unknown[]) {
  return translate(locale, key, ...args);
}
