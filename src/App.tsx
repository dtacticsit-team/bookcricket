import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import deskUrl from "@/assets/desk.webp";
import type { CoverLabel } from "@/book/coverArt";
import { BookStage } from "@/components/BookStage";
import { Dock } from "@/components/Dock";
import { HomePanel } from "@/components/HomePanel";
import { LanguageGate } from "@/components/LanguageGate";
import { LeaveDialog } from "@/components/LeaveDialog";
import { LegalDialog, type LegalDoc } from "@/components/LegalDialog";
import { Notebook } from "@/components/Notebook";
import { PaperStorm } from "@/components/PaperStorm";
import { ResultCard } from "@/components/ResultCard";
import { Scoreboard } from "@/components/Scoreboard";
import { TopBar } from "@/components/TopBar";
import { SHARE_ORIGIN, challengeUrl, cleanName, currentChallenge, shareMessage } from "@/game/challenge";
import type { GameState } from "@/game/reducer";
import { count, setLang, useChosenLang, useLang, useT, type Lang } from "@/i18n";
import { loadSaved, save } from "@/game/storage";
import { useGame } from "@/game/useGame";
import { track } from "@/lib/analytics";
import { useReducedMotion } from "@/lib/hooks";
import { canShareNatively, copyText, saveBlob, shareNatively, whatsappLink } from "@/lib/share";
import { scoreCardBlob } from "@/share/scoreCard";
import { setMuted as muteSound } from "@/lib/sound";
import { cn } from "@/utils/cn";

export default function App() {
  const chosen = useChosenLang();
  const lang = useLang();
  const t = useT();
  const calm = useReducedMotion();
  const [challenge, setChallenge] = useState(currentChallenge);
  const [name, setName] = useState(() => loadSaved().name);
  const [muted, setMuted] = useState(() => loadSaved().muted);
  const [leaving, setLeaving] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDoc | null>(null);
  const [shareBlob, setShareBlob] = useState<Blob | null>(null);
  const [shareFile, setShareFile] = useState<File | null>(null);
  const [sharedFeedback, setSharedFeedback] = useState(false);

  const game = useGame(challenge, calm);
  const { state, moment, timing, start, openBook, goHome } = game;
  const { phase, score, best } = state;
  const zone = phase === "home" ? "home" : "play";
  const ended = phase === "out" || phase === "result";

  useEffect(() => {
    if (!ended) {
      setShareBlob(null);
      setShareFile(null);
      setSharedFeedback(false);
      return;
    }
    let cancelled = false;
    scoreCardBlob({
      score,
      balls: state.balls.length,
      best: state.best,
      isNewBest: state.best > 0 && score >= state.best && score > 0,
      name: cleanName(name),
      challenge,
      url: challengeUrl(score, cleanName(name)),
      lang,
    })
      .then((blob) => {
        if (cancelled) return;
        setShareBlob(blob);
        setShareFile(new File([blob], `book-cricket-${score}.jpg`, { type: "image/jpeg" }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ended, score, state.balls.length, state.best, name, challenge, lang]);

  const deskRef = useRef<HTMLImageElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);

  useEffect(() => muteSound(muted), [muted]);

  useEffect(() => {
    if (challenge) track("challenge_opened", { target: challenge.score, has_name: Boolean(challenge.name) });
    // Only the link the player arrived with counts as opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const label = useMemo<CoverLabel>(
    () =>
      challenge
        ? {
            name: challenge.name || t("cover.friend"),
            nameCaption: t("cover.name"),
            subject: t("cover.subjectValue"),
            subjectCaption: t("cover.subject"),
            scoreCaption: t("cover.toBeat"),
            score: `${challenge.score}`,
          }
        : {
            name: cleanName(name),
            nameCaption: t("cover.name"),
            subject: t("cover.subjectValue"),
            subjectCaption: t("cover.subject"),
            scoreCaption: t("cover.best"),
            score: best ? `${best}` : "",
          },
    [challenge, name, best, t],
  );

  const play = useCallback(() => {
    window.scrollTo(0, 0);
    start();
  }, [start]);

  // Put keyboard players straight onto the button that matters.
  useEffect(() => {
    if (state.gameNo > 0 && state.phase === "ready" && state.balls.length === 0) {
      openRef.current?.focus({ preventScroll: true });
    }
  }, [state.gameNo, state.phase, state.balls.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || leaving || legalDoc) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, a, dialog")) return;

      if (event.key === " " || event.key === "Enter") {
        // Holding the key down must not play the game by itself.
        if (event.repeat) {
          event.preventDefault();
          return;
        }
        if (target?.closest("button") || zone !== "play" || ended) return;
        event.preventDefault();
        openBook();
      } else if (event.key.toLowerCase() === "r" && phase === "result" && !event.repeat) {
        play();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zone, ended, phase, leaving, legalDoc, openBook, play]);

  const rename = (value: string) => {
    setName(value);
    save({ name: cleanName(value) });
  };

  const setSound = (on: boolean) => {
    setMuted(!on);
    save({ muted: !on });
  };

  const chooseLanguage = (next: Lang) => {
    setLang(next);
    track("language_selected");
  };
  const changeLanguage = (next: Lang, via: "header" | "settings") => {
    if (next === lang) return;
    setLang(next);
    track("language_changed", { from: lang, to: next, via, screen: phase });
  };

  const leave = () => {
    setLeaving(false);
    goHome();
  };

  const dropChallenge = () => {
    track("challenge_dropped", { target: challenge?.score ?? null });
    setChallenge(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("challenge");
    url.searchParams.delete("name");
    window.history.replaceState(null, "", url);
  };

  // Until a language is chosen, nothing else is rendered.
  if (!chosen) return <LanguageGate onChoose={chooseLanguage} />;

  return (
    <>
      <img
        ref={deskRef}
        src={deskUrl}
        alt=""
        className="fixed inset-x-0 top-0 h-lvh w-full object-cover object-[14%_0%]"
        draggable={false}
      />
      <div
        className={cn(
          "pointer-events-none fixed inset-0 transition-opacity duration-700",
          "bg-[radial-gradient(120%_90%_at_30%_25%,rgba(30,13,4,0)_30%,rgba(26,11,3,0.62)_100%)]",
          zone === "play" ? "opacity-100" : "opacity-70",
        )}
      />
      <div className="hush" data-on={ended} style={{ transitionDelay: ended ? `${timing.outFreeze}ms` : "0ms" }} />

      <div className="flex min-h-dvh flex-col overflow-clip min-[900px]:h-dvh min-[900px]:overflow-hidden">
        <main
          className={cn("desk-grid flex-1 min-[900px]:min-h-0", phase === "out" && "shaken")}
          style={phase === "out" ? { animationDelay: `${timing.outFreeze}ms` } : undefined}
          data-zone={zone}
        >
          <h1 className="sr-only">{t("app.name")}</h1>
          <TopBar
            playing={zone === "play"}
            lang={lang}
            muted={muted}
            onHome={() => (score > 0 && !ended ? setLeaving(true) : goHome())}
            onToggleLang={() => changeLanguage(lang === "ta" ? "en" : "ta", "header")}
            onToggleSound={() => setSound(muted)}
          />

          <BookStage game={game} label={label} calm={calm} deskRef={deskRef} onTap={phase === "home" ? play : openBook} />

          {zone === "home" ? (
            <HomePanel best={best} challenge={challenge} onStart={play} onDropChallenge={dropChallenge} />
          ) : (
            <>
              <Scoreboard state={state} challenge={challenge} timing={timing} calm={calm} />
              <Notebook state={state} />
              {phase === "result" && (
                <ResultCard state={state} challenge={challenge} name={name} calm={calm} onName={rename} />
              )}
              <Dock
                phase={phase}
                timing={timing}
                shareLabel={sharedFeedback ? t("share.copied") : challenge ? t("play.challengeBack") : t("play.shareChallenge")}
                openRef={openRef}
                onOpen={openBook}
                onReplay={play}
                onShare={async () => {
                  track("share_opened", { score, is_challenge: Boolean(challenge) });
                  const url = SHARE_ORIGIN;
                  const message = shareMessage(score, url, challenge, lang);
                  if (canShareNatively()) {
                    const outcome = await shareNatively(t("app.name"), message, shareFile ? [shareFile] : undefined);
                    if (outcome === "sent") {
                      track("share_sent", { channel: "native", score, is_challenge: Boolean(challenge) });
                      return;
                    }
                    if (outcome === "cancelled") return;
                  }
                  if (shareBlob) saveBlob(shareBlob, `book-cricket-${score}.jpg`);
                  window.open(whatsappLink(message), "_blank", "noopener,noreferrer");
                  if (await copyText(url)) {
                    track("share_sent", { channel: "copy", score, is_challenge: Boolean(challenge) });
                    setSharedFeedback(true);
                    window.setTimeout(() => setSharedFeedback(false), 2000);
                  }
                }}
              />
            </>
          )}
          <p className="sr-only" aria-live="polite">
            {announce(state, moment?.banner ? t(moment.banner.titleKey, moment.banner.vars) : null, t, lang)}
          </p>
        </main>

        {zone === "home" && (
          <footer className="relative z-10 mx-auto flex w-full max-w-[1160px] shrink-0 flex-col items-center justify-between gap-2 border-t border-paper/10 px-4 pb-3 pt-2 text-center text-xs text-paper/75 [text-shadow:0_1px_2px_rgba(20,8,2,0.9)] sm:flex-row sm:px-6 sm:text-left sm:text-[0.8125rem]">
          <p>
            {t("footer.designedBy")}{" "}
            <a
              href="https://dtacticsit.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-paper no-underline transition-opacity hover:opacity-90"
            >
              D'TacticsIt
            </a>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setLegalDoc("privacy")}
              className="cursor-pointer bg-transparent p-0 text-paper/75 transition-colors hover:text-paper"
            >
              {t("footer.privacy")}
            </button>
            <span aria-hidden="true" className="text-paper/40">
              ·
            </span>
            <button
              type="button"
              onClick={() => setLegalDoc("terms")}
              className="cursor-pointer bg-transparent p-0 text-paper/75 transition-colors hover:text-paper"
            >
              {t("footer.terms")}
            </button>
          </div>
        </footer>
        )}
      </div>

      <PaperStorm />

      {leaving && <LeaveDialog score={score} onStay={() => setLeaving(false)} onLeave={leave} />}
      {legalDoc && <LegalDialog doc={legalDoc} onClose={() => setLegalDoc(null)} />}
    </>
  );
}

/** What a screen reader hears after each opening. */
function announce(
  state: GameState,
  banner: string | null,
  t: (key: string, vars?: Record<string, string | number>) => string,
  lang: Lang,
): string {
  const ball = state.balls.at(-1);
  if (state.phase === "home") return "";
  if (!ball) return t("a11y.newGame");
  const suffix = banner ? ` ${banner}` : "";
  if (ball.out) {
    return (
      t("a11y.out", { n: ball.rightPage, runs: count("run", state.score, lang), balls: count("ball", state.balls.length, lang) }) +
      (state.isNewBest ? t("a11y.best") : "") +
      suffix
    );
  }
  return t("a11y.page", { n: ball.rightPage, runs: count("run", ball.runs, lang), score: state.score }) + suffix;
}

