import { useEffect, useRef } from "react";
import { count, useT } from "@/i18n";

interface LeaveDialogProps {
  score: number;
  onStay: () => void;
  onLeave: () => void;
}

/** A game in progress is never thrown away by one stray tap. */
export function LeaveDialog({ score, onStay, onLeave }: LeaveDialogProps) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="sheet sheet-small"
      aria-labelledby="leave-title"
      onClose={onStay}
      onClick={(event) => event.target === dialog.current && dialog.current?.close()}
    >
      <div className="p-6">
        <h2 id="leave-title" className="font-display text-[1.625rem] font-extrabold leading-[1.05] text-cloth">
          {t("leave.title")}
        </h2>
        <p className="mt-2 text-lg leading-snug">{t("leave.body", { runs: count("run", score) })}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" className="btn-paper px-2" onClick={onLeave}>
            {t("leave.leave")}
          </button>
          <button type="button" className="btn-paper btn-cloth px-2" onClick={() => dialog.current?.close()} autoFocus>
            {t("leave.stay")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
