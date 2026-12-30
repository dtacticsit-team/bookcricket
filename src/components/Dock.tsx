import { BookOpen, RotateCcw, Share2 } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import type { Timing } from "@/game/config";
import type { Phase } from "@/game/reducer";
import { useT } from "@/i18n";
import { useMediaQuery } from "@/lib/hooks";

interface DockProps {
  phase: Phase;
  timing: Timing;
  shareLabel: string;
  openRef: RefObject<HTMLButtonElement | null>;
  onOpen: () => void;
  onReplay: () => void;
  onShare: () => void;
}

/** The one place the thumb needs to reach. */
export function Dock({ phase, timing, shareLabel, openRef, onOpen, onReplay, onShare }: DockProps) {
  const t = useT();
  const ended = phase === "out" || phase === "result";
  const hasKeyboard = useMediaQuery("(hover: hover) and (pointer: fine)");

  // Someone tapping quickly must not skip their own OUT, so the replay
  // buttons only arrive once the stamp has landed.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!ended) {
      setArmed(false);
      return;
    }
    const id = window.setTimeout(() => setArmed(true), timing.dockDelay);
    return () => window.clearTimeout(id);
  }, [ended, timing]);

  if (ended) {
    return (
      <div className="area-dock min-h-[57px] tablet:mx-auto tablet:w-[480px] min-[900px]:min-h-[72px]">
        {armed && (
          <div className="dock-in grid grid-cols-[1fr_1.4fr] items-end gap-3">
            <button type="button" className="btn-paper min-h-[54px] gap-2 px-2 min-[900px]:min-h-[66px]" onClick={onReplay}>
              <RotateCcw size={19} strokeWidth={2.5} aria-hidden="true" />
              {t("play.playAgain")}
            </button>
            <button type="button" className="btn-ball gap-2 px-2 text-[1.125rem] min-[900px]:text-xl" onClick={onShare}>
              <Share2 size={19} strokeWidth={2.5} aria-hidden="true" />
              {shareLabel}
            </button>
          </div>
        )}
      </div>
    );
  }

  const busy = phase !== "ready";
  return (
    <div className="area-dock tablet:mx-auto tablet:w-[480px]">
      <button
        ref={openRef}
        type="button"
        className="btn-ball w-full"
        data-down={busy}
        aria-disabled={busy}
        onClick={onOpen}
      >
        <BookOpen size={22} strokeWidth={2.3} aria-hidden="true" />
        {t("play.openBook")}
      </button>
      {hasKeyboard && (
        <p className="mt-2 text-center text-[0.9375rem] font-medium text-paper/85 [text-shadow:0_1px_2px_rgba(20,8,2,0.9)] short:hidden">
          {t("home.spaceHint")}
        </p>
      )}
    </div>
  );
}
