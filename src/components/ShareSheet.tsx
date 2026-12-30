import { Check, Copy, Download, Share2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { challengeUrl, cleanName, shareMessage, type Challenge, type ShareChannel } from "@/game/challenge";
import { NAME_MAX } from "@/game/config";
import type { GameState } from "@/game/reducer";
import { count, useLang, useT } from "@/i18n";
import { track } from "@/lib/analytics";
import { canShareNatively, copyText, saveBlob, shareNatively, whatsappLink } from "@/lib/share";
import { type CardInfo, scoreCardBlob } from "@/share/scoreCard";
import { WhatsAppGlyph } from "./props";

interface ShareSheetProps {
  state: GameState;
  challenge: Challenge | null;
  name: string;
  onName: (name: string) => void;
  onClose: () => void;
}

export function ShareSheet({ state, challenge, name, onName, onClose }: ShareSheetProps) {
  const t = useT();
  const lang = useLang();
  const dialog = useRef<HTMLDialogElement>(null);
  const linkField = useRef<HTMLInputElement>(null);
  const { score, balls, best, isNewBest } = state;

  const signed = cleanName(name);
  // The plain address goes on the card. Links that get sent also say which button made them.
  const url = useMemo(() => challengeUrl(score, signed), [score, signed]);
  const linkFor = (channel: ShareChannel) => challengeUrl(score, signed, channel);
  const messageFor = (channel: ShareChannel) => shareMessage(score, linkFor(channel), challenge, lang);
  const whatsappMessage = messageFor("wa");

  const [preview, setPreview] = useState<{ blob: Blob; src: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [showLink, setShowLink] = useState(false);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  // Redraw the card a moment after the name stops changing.
  const card = useMemo<CardInfo>(
    () => ({ score, balls: balls.length, best, isNewBest, name: signed, challenge, url, lang }),
    [score, balls.length, best, isNewBest, signed, challenge, url, lang],
  );
  useEffect(() => {
    let stale = false;
    const id = window.setTimeout(() => {
      scoreCardBlob(card)
        .then((blob) => {
          if (stale) return;
          setPreview({ blob, src: URL.createObjectURL(blob) });
        })
        .catch(() => undefined);
    }, 220);
    return () => {
      stale = true;
      window.clearTimeout(id);
    };
  }, [card]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview.src)), [preview]);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2400);
    return () => window.clearTimeout(id);
  }, [copied]);

  const sent = (method: string) => track("share_sent", { method, score });

  const copy = async () => {
    if (await copyText(linkFor("copy"), dialog.current ?? undefined)) {
      setCopied(true);
      setNote(null);
      sent("copy");
      return;
    }
    setShowLink(true);
    setNote(t("share.blocked"));
    window.setTimeout(() => linkField.current?.select(), 30);
  };

  const native = async () => {
    const outcome = await shareNatively(t("app.name"), messageFor("share"));
    if (outcome === "sent") sent("native");
    if (outcome === "failed") setNote(t("share.failed"));
  };

  const download = async () => {
    try {
      const blob = preview?.blob ?? (await scoreCardBlob(card));
      saveBlob(blob, `book-cricket-${score}.jpg`);
      setNote(t("share.saved"));
      sent("download");
    } catch {
      setNote(t("share.cardFailed"));
    }
  };

  const hasNative = canShareNatively();
  const title = challenge?.name ? t("share.challengeBack", { name: challenge.name }) : t("share.title");

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="share-title"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current?.close()}
    >
      <div className="grid gap-x-9 gap-y-4 p-5 pb-[max(20px,env(safe-area-inset-bottom))] min-[720px]:grid-cols-[minmax(0,330px)_minmax(0,1fr)] min-[720px]:p-8">
        <div className="flex items-start justify-between gap-4 min-[720px]:col-start-2">
          <h2 id="share-title" className="text-balance pt-1.5 font-display text-[1.75rem] font-extrabold leading-[1.02] text-cloth">
            {title}
          </h2>
          <button type="button" className="btn-knob shrink-0" onClick={() => dialog.current?.close()} aria-label={t("result.close")}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div
          className="mx-auto aspect-[4/5] overflow-hidden rounded-[6px] bg-[#d9c597] shadow-[0_8px_18px_rgba(60,34,10,0.45)] min-[720px]:col-start-1 min-[720px]:row-span-3 min-[720px]:row-start-1 min-[720px]:self-start"
          style={{ width: "min(100%, 420px, max(170px, calc((100dvh - 170px) * 0.8)))" }}
        >
          {preview ? (
            <img src={preview.src} alt={t("share.cardAlt", { runs: count("run", score) })} className="h-full w-full animate-[fade-in_0.3s]" />
          ) : (
            <p className="grid h-full place-items-center px-4 text-center font-hand text-xl text-ink-soft">{t("share.filling")}</p>
          )}
        </div>

        <div className="min-[720px]:col-start-2">
          <div>
            <label htmlFor="share-name" className="font-display text-[1.0625rem] font-semibold">
              {t("share.nameLabel")}
            </label>
            <input
              id="share-name"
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

          <p className="mt-4 hidden whitespace-pre-line break-words rounded-[6px] bg-[#fffaf0] px-4 py-3 text-[1.0625rem] leading-snug shadow-[0_0_0_1px_rgba(120,90,45,0.2)] min-[720px]:block">
            {whatsappMessage}
          </p>
        </div>

        <div className="min-[720px]:col-start-2">
          <div className="grid grid-cols-2 gap-3">
            <a
              className={`btn-paper btn-cloth px-3 ${hasNative ? "" : "col-span-2"}`}
              href={whatsappLink(whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sent("whatsapp")}
            >
              <WhatsAppGlyph width={22} height={22} />
              {t("share.whatsapp")}
            </a>
            {hasNative && (
              <button type="button" className="btn-paper px-3" onClick={native}>
                <Share2 size={20} strokeWidth={2.3} aria-hidden="true" />
                {t("share.more")}
              </button>
            )}
            <button type="button" className="btn-paper px-3" onClick={copy}>
              {copied ? <Check size={20} strokeWidth={2.6} aria-hidden="true" /> : <Copy size={20} strokeWidth={2.3} aria-hidden="true" />}
              {copied ? t("share.copied") : t("share.copy")}
            </button>
            <button type="button" className="btn-paper px-3" onClick={download}>
              <Download size={20} strokeWidth={2.3} aria-hidden="true" />
              {t("share.save")}
            </button>
          </div>

          {showLink && (
            <input
              ref={linkField}
              readOnly
              value={linkFor("copy")}
              aria-label={t("share.linkAria")}
              className="mt-4 h-11 w-full rounded-[6px] border border-ink/30 bg-[#fffaf0] px-3 text-base"
              onFocus={(event) => event.currentTarget.select()}
            />
          )}
          <p role="status" className="mt-3 min-h-[1.4em] text-center text-base font-medium text-ink-soft empty:mt-0 empty:min-h-0">
            {copied ? t("share.pasteHelp") : note}
          </p>
        </div>
      </div>
    </dialog>
  );
}
