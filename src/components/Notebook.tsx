import { useEffect, useRef } from "react";
import type { GameState } from "@/game/reducer";
import { starsFor } from "@/game/rules";
import { useT } from "@/i18n";
import { cn } from "@/utils/cn";
import { Pencil, StarSticker } from "./props";
import { RunMark } from "./RunMark";

/** The back page of the notebook, where every run is written down in pencil. */
export function Notebook({ state }: { state: GameState }) {
  const t = useT();
  const { balls, score, phase } = state;
  const list = useRef<HTMLOListElement>(null);
  const stars = starsFor(score);

  // Keep the newest run in view without taking away the older ones.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    el.scrollTo({
      left: el.scrollWidth,
      top: el.scrollHeight,
      behavior: balls.length > 1 ? "smooth" : "auto",
    });
  }, [balls.length]);

  // Someone keeps picking the pencil up and putting it down slightly askew.
  const askew = -9 + (((balls.length * 7) % 5) - 2) * 0.9;
  const starLabel = stars ? t("a11y.stars", { n: stars }) : undefined;

  return (
    <section
      className={cn(
        "area-notes notebook flex min-h-0 transition-[opacity,visibility] duration-300",
        // One ruled line on a phone, a whole page where there is room.
        "h-(--rule) flex-row items-end pr-2 tight:[--rule:32px] tablet:mx-auto tablet:w-[480px]",
        "min-[900px]:h-full min-[900px]:max-h-[23.75rem] min-[900px]:flex-col min-[900px]:items-stretch min-[900px]:pl-[42px] min-[900px]:pr-3",
        "short:h-full short:max-h-[114px] short:flex-col short:items-stretch short:pl-[42px]",
        phase === "result" && "invisible opacity-0 short:visible short:opacity-100",
      )}
      aria-label={t("play.recentRuns")}
    >
      <div className="flex h-(--rule) w-(--margin) shrink-0 items-end justify-center gap-2 min-[900px]:w-auto min-[900px]:justify-start short:w-auto short:justify-start">
        <h2 className="pb-1 font-hand text-[0.9375rem] leading-none min-[900px]:pb-0 min-[900px]:text-[1.0625rem] min-[900px]:leading-[1.5] short:pb-0 short:leading-[1.5]">
          <span className="min-[900px]:hidden short:hidden">{t("play.runs")}</span>
          <span className="hidden min-[900px]:inline short:inline">{t("play.recentRuns")}</span>
        </h2>
        <span
          className="hidden items-center gap-0.5 pb-1.5 min-[900px]:flex short:flex"
          role={stars ? "img" : undefined}
          aria-label={starLabel}
        >
          {Array.from({ length: Math.min(stars, 5) }, (_, i) => (
            <StarSticker key={i} className="star-in size-6" />
          ))}
          {stars > 5 && <span className="font-hand text-base">+{stars - 5}</span>}
        </span>
      </div>

      <ol
        ref={list}
        className="strip flex h-(--rule) min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-hidden min-[900px]:h-auto min-[900px]:flex-wrap min-[900px]:content-start min-[900px]:overflow-x-hidden min-[900px]:overflow-y-auto short:h-auto"
      >
        {balls.length === 0 && (
          <li className="flex h-(--rule) items-end whitespace-nowrap pb-0.5 font-hand text-[0.9375rem] leading-[1.5] text-pencil/80 min-[900px]:pb-0 min-[900px]:text-[1.0625rem]">
            {t("play.notesEmpty")}
          </li>
        )}
        {balls.map((ball, i) => (
          <li key={ball.id} className="mr-1 flex h-(--rule) shrink-0 items-end min-[900px]:mr-2">
            <RunMark runs={ball.runs} fresh={i === balls.length - 1} />
            <span className="sr-only">{ball.out ? t("a11y.outWord") : ball.runs}</span>
          </li>
        ))}
      </ol>

      {stars > 0 && (
        <span
          className="mb-1.5 ml-1 flex shrink-0 items-center font-hand text-base leading-none min-[900px]:hidden short:hidden"
          role="img"
          aria-label={starLabel}
        >
          <StarSticker className="star-in size-5" />
          {stars > 1 && stars}
        </span>
      )}

      <Pencil
        className="pointer-events-none absolute -right-10 -top-3 hidden w-[250px] transition-transform duration-500 [filter:drop-shadow(3px_6px_3px_rgba(20,8,2,0.45))] min-[900px]:block"
        style={{ transform: `rotate(${180 + askew}deg)` }}
      />
    </section>
  );
}
