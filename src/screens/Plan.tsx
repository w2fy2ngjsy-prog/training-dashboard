import { Flag } from "lucide-react";
import { TypeIcon } from "../components/icons";
import { daysBetween, fmtDayFull, today, weekday, WEEKDAYS_SHORT } from "../lib/date";
import { fmtDuration, fmtPace } from "../lib/format";
import { useDB } from "../lib/store";

export function Plan() {
  const settings = useDB((d) => d.settings);
  const day = today();
  const goals = [...settings.goals].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <main className="screen">
      <header className="screen-header">
        <h1 className="title">Plan</h1>
      </header>

      <h2 className="section-title" style={{ marginTop: 0 }}>Goals</h2>
      <div className="list">
        {goals.map((g) => {
          const left = daysBetween(day, g.date);
          const target =
            g.kind === "time" && g.targetTimeSec && g.distanceKm
              ? `${fmtDuration(g.targetTimeSec)} · ${fmtPace(g.targetTimeSec / g.distanceKm)}/km`
              : g.kind === "distance"
                ? g.targetDistanceKm ? `Reach ${g.targetDistanceKm} km` : "Distance goal"
                : g.distanceKm ? `${g.distanceKm} km` : "";
          return (
            <div className="row" key={g.id}>
              <TypeIcon icon={Flag} accent={g.id === settings.activeGoalId} />
              <div className="row-main">
                <div className="row-title">{g.name}</div>
                <div className="row-sub">{g.approxDate ? "Around " : ""}{fmtDayFull(g.date)}{target && ` · ${target}`}</div>
              </div>
              <div className="row-trail num">{left >= 0 ? `${left}d` : "Done"}</div>
            </div>
          );
        })}
      </div>

      <h2 className="section-title">Weekly template</h2>
      <div className="list">
        {WEEKDAYS_SHORT.map((label, i) => (
          <div className={`week-row${weekday(day) === i ? " is-today" : ""}`} key={label}>
            <div className="week-day">{label}</div>
            <div className="week-items">
              {(settings.weekTemplate[i] ?? []).map((s, j) => (
                <span key={j} className={s.optional ? "opt" : undefined}>
                  {j > 0 && " + "}{s.label}{s.optional && " (optional)"}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="row-sub" style={{ margin: "12px 4px 0" }}>Plus 10–15 min mobility every day.</p>
    </main>
  );
}
