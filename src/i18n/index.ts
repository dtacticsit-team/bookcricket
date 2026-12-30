import { useCallback, useSyncExternalStore } from "react";
import { loadSaved, save } from "@/game/storage";
import { en, type Key } from "./en";
import { ta } from "./ta";

export type Lang = "en" | "ta";
export type Vars = Record<string, string | number>;
export type { Key };

const tables: Record<Lang, Record<string, string>> = { en, ta };

/** The chosen language, or null until the player has picked one on first load. */
let chosen: Lang | null = loadSaved().lang;
const listeners = new Set<() => void>();

/** Language choices, each named in its own script so they are easy to find. */
export const LANG_OPTIONS: Array<{ lang: Lang; label: string }> = [
  { lang: "en", label: "English" },
  { lang: "ta", label: "தமிழ் (Tamil)" },
];

function reflect(lang: Lang): void {
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
  document.title = translate("app.title", undefined, lang);
}
reflect(chosen ?? "en");

/** What the player picked, or null before the first choice. */
export function chosenLang(): Lang | null {
  return chosen;
}

export function currentLang(): Lang {
  return chosen ?? "en";
}

/** Changes the language everywhere at once. Game state is not touched. */
export function setLang(lang: Lang): void {
  if (lang === chosen) return;
  chosen = lang;
  save({ lang });
  reflect(lang);
  listeners.forEach((listener) => listener());
}

/** Looks up a string. Falls back to English, then to the key itself. */
export function translate(key: Key | string, vars?: Vars, lang: Lang = currentLang()): string {
  const text = tables[lang][key] ?? en[key as Key] ?? key;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

/** "1 run", "6 runs", "1 பந்து", "12 பந்துகள்". */
export function count(noun: "run" | "ball", n: number, lang: Lang = currentLang()): string {
  return `${n} ${translate(`unit.${noun}_${n === 1 ? "one" : "other"}`, undefined, lang)}`;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The chosen language, or null before the first choice. */
export function useChosenLang(): Lang | null {
  return useSyncExternalStore(subscribe, () => chosen, () => chosen);
}

/** The language in use. Components using it re-render when it changes. */
export function useLang(): Lang {
  return useChosenLang() ?? "en";
}

/** A translator bound to the current language. */
export function useT(): (key: Key | string, vars?: Vars) => string {
  const lang = useLang();
  return useCallback((key: Key | string, vars?: Vars) => translate(key, vars, lang), [lang]);
}

export function formatDate(date: Date = new Date(), lang: Lang = currentLang()): string {
  // Tamil month names are long, so the compact numeric date keeps the report header on one line.
  if (lang === "ta") return date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
