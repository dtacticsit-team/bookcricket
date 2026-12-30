import { Check } from "lucide-react";
import { useState } from "react";
import type { Lang } from "@/i18n";
import { cn } from "@/utils/cn";

/**
 * Shown on the very first visit, before anything else. It is bilingual by
 * design, since the player has not chosen a language yet. Nothing behind it
 * is rendered until a choice is made.
 */
const CHOICES: Array<{ lang: Lang; big: string; small: string; lead: string }> = [
  { lang: "en", big: "English", small: "English", lead: "Read in English" },
  { lang: "ta", big: "தமிழ்", small: "Tamil", lead: "தமிழில் படியுங்கள்" },
];

export function LanguageGate({ onChoose }: { onChoose: (lang: Lang) => void }) {
  const [picked, setPicked] = useState<Lang | null>(null);

  const action = picked === "ta" ? "தொடரவும்" : "Continue";

  return (
    <main className="gate-backdrop fixed inset-0 z-30 grid grid-cols-[minmax(0,1fr)] place-items-center overflow-y-auto px-5 py-8">
      <section className="gate-card relative mx-auto w-full min-w-0 max-w-[30rem] rounded-[6px] px-6 pb-7 pt-6 text-center text-ink sm:px-9 sm:pb-9 sm:pt-8">
        <div className="gate-book mx-auto mb-5 h-[88px] w-[70px]" aria-hidden="true">
          <div className="gate-page" />
          <div className="gate-cover">
            <span>BOOK</span>
            <span>CRICKET</span>
          </div>
        </div>

        <h1 className="font-display text-[1.75rem] font-extrabold leading-[1.05] text-cloth sm:text-[2rem]">
          Choose Your Language
        </h1>
        <p className="mt-1.5 font-display text-[1.25rem] font-bold leading-snug text-cloth/90 sm:text-[1.375rem]">
          உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்
        </p>

        <div role="radiogroup" aria-label="Language · மொழி" className="mt-6 grid grid-cols-2 gap-3">
          {CHOICES.map((choice, index) => {
            const on = picked === choice.lang;
            return (
              <button
                key={choice.lang}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPicked(choice.lang)}
                className={cn("gate-option", on && "is-picked")}
                style={{ animationDelay: `${260 + index * 110}ms` }}
              >
                <span className="gate-check" aria-hidden="true">
                  <Check size={15} strokeWidth={3} />
                </span>
                <span className="gate-big">{choice.big}</span>
                <span className="gate-small">{choice.small}</span>
                <span className="gate-lead">{choice.lead}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!picked}
          onClick={() => picked && onChoose(picked)}
          className="btn-ball mt-6 w-full whitespace-normal py-3 text-center disabled:cursor-not-allowed disabled:opacity-45 disabled:filter-none"
        >
          {picked ? action : "Select a language · மொழியைத் தேர்ந்தெடுக்கவும்"}
        </button>

        <p className="mt-4 text-[0.8125rem] leading-snug text-ink-soft">
          You can change this anytime in Settings · இதை எந்த நேரத்திலும் அமைப்புகளில் மாற்றலாம்
        </p>
      </section>
    </main>
  );
}
