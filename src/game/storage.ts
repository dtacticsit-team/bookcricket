import type { Lang } from "@/i18n";

const KEY = "book-cricket/v1";

export interface Saved {
  best: number;
  games: number;
  name: string;
  muted: boolean;
  /** Null until the player has chosen a language. */
  lang: Lang | null;
}

const EMPTY: Saved = { best: 0, games: 0, name: "", muted: false, lang: null };

/** Kept in memory too, so the game still works when storage is blocked. */
let current: Saved | null = null;

function wholeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

export function loadSaved(): Saved {
  if (current) return current;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Partial<Saved>;
    current = {
      best: wholeNumber(parsed.best),
      games: wholeNumber(parsed.games),
      name: typeof parsed.name === "string" ? parsed.name : "",
      muted: parsed.muted === true,
      lang: parsed.lang === "en" || parsed.lang === "ta" ? parsed.lang : null,
    };
  } catch {
    current = { ...EMPTY };
  }
  return current;
}

export function save(patch: Partial<Saved>): Saved {
  current = { ...loadSaved(), ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private mode or full storage. The in-memory copy still serves this visit.
  }
  return current;
}
