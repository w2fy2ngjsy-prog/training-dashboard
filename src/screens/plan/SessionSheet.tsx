import { SkipForward, Undo2 } from "lucide-react";
import { STROKE } from "../../components/icons";
import { Sheet } from "../../components/Sheet";
import { addDays, fmtDayLong, weekday, weekStart, WEEKDAYS_SHORT } from "../../lib/date";
import { weekPlan, withOverride } from "../../lib/plan";
import { setDB, useDB } from "../../lib/store";
import { closeSheet, toast } from "../../lib/ui";

/** One-off changes to a planned session for a single week. The weekly plan stays as it is. */
export function SessionSheet({ day, id }: { day: string; id: string }) {
  const settings = useDB((d) => d.settings);
  const item = weekPlan(settings, day).find((i) => i.id === id);
  if (!item) return null;
  const start = weekStart(item.origin);

  const change = (c: Parameters<typeof withOverride>[2], msg: string) => {
    setDB((d) => ({ ...d, settings: withOverride(d.settings, item, c) }));
    toast(msg);
    closeSheet();
  };

  return (
    <Sheet title={item.session.label} onClose={closeSheet}>
      <p className="row-sub" style={{ margin: "0 4px 16px" }}>
        {fmtDayLong(item.day)}
        {item.movedFrom ? ` · moved from ${WEEKDAYS_SHORT[weekday(item.movedFrom)]}` : ""}
        {item.skipped ? " · skipped this week" : ""}
        {item.paused ? " · paused" : ""}
      </p>

      <h3 className="eyebrow" style={{ margin: "0 4px 8px" }}>Move to…</h3>
      <div className="day-pick">
        {WEEKDAYS_SHORT.map((label, i) => {
          const d = addDays(start, i);
          const here = d === item.day;
          return (
            <button key={label} className="chip" aria-pressed={here} disabled={here}
              onClick={() => change(d === item.origin ? null : { action: "move", to: d }, d === item.origin ? "Back on its usual day" : `Moved to ${label}`)}>
              {label}
            </button>
          );
        })}
      </div>

      <div className="list" style={{ marginTop: 16 }}>
        {item.skipped ? (
          <button className="row" onClick={() => change(null, "Back in the plan")}>
            <Undo2 size={20} strokeWidth={STROKE} color="var(--accent)" />
            <div className="row-main"><div className="row-title">Don’t skip</div></div>
          </button>
        ) : (
          <button className="row" onClick={() => change({ action: "skip" }, "Skipped this week")}>
            <SkipForward size={20} strokeWidth={STROKE} color="var(--text-2)" />
            <div className="row-main">
              <div className="row-title">Skip this week</div>
              <div className="row-sub">Not counted as missed</div>
            </div>
          </button>
        )}
        {item.movedFrom && (
          <button className="row" onClick={() => change(null, "Back on its usual day")}>
            <Undo2 size={20} strokeWidth={STROKE} color="var(--accent)" />
            <div className="row-main"><div className="row-title">Move back to {WEEKDAYS_SHORT[weekday(item.origin)]}</div></div>
          </button>
        )}
      </div>
      <p className="row-sub" style={{ margin: "12px 4px 0" }}>Only this week changes. Your weekly plan stays the same.</p>
    </Sheet>
  );
}
