/**
 * Bridge to the shared DT_Campaign analytics SDK. The SDK itself is
 * public/shared/analytics.js, loaded by index.html from /shared/analytics.js.
 *
 * The SDK records page_view and session_end on its own. Every call here is
 * guarded, so the game plays exactly the same if the file is missing.
 */
import { chosenLang } from "@/i18n";

/** The campaign_id must be active in the Campaign Registry sheet, or events are rejected. */
export const CAMPAIGN = {
  campaignId: "book_cricket_1.0",
  campaignName: "Book Cricket",
  endpoint:
    "https://script.google.com/macros/s/AKfycby8oOjJaAZGGoGRmsrCf3X3fybLLWpnmhwflY8O9JGGuDDbtuHqQA-U7maxDgEFyjuO/exec",
};

export type GameEvent =
  | "language_selected"
  | "language_changed"
  | "challenge_opened"
  | "challenge_dropped"
  | "challenge_result"
  | "game_start"
  | "game_over"
  | "game_abandoned"
  | "share_opened"
  | "share_sent";

type Props = Record<string, string | number | boolean | null>;

interface DTCampaignSDK {
  init: (config: typeof CAMPAIGN) => void;
  track: (event: string, props?: Props) => void;
  observeSection: (element: Element, sectionId: string, threshold?: number) => void;
  setConsent: (allowed: boolean) => void;
}

declare global {
  interface Window {
    DTCampaign?: DTCampaignSDK;
  }
}

/** A broken or missing tracker must never interrupt a game. */
function withSdk(run: (sdk: DTCampaignSDK) => void): void {
  try {
    if (typeof window !== "undefined" && typeof window.DTCampaign !== "undefined") run(window.DTCampaign);
  } catch {
    // Ignored on purpose.
  }
}

export function initAnalytics(): void {
  withSdk((sdk) => sdk.init(CAMPAIGN));
}

/**
 * The SDK merges these over its own fields, so never use one of its names
 * (ref, page_url, ui_language and so on) as a property.
 */
export function track(event: GameEvent, props: Props = {}): void {
  withSdk((sdk) => sdk.track(event, { game_language: chosenLang(), ...props }));
}

/** Sends section_view the first time the element is half on screen. */
export function observeSection(element: Element | null, sectionId: string): void {
  if (element) withSdk((sdk) => sdk.observeSection(element, sectionId));
}
