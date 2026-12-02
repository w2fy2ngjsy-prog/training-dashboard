import { Check } from "lucide-react";
import { addDays, weekStart, WEEKDAYS_SHORT } from "../lib/date";
import type { Slot } from "../lib/plan";
import { SESSION_ICON } from "./icons";

/** Mon–Sun with one dot per planned session: done (filled), missed (dashed), today (accent ring). */
export function WeekStrip({ slots, day, from }: { slots: Slot[]; day: string; from?: string }) {
  const start = weekStart(day);
  return (
    <div className="week-strip">
      {WEEKDAYS_SHORT.map((label, i) => {
        const d = addDays(start, i);
        const daySlots = slots.filter((s) => s.day === d);
        return (
          <div key={label} style={from && d < from ? { opacity: 0.35 } : undefined}>
            <div className={`ws-day${d === day ? " today" : ""}`}>{label[0]}</div>
            <div className="ws-dots">
              {daySlots.length === 0 && !(from && d < from) && <span className="ws-dot rest" aria-label="Rest" />}
              {daySlots.map((s, j) => {
                const Icon = SESSION_ICON[s.session.kind];
                return (
                  <span key={j} className={`ws-dot ${s.status}`} title={`${s.session.label}: ${s.status}`}>
                    {s.status === "done" ? <Check size={13} strokeWidth={3} /> : <Icon size={11} strokeWidth={2.4} />}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
