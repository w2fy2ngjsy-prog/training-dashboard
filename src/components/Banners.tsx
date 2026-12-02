import { X } from "lucide-react";
import { useMemo } from "react";
import { guardrails } from "../lib/guardrails";
import { setDB, useDB } from "../lib/store";
import { STROKE } from "./icons";

export function Banners({ today }: { today: string }) {
  const logs = useDB((d) => d.logs);
  const settings = useDB((d) => d.settings);
  const dismissed = useDB((d) => d.meta.dismissed);
  const banners = useMemo(() => guardrails(settings, logs, today), [settings, logs, today]);
  const visible = banners.filter((b) => dismissed?.[b.id] !== today);
  if (!visible.length) return null;

  const dismiss = (id: string) =>
    setDB((d) => {
      // Keep only today's dismissals so this never grows.
      const kept = Object.fromEntries(Object.entries(d.meta.dismissed ?? {}).filter(([, v]) => v === today));
      return { ...d, meta: { ...d.meta, dismissed: { ...kept, [id]: today } } };
    });

  return (
    <div>
      {visible.map((b) => (
        <div key={b.id} className={`banner ${b.tone}`} role="status">
          <div className="row-main">
            <div className="banner-title">{b.title}</div>
            <div className="banner-body">{b.body}</div>
          </div>
          <button className="icon-btn" onClick={() => dismiss(b.id)} aria-label="Dismiss for today">
            <X size={16} strokeWidth={STROKE} />
          </button>
        </div>
      ))}
    </div>
  );
}
