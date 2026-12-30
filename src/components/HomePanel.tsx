import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { challengerName, type Challenge } from "@/game/challenge";
import { openingAt, runsFor } from "@/game/rules";
import { count, useT } from "@/i18n";
import { observeSection } from "@/lib/analytics";
import { Pencil } from "./props";
import { Plates } from "./Scoreboard";

interface HomePanelProps {
  best: number;
  challenge: Challenge | null;
  onStart: () => void;
  onDropChallenge: () => void;
}

/** Marks where the score goes, so it can be set in its own, bigger style. */
const SCORE_MARK = "\u0001";

/** Scored by the same rule as the game, so the examples can never disagree with it. */
const EXAMPLES = [148, 214, 260].map(openingAt);

export function HomePanel({ best, challenge, onStart, onDropChallenge }: HomePanelProps) {
  const t = useT();
  const howTo = useRef<HTMLElement>(null);
  useEffect(() => observeSection(howTo.current, "how_to_play"), []);
  const headline = "text-balance font-display text-[clamp(1.25rem,5.9vw,1.5rem)] font-bold leading-[1.1] text-paper [text-shadow:0_2px_6px_rgba(20,8,2,0.75)] min-[900px]:text-[clamp(2rem,3.05vw,2.875rem)] short:text-[1.625rem] tablet:text-[2.375rem]";

  const [before, after] = challenge
    ? t("home.challenge", { name: challengerName(challenge), score: SCORE_MARK }).split(SCORE_MARK)
    : [];

  return (
    <div className="area-side relative flex min-w-0 flex-col justify-start pb-6 pt-1 text-center min-[900px]:justify-center min-[900px]:pb-2 min-[900px]:text-left short:justify-start short:text-left tablet:mx-auto tablet:w-[560px]">
      {challenge ? (
        <h2 className={headline}>
          {before}
          <span className="text-[1.18em] font-extrabold leading-none text-foil">{challenge.score}</span>
          {after}
        </h2>
      ) : (
        <p className={headline}>{t("app.tagline")}</p>
      )}

      <div className="mt-3.5 flex flex-col items-stretch gap-3 min-[900px]:mt-8 min-[900px]:flex-row min-[900px]:items-center min-[900px]:gap-7 short:mt-4">
        <button type="button" className="btn-ball min-[900px]:min-w-[250px]" onClick={onStart}>
          {challenge ? t("home.startChase") : t("home.start")}
        </button>
        {best > 0 && (
          <p className="flex items-center justify-center gap-2.5 text-base font-semibold leading-none text-paper [text-shadow:0_1px_3px_rgba(20,8,2,0.9)] min-[900px]:text-lg">
            {t("home.best")}
            <Plates value={best} slots={1} className="[--plate:1.75rem] [text-shadow:none] min-[900px]:[--plate:2.25rem]" />
          </p>
        )}
      </div>

      {challenge && (
        <button
          type="button"
          onClick={onDropChallenge}
          className="mx-auto mt-3 inline-flex min-h-11 items-center gap-1.5 text-base font-medium text-paper/90 underline decoration-paper/40 underline-offset-4 [text-shadow:0_1px_2px_rgba(20,8,2,0.9)] hover:decoration-paper min-[900px]:mx-0"
        >
          <X size={16} aria-hidden="true" />
          {t("home.dropChallenge")}
        </button>
      )}
    </div>
  );
}
