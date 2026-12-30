import { House, Volume2, VolumeX } from "lucide-react";
import { useT, type Lang } from "@/i18n";
import { cn } from "@/utils/cn";

interface TopBarProps {
  playing: boolean;
  lang: Lang;
  muted: boolean;
  onHome: () => void;
  onToggleLang: () => void;
  onToggleSound: () => void;
}

/** A two-part switch: the active language is lit. One tap changes it everywhere. */
function LanguagePill({ lang, onToggle }: { lang: Lang; onToggle: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={t("lang.switch")}
      title={t("lang.switch")}
      className="flex h-10 items-center gap-0.5 rounded-full border border-paper/15 bg-[rgba(14,33,25,0.9)] p-1 text-[0.8125rem] font-bold shadow-[0_4px_10px_rgba(20,7,2,0.45)] transition-colors hover:bg-[#1f4a38]"
    >
      {(["en", "ta"] as const).map((option) => (
        <span
          key={option}
          aria-hidden="true"
          className={cn(
            "grid h-8 min-w-9 place-items-center rounded-full px-2.5 transition-colors duration-200",
            option === lang ? "bg-foil text-ink" : "text-paper/65",
          )}
        >
          {option === "en" ? "EN" : "த"}
        </span>
      ))}
    </button>
  );
}

function BrandLockup({ className }: { className?: string }) {
  const t = useT();
  return (
    <div className={cn("flex flex-col items-start text-left [text-shadow:0_1px_2px_rgba(20,8,2,0.8)]", className)}>
      <a
        href="https://guessme.co/"
        target="_blank"
        rel="noopener noreferrer"
        className="font-display text-[1.375rem] font-medium leading-none tracking-[-0.02em] text-paper no-underline hover:opacity-90 sm:text-[1.625rem]"
      >
        guessme.co
      </a>
      <span className="mt-0.5 font-sans text-xs font-bold leading-tight tracking-[0.01em] text-paper/90 sm:text-[0.8125rem]">
        {t("app.name")}
      </span>
    </div>
  );
}

export function TopBar({ playing, lang, muted, onHome, onToggleLang, onToggleSound }: TopBarProps) {
  const t = useT();
  return (
    <header className="area-bar relative z-20 flex items-center justify-between gap-2">
      {playing ? (
        <div className="flex items-center gap-3">
          <button type="button" className="btn-knob" onClick={onHome} aria-label={t("play.home")} title={t("play.home")}>
            <House size={18} aria-hidden="true" />
          </button>
          <BrandLockup className="hidden min-[900px]:flex short:flex" />
        </div>
      ) : (
        <BrandLockup />
      )}
      <div className="flex items-center gap-2">
        <LanguagePill lang={lang} onToggle={onToggleLang} />
        <button
          type="button"
          className="btn-knob"
          onClick={onToggleSound}
          aria-label={t("settings.sound")}
          aria-pressed={!muted}
          title={t("settings.sound")}
        >
          {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}
