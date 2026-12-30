import { count, currentLang, translate, type Lang } from "@/i18n";
import { NAME_MAX } from "./config";

/** A score someone else has set for you, carried entirely in the link. */
export interface Challenge {
  score: number;
  /** Empty when the sender did not leave a name. */
  name: string;
}

export type Verdict = "won" | "tied" | "lost";

/** Strips control characters and angle brackets, collapses spaces, limits length. */
export function cleanName(raw: string): string {
  const tidy = raw
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(tidy).slice(0, NAME_MAX).join("").trim();
}

/**
 * Reads `?challenge=156&name=Pravin`. Anything malformed is ignored.
 * The link carries no language: the recipient always sees their own.
 */
export function readChallenge(search: string, keptName = ""): Challenge | null {
  const params = new URLSearchParams(search);
  const raw = params.get("challenge")?.trim() ?? "";
  if (!/^\d{1,6}$/.test(raw)) return null;
  return {
    score: Math.min(Number(raw), 9999),
    name: cleanName(params.get("name") ?? keptName),
  };
}

/**
 * Analytics records the page address, so the sender's name is moved out of it
 * first. history.state survives a reload, so the name is not lost.
 */
export function hideChallengerName(): void {
  const url = new URL(window.location.href);
  const name = url.searchParams.get("name");
  if (name === null) return;
  url.searchParams.delete("name");
  window.history.replaceState({ ...window.history.state, challenger: name }, "", url);
}

/** The challenge this page was opened with, if any. */
export function currentChallenge(): Challenge | null {
  const kept: unknown = window.history.state?.challenger;
  return readChallenge(window.location.search, typeof kept === "string" ? kept : "");
}

/** Which button made the link. Analytics reads it back as `ref`. */
export type ShareChannel = "wa" | "copy" | "share";

/** The public address of the game. Every shared link and score card uses it, whatever host the page is opened on. */
export const SHARE_ORIGIN = "https://bookcricket.guessme.co/";

export function challengeUrl(score: number, name: string, channel?: ShareChannel): string {
  const url = new URL(SHARE_ORIGIN);
  url.searchParams.set("challenge", String(score));
  const tidy = cleanName(name);
  if (tidy) url.searchParams.set("name", tidy);
  if (channel) url.searchParams.set("ref", channel);
  return url.toString();
}

export function challengerName(challenge: Challenge, lang: Lang = currentLang()): string {
  return challenge.name || translate("share.friend", undefined, lang);
}

export function verdictFor(score: number, challenge: Challenge): Verdict {
  if (score > challenge.score) return "won";
  return score === challenge.score ? "tied" : "lost";
}

/** The line under the score once a challenge has been played. */
export function verdictLine(score: number, challenge: Challenge, lang: Lang = currentLang()): string {
  const name = challengerName(challenge, lang);
  const gap = Math.abs(score - challenge.score);
  switch (verdictFor(score, challenge)) {
    case "won":
      return translate("verdict.won", { name, runs: count("run", gap, lang) }, lang);
    case "tied":
      return translate("verdict.tied", { name }, lang);
    case "lost":
      return translate("verdict.lost", { name, runs: count("run", gap + 1, lang) }, lang);
  }
}

/** The message a player sends, written in the language they are playing in. */
export function shareMessage(score: number, url: string, challenge: Challenge | null, lang: Lang = currentLang()): string {
  const runs = count("run", score, lang);
  const beaten = challenge && verdictFor(score, challenge) === "won" ? challenge : null;
  if (beaten) {
    const name = beaten.name || translate("share.you", undefined, lang);
    return translate("share.messageBeat", { runs, name, url }, lang);
  }
  return translate("share.message", { runs, url }, lang);
}
