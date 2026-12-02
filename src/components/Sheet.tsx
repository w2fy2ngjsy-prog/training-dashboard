import { X } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { STROKE } from "./icons";

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Sticky area at the bottom, e.g. the primary button. */
  footer?: ReactNode;
}

/** Bottom sheet that slides up; closes on backdrop tap, X, or Escape. */
export function Sheet({ title, onClose, children, footer }: Props) {
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => {
    setClosing(true);
    setTimeout(onClose, 170);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [close]);

  return createPortal(
    <>
      <div className={`sheet-backdrop${closing ? " closing" : ""}`} onClick={close} />
      <div className={`sheet${closing ? " closing" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-grabber" />
        <div className="sheet-head">
          <h2 className="sheet-title">{title}</h2>
          <button className="icon-btn" style={{ background: "var(--surface-2)", width: 32, height: 32 }} onClick={close} aria-label="Close">
            <X size={18} strokeWidth={STROKE} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </>,
    document.body,
  );
}
