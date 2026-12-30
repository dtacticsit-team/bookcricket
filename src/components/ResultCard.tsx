import { useEffect, useRef } from "react";
import { challengeUrl, cleanName, verdictFor, verdictLine, type Challenge } from "@/game/challenge";
import { NAME_MAX } from "@/game/config";
import type { GameState } from "@/game/reducer";
import { achievementFor, starsFor } from "@/game/rules";
import { count, formatDate, useLang, useT } from "@/i18n";
import { useCountUp } from "@/lib/hooks";
import { sound } from "@/lib/sound";
import { scoreCardBlob } from "@/share/scoreCard";
import { cn } from "@/utils/cn";
import { BestSeal, StarSticker } from "./props";

interface ResultCardProps {
  state: GameState;
  challenge: Challenge | null;
  name: string;
  calm: boolean;
  onName: (name: string) => void;
}

/** The school progress report that ends every game. */
export function ResultCard({ state, challenge, name, calm, onName }: ResultCardProps) {
  const t = useT();
  const lang = useLang();
  const { score, balls, best, isNewBest } = state;
  const heading = useRef<HTMLHeadingElement>(null);
  const counted = useCountUp(score, true, calm ? 0 : 1000);
  const achievement = achievementFor(score);
  const stars = starsFor(score);
  const verdict = challenge ? verdictFor(score, challenge) : null;
  const seal = [t("result.sealNew"), t("result.sealPersonal"), t("result.sealBest")];

  // Have the share card ready before anyone asks for it.
  const beforehand = useRef({ challenge, name });
  useEffect(() => {
    const { challenge: target, name: signature } = beforehand.current;
    const id = window.setTimeout(() => {
      const signed = cleanName(signature);
      void scoreCardBlob({
        score,
        balls: balls.length,
        best,
        isNewBest,
        name: signed,
        challenge: target,
        url: challengeUrl(score, signed),
        lang,
      }).catch(() => undefined);
    }, 2600);
    return () => window.clearTimeout(id);
  }, [score, balls.length, best, isNewBest, lang]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    const ids = [
      window.setTimeout(() => {
        if (isNewBest || verdict === "won") sound.best();
      }, calm ? 200 : 1300),
      window.setTimeout(() => {
        if (isNewBest) sound.stamp();
      }, calm ? 200 : 1580),
    ];
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [isNewBest, verdict, calm]);

  return (
    <article
      className="area-report report z-10 w-full max-w-[28.75rem] place-self-center overflow-x-hidden short:max-w-[540px]"
      aria-labelledby="report-title"
    >
      <div className="report-frame tight:m-2 tight:px-3.5 tight:pb-3 tight:pt-2.5 short:m-2.5 short:py-3">
        <header className="flex flex-wrap items-end justify-between gap-x-3 border-b-2 border-cloth pb-2.5">
          <h2
            id="report-title"
            ref={heading}
            tabIndex={-1}
            className="whitespace-nowrap font-display text-[clamp(1.25rem,6.2vw,1.625rem)] font-extrabold leading-[0.95] text-cloth outline-none"
          >
            {t("result.title")}
          </h2>
          <p className="shrink-0 whitespace-nowrap font-display text-[0.8125rem] leading-tight text-ink-soft">{formatDate()}</p>
        </header>

        <div className="grid grid-cols-1 short:grid-cols-[auto_minmax(0,1fr)] short:gap-x-6">
          <div className="mt-2 flex items-end gap-2 tight:mt-1 short:col-start-2">
            <label htmlFor="player-name" className="pb-0.5 font-display text-[1.0625rem] font-semibold">
              {t("result.name")}
            </label>
            <input
              id="player-name"
              className="name-field"
              value={name}
              maxLength={NAME_MAX}
              placeholder={t("result.namePlaceholder")}
              autoComplete="given-name"
              enterKeyHint="done"
              spellCheck={false}
              onChange={(event) => onName(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
            />
          </div>

          <div className="relative mt-3 flex flex-col items-center tight:mt-2 short:col-start-1 short:row-span-4 short:row-start-1 short:self-center">
            <div className={cn("relative min-w-[11.5rem] px-9 text-center short:min-w-[9.5rem] short:px-7", isNewBest && "-translate-x-7 short:translate-x-0")}>
              <p className="font-hand text-[clamp(4.5rem,13dvh,8.5rem)] leading-[1.12] text-red-ink tight:text-[4.25rem] short:text-[5.25rem]" aria-hidden="true">
                <span className="relative top-[0.1em]">{counted}</span>
              </p>
              <svg
                viewBox="0 0 260 150"
                preserveAspectRatio="none"
                className="red-circle absolute inset-0 h-full w-full overflow-visible"
                aria-hidden="true"
              >
                <path
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                  d="M44 20 C-6 44 -8 112 60 134 C132 156 244 138 252 78 C258 24 168 2 96 8 C62 10 36 20 22 38"
                />
              </svg>
            </div>
            <p className={cn("mt-1.5 font-display text-xl font-semibold leading-none text-ink-soft", isNewBest && "-translate-x-7 short:translate-x-0")} aria-hidden="true">
              {count("run", score).replace(/^\d+ /, "")}
            </p>
            <p className="sr-only">{t("result.finalSr", { runs: count("run", score) })}</p>
            {isNewBest && (
              <BestSeal
                seal={seal}
                className="seal absolute -right-4 top-0 size-[clamp(70px,10dvh,86px)] short:-top-9 short:right-auto short:-left-2 short:size-16"
              />
            )}
          </div>

          <dl className="mt-3 grid grid-cols-3 gap-3 text-center tight:mt-2 short:col-start-2 short:mt-1">
            <Entry label={t("result.ballsPlayed")}>{balls.length}</Entry>
            <Entry label={t("result.highest")}>{best}</Entry>
            <Entry label={t("result.goldStars")}>
              {stars ? (
                <span className="flex h-full items-center justify-center" role="img" aria-label={String(stars)}>
                  {Array.from({ length: Math.min(stars, 4) }, (_, i) => (
                    <StarSticker key={i} className="star-in -mx-px size-6" style={{ animationDelay: `${1500 + i * 130}ms` }} />
                  ))}
                  {stars > 4 && <span className="ml-1 font-hand text-lg">+{stars - 4}</span>}
                </span>
              ) : (
                0
              )}
            </Entry>
          </dl>

          {challenge && (
            <p
              className={cn(
                "mt-4 px-3 pb-2 pt-2.5 text-center text-[1.1875rem] font-bold leading-tight tight:mt-2.5 tight:py-1.5 tight:text-[1.0625rem] short:col-start-2 short:mt-2 short:py-1.5 short:text-base",
                verdict === "won" ? "bg-cloth text-[#f6dc94]" : "bg-[#dcc898] text-ink",
              )}
            >
              {verdictLine(score, challenge, lang)}
            </p>
          )}

          <div className="mt-4 tight:mt-2.5 short:col-start-2 short:mt-2">
            <p className="font-display text-[1.0625rem] font-semibold leading-tight">{t("result.remark")}</p>
            <p className="handwritten mt-1 font-hand text-[clamp(1.75rem,4.6dvh,2.25rem)] leading-[1.15] text-red-ink tight:mt-0.5 short:mt-0 short:text-[1.625rem]">
              {t(`ach.${achievement.id}.title`)}
            </p>
            <p className="handwritten-late font-hand text-[1.1875rem] leading-snug text-red-ink tight:text-[1.0625rem] short:text-[1.0625rem]">
              {t(`ach.${achievement.id}.remark`)}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

function Entry({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="pt-1 text-center font-display text-[0.9375rem] leading-tight text-ink-soft">{label}</dt>
      <dd className="dotted h-9 font-hand text-[1.625rem] leading-[1.45] text-blue-ink tight:h-8 tight:text-[1.4375rem] short:h-8 short:text-[1.4375rem]">
        {children}
      </dd>
    </div>
  );
}
