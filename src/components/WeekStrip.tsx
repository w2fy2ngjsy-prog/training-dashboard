import { Check } from "lucide-react";
import { addDays, WEEKDAYS_SHORT } from "../lib/date";
import type { Slot } from "../lib/plan";
import { SESSION_ICON } from "./icons";

/**
 * Mon–Sun with one dot per planned session: done (filled), missed (dashed),
 * today (accent ring), skipped/paused (faded). Days are tappable when `onDay` is set.
 */
export function WeekStrip({ slots, week, today, from, onDay }: {
  slots: Slot[]; week: string; today: string; from?: string; onDay?: (day: string) => void;
}) {
  return (
    <div className="week-strip">
      {WEEKDAYS_SHORT.map((label, i) => {
        const d = addDays(week, i);
        const daySlots = slots.filter((s) => s.day === d);
        const before = !!from && d < from;
        const body = (
          <>
            <div className={`ws-day${d === today ? " today" : ""}`}>{label[0]}</div>
            <div className="ws-dots">
              {daySlots.length === 0 && !before && <span className="ws-dot rest" aria-label="Rest" />}
              {daySlots.map((s) => {
                const Icon = SESSION_ICON[s.session.kind];
                return (
                  <span key={s.id} className={`ws-dot ${s.status}`} title={`${s.session.label}: ${s.status}`}>
                    {s.status === "done" ? <Check size={13} strokeWidth={3} /> : <Icon size={11} strokeWidth={2.4} />}
                  </span>
                );
              })}
            </div>
          </>
        );
        const style = before ? { opacity: 0.35 } : undefined;
        return onDay ? (
          <button key={label} className="ws-col" style={style} onClick={() => onDay(d)} aria-label={`Open ${label} in Plan`}>{body}</button>
        ) : (
          <div key={label} style={style}>{body}</div>
        );
      })}
    </div>
  );
}
