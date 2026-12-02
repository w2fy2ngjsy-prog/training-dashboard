import { Plus, X } from "lucide-react";
import { SESSION_ICON, STROKE, TypeIcon } from "../../components/icons";
import { Sheet } from "../../components/Sheet";
import { WEEKDAYS_SHORT } from "../../lib/date";
import { setDB, useDB } from "../../lib/store";
import { closeSheet } from "../../lib/ui";
import type { PlannedSession } from "../../types";

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const OPTIONS: PlannedSession[] = [
  { kind: "gym", split: "push", label: "Push" },
  { kind: "gym", split: "pull", label: "Pull" },
  { kind: "gym", split: "legs", label: "Legs" },
  { kind: "run", runType: "easy", label: "Easy run" },
  { kind: "run", runType: "quality", label: "Quality run" },
  { kind: "run", runType: "long", label: "Long run" },
  { kind: "surf", label: "Surf" },
  { kind: "prehab", label: "Prehab" },
];

export function TemplateDaySheet({ day }: { day: number }) {
  const items = useDB((d) => d.settings.weekTemplate[day]) ?? [];
  const set = (next: PlannedSession[]) =>
    setDB((d) => ({ ...d, settings: { ...d.settings, weekTemplate: { ...d.settings.weekTemplate, [day]: next } } }));

  return (
    <Sheet title={DAY_NAMES[day]} onClose={closeSheet} footer={<button className="btn btn-primary btn-block" onClick={closeSheet}>Done</button>}>
      {items.length === 0 ? (
        <div className="card" style={{ background: "var(--surface-2)" }}><p className="graph-empty" style={{ margin: 0 }}>Rest day. Add a session below.</p></div>
      ) : (
        <div className="list">
          {items.map((s, i) => (
            <div className="row" key={i}>
              <TypeIcon icon={SESSION_ICON[s.kind]} accent={s.kind === "run"} />
              <div className="row-main">
                <div className="row-title">{s.label}</div>
                {(s.kind === "run" || s.kind === "surf") && (
                  <button className="row-sub" style={{ color: s.optional ? "var(--accent)" : "var(--text-2)" }}
                    onClick={() => set(items.map((x, j) => (j === i ? { ...x, optional: !x.optional || undefined } : x)))}>
                    {s.optional ? "Optional · tap to make required" : "Required · tap to make optional"}
                  </button>
                )}
              </div>
              <button className="icon-btn" style={{ width: 36, height: 36, background: "transparent" }} aria-label={`Remove ${s.label}`} onClick={() => set(items.filter((_, j) => j !== i))}>
                <X size={18} strokeWidth={STROKE} />
              </button>
            </div>
          ))}
        </div>
      )}
      <h3 className="eyebrow" style={{ margin: "20px 4px 8px" }}>Add to {WEEKDAYS_SHORT[day]}</h3>
      <div className="choice-wrap">
        {OPTIONS.map((o) => (
          <button key={o.label} className="chip chip-add" onClick={() => set([...items, o])}>
            <Plus size={16} strokeWidth={STROKE} /> {o.label}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
