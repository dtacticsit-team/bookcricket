import { Check, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { LANG_OPTIONS, useT, type Lang } from "@/i18n";
import { cn } from "@/utils/cn";

interface SettingsDialogProps {
  lang: Lang;
  muted: boolean;
  onLang: (lang: Lang) => void;
  onMuted: (muted: boolean) => void;
  onClose: () => void;
}

export function SettingsDialog({ lang, muted, onLang, onMuted, onClose }: SettingsDialogProps) {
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
      aria-labelledby="settings-title"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current?.close()}
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="settings-title" className="font-display text-[1.5rem] font-extrabold leading-tight text-cloth">
            {t("settings.title")}
          </h2>
          <button type="button" className="btn-knob shrink-0" onClick={() => dialog.current?.close()} aria-label={t("result.close")}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-5 font-display text-[1.0625rem] font-semibold">{t("settings.language")}</p>
        <div role="radiogroup" aria-label={t("settings.language")} className="mt-2 grid grid-cols-2 gap-2.5">
          {LANG_OPTIONS.map((option) => {
            const on = option.lang === lang;
            return (
              <button
                key={option.lang}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onLang(option.lang)}
                className={cn(
                  "flex min-h-[52px] items-center justify-center gap-2 rounded-[12px] border-2 px-3 text-[1.0625rem] font-bold transition-colors",
                  on ? "border-cloth bg-cloth text-paper" : "border-cloth/25 bg-[#fffaf0] text-ink",
                )}
              >
                {on && <Check size={16} strokeWidth={3} aria-hidden="true" />}
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 border-t border-ink/15 pt-5">
          <span className="font-display text-[1.0625rem] font-semibold">{t("settings.sound")}</span>
          <button
            type="button"
            role="switch"
            aria-checked={!muted}
            onClick={() => onMuted(!muted)}
            className={cn(
              "relative h-8 w-[3.75rem] rounded-full transition-colors",
              muted ? "bg-ink/25" : "bg-cloth",
            )}
          >
            <span
              className={cn(
                "absolute top-1 size-6 rounded-full bg-[#fffaf0] shadow transition-transform duration-300",
                muted ? "left-1" : "left-[2.125rem]",
              )}
            />
            <span className="sr-only">{muted ? t("settings.off") : t("settings.on")}</span>
          </button>
        </div>

        <button type="button" className="btn-cloth mt-6 w-full" onClick={() => dialog.current?.close()}>
          {t("settings.done")}
        </button>
      </div>
    </dialog>
  );
}
