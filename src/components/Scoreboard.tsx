import { useEffect, useRef, useState, type CSSProperties } from "react";
import { challengerName, verdictLine, type Challenge } from "@/game/challenge";
import { STAR_EVERY, type Timing } from "@/game/config";
import type { GameState } from "@/game/reducer";
import { nextStarAt } from "@/game/rules";
import { count, useT } from "@/i18n";
import { useCountUp, useDelayedRise } from "@/lib/hooks";
import { sound } from "@/lib/sound";
import { cn } from "@/utils/cn";

/** One tin plate. A new number drops in over the old one. */
function Plate({ value }: { value: string }) {
  const [face, setFace] = useState({ now: value, before: value, turn: 0 });
  if (value !== face.now) setFace({ now: value, before: face.now, turn: face.turn + 1 });
  return (
    <span className="plate">
      <span key={`old-${face.turn}`} className="plate-face plate-old">
        {face.before}
      </span>
      <span key={`new-${face.turn}`} className="plate-face plate-new" data-turn={face.turn ? "on" : "off"}>
        {face.now}
      </span>
    </span>
  );
}

/** A number hung on the board, padded with empty plates like the real thing. */
export function Plates({ value, slots, className }: { value: number | null; slots: number; className?: string }) {
  const text = value === null ? "" : String(value);
  const cells = text.padStart(Math.max(slots, text.length), " ").split("");
  return (
    <span className={cn("plates", className)}>
      {cells.map((cell, i) => (
        <Plate key={cells.length - i} value={cell.trim()} />
      ))}
    </span>
  );
}

const SMALL_PLATES = "[--plate:1.375rem] tablet:[--plate:1.875rem] min-[900px]:[--plate:2.5rem] short:[--plate:1.75rem]";

/** What the player is chasing right now, in one line. After OUT, how it went. */
function chaseLine(
  state: GameState,
  challenge: Challenge | null,
  t: (key: string, vars?: Record<string, string | number>) => string,
): { text: string; at: number } {
  const { score, best, phase, isNewBest } = state;

  if (phase === "out" || phase === "result") {
    if (challenge) return { text: verdictLine(score, challenge), at: score / (challenge.score + 1) };
    if (isNewBest) return { text: t("chase.newBest"), at: 1 };
    if (best > 0) return { text: t("chase.personal", { n: best }), at: score / (best + 1) };
    return { text: t("chase.outFirst"), at: 0 };
  }

  if (challenge) {
    const need = challenge.score + 1 - score;
    const name = challengerName(challenge);
    if (need > 0) return { text: t("chase.target", { name, runs: count("run", need) }), at: score / (challenge.score + 1) };
    return { text: t("chase.ahead", { name, runs: count("run", score - challenge.score) }), at: 1 };
  }

  const star = nextStarAt(score);
  const chasingBest = best > 0 && score <= best && best + 1 <= star;
  if (chasingBest) {
    const need = best + 1 - score;
    return { text: t("chase.best", { runs: count("run", need) }), at: score / (best + 1) };
  }
  return { text: t("chase.gold", { runs: count("run", star - score) }), at: (score % STAR_EVERY) / STAR_EVERY };
}

interface ScoreboardProps {
  state: GameState;
  challenge: Challenge | null;
  timing: Timing;
  calm: boolean;
}

export function Scoreboard({ state, challenge, timing, calm }: ScoreboardProps) {
  const t = useT();
  const { phase, score, balls } = state;
  const ended = phase === "out" || phase === "result";
  const plates = useRef<HTMLDivElement>(null);

  // The board waits for the "+6" to arrive from the page.
  const shown = useDelayedRise(score, calm ? 0 : 700);

  useEffect(() => {
    if (!shown || calm) return;
    plates.current?.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.09)", offset: 0.35 }, { transform: "scale(1)" }],
      { duration: 420, easing: "ease-out" },
    );
  }, [shown, calm]);

  // After OUT the board spins up to the final score.
  const [tally, setTally] = useState(false);
  useEffect(() => {
    if (!ended) {
      setTally(false);
      return;
    }
    const id = window.setTimeout(() => setTally(true), timing.outFreeze + 380);
    return () => window.clearTimeout(id);
  }, [ended, timing]);
  const counted = useCountUp(score, tally, calm ? 0 : 900, sound.tick);

  const chase = chaseLine(state, challenge, t);
  const rightPage = balls.at(-1)?.rightPage ?? null;

  return (
    <section
      className={cn(
        "area-board board transition-[opacity,visibility] duration-300",
        phase === "result" && "invisible opacity-0 short:visible short:opacity-100",
      )}
      data-gold={tally ? "on" : "off"}
      aria-label={t("play.scoreboard")}
    >
      <div className="flex items-end justify-between gap-x-2 min-[900px]:gap-x-4 short:gap-x-3">
        <div>
          <p className="board-label mb-1 h-3 min-[900px]:mb-2 min-[900px]:h-[0.9375rem] short:mb-1.5 short:h-3">
            {tally ? t("play.finalScore") : t("play.runs")}
          </p>
          <div ref={plates} data-score-anchor className="origin-left">
            <Plates
              value={tally ? counted : shown}
              slots={3}
              className="plates-score [--plate:2.625rem] tight:[--plate:2.25rem] tablet:[--plate:3.5rem] min-[900px]:[--plate:7.75rem] short:[--plate:4rem]"
            />
          </div>
        </div>
        <dl className="flex items-end gap-2 min-[900px]:flex-col min-[900px]:gap-3 short:flex-row short:gap-2.5">
          <div>
            <dt className="board-label mb-1 min-[900px]:mb-2 short:mb-1.5">{t("play.balls")}</dt>
            <dd>
              <Plates value={balls.length} slots={2} className={SMALL_PLATES} />
            </dd>
          </div>
          <div>
            <dt className="board-label mb-1 min-[900px]:mb-2 short:mb-1.5">{t("play.rightPage")}</dt>
            <dd>
              <Plates value={rightPage} slots={3} className={SMALL_PLATES} />
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-1.5 flex items-center gap-2 min-[900px]:mt-3 min-[900px]:gap-3 short:mt-2.5">
        <div className="rope" style={{ "--at": Math.min(1, chase.at) } as CSSProperties} aria-hidden="true">
          <span className="rope-ball" />
        </div>
        <p className="shrink-0 text-[0.8125rem] font-semibold leading-none text-[#f3e6c4] min-[900px]:text-base short:text-sm">
          {chase.text}
        </p>
      </div>
    </section>
  );
}
