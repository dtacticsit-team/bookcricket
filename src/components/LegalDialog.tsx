import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useT } from "@/i18n";

export type LegalDoc = "privacy" | "terms";

interface LegalDialogProps {
  doc: LegalDoc;
  onClose: () => void;
}

export function LegalDialog({ doc, onClose }: LegalDialogProps) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
  }, []);

  const title = doc === "privacy" ? t("footer.privacy") : t("footer.terms");
  const body = doc === "privacy" ? t("legal.privacyBody") : t("legal.termsBody");

  return (
    <dialog
      ref={dialog}
      aria-labelledby="legal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
      className="sheet-backdrop"
    >
      <div className="sheet-card relative max-h-[85dvh] w-full max-w-[30rem] overflow-y-auto px-5 py-6 text-left text-ink sm:px-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id="legal-title" className="font-display text-[1.5rem] font-extrabold leading-tight text-cloth">
            {title}
          </h2>
          <button type="button" className="btn-knob shrink-0" onClick={onClose} aria-label={t("legal.close")}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-ink-soft sm:text-base">{body}</p>

        <div className="mt-6 flex justify-end">
          <button type="button" className="btn-ball px-6 py-2.5 text-base" onClick={onClose}>
            {t("legal.close")}
          </button>
        </div>
      </div>
    </dialog>
  );
}

