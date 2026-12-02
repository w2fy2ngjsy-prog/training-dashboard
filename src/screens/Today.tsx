import { Check, ChevronRight, Moon, PersonStanding, Settings as Gear } from "lucide-react";
import { useMemo } from "react";
import { SESSION_ICON, STROKE, TypeIcon } from "../components/icons";
import { daysBetween, fmtDayFull, fmtDayLong, today, weekday, weekStart } from "../lib/date";
import { fmtDuration, fmtKm, fmtPace } from "../lib/format";
import { useDB } from "../lib/store";
import { postRunItems, routineMinutes } from "../data/routines";
import { openSheet, toast } from "../lib/ui";
import { openLogger } from "./LogSheet";
import { unlockAudio } from "../lib/beep";
import { logPostRun } from "./PostRunSheet";

export function Today({ onSettings, onPlan }: { onSettings: () => void; onPlan: () => void }) {
  const settings = useDB((d) => d.settings);
  const evening = useDB((d) => d.meta.eveningStretch);
  const logs = useDB((d) => d.logs);
  const day = today();

  const goal = settings.goals.find((g) => g.id === settings.activeGoalId) ?? settings.goals[0];
  const daysLeft = goal ? daysBetween(day, goal.date) : 0;
  const planned = settings.weekTemplate[weekday(day)] ?? [];

  const week = useMemo(() => {
    const start = weekStart(day);
    const inWeek = logs.filter((l) => l.date >= start && l.date <= day);
    const km = inWeek.reduce((a, l) => a + (l.type === "run" && l.distanceKm ? l.distanceKm : 0), 0);
    const sessions = inWeek.filter((l) => l.type === "run" || l.type === "gym" || l.type === "surf").length;
    const plannedCount = Object.values(settings.weekTemplate).flat().filter((s) => s.kind !== "rest" && s.kind !== "prehab" && !s.optional).length;
    return { km, sessions, plannedCount };
  }, [logs, settings.weekTemplate, day]);

  return (
    <main className="screen">
      <header className="screen-header">
        <div>
          <div className="eyebrow">{fmtDayLong(day)}</div>
          <h1 className="title">Today</h1>
        </div>
        <button className="icon-btn" onClick={onSettings} aria-label="Settings">
          <Gear size={20} strokeWidth={STROKE} />
        </button>
      </header>

      {evening?.date === day && (
        <div className="card evening">
          <TypeIcon icon={Moon} accent />
          <button className="row-main" style={{ textAlign: "left" }} onClick={() => { unlockAudio(); openSheet({ kind: "postrun", long: evening.long, evening: true }); }}>
            <div className="row-title">Evening stretches</div>
            <div className="row-sub">~{routineMinutes(postRunItems(evening.long))} min · tap to start</div>
          </button>
          <button
            className="check" style={{ width: 36, height: 36 }} aria-label="Mark evening stretches done"
            onClick={() => { logPostRun(postRunItems(evening.long).map((i) => i.id), true); toast("Stretches done"); }}
          >
            <Check size={18} strokeWidth={2.6} color="var(--text-3)" />
          </button>
        </div>
      )}

      {goal && (
        <button className="card" style={{ width: "100%", textAlign: "left", display: "block" }} onClick={onPlan}>
          <div className="row-sub" style={{ marginTop: 0 }}>{goal.name}</div>
          <div style={{ display: "flex", alignItems: "baseline", marginTop: 8 }}>
            <span className="stat-big">{Math.max(0, daysLeft)}</span>
            <span className="stat-unit">days</span>
          </div>
          <div className="stat-label">
            {Math.floor(Math.max(0, daysLeft) / 7)} weeks · {goal.approxDate ? "around " : ""}{fmtDayFull(goal.date)}
          </div>
          {goal.kind === "time" && goal.targetTimeSec && goal.distanceKm && (
            <>
              <div className="divider" />
              <div className="stats">
                <div className="stat"><div className="v">{fmtDuration(goal.targetTimeSec)}</div><div className="l">Target time</div></div>
                <div className="stat"><div className="v">{fmtPace(goal.targetTimeSec / goal.distanceKm)}<small>/km</small></div><div className="l">Target pace</div></div>
                <div className="stat"><div className="v">{fmtKm(goal.distanceKm)}<small>km</small></div><div className="l">Distance</div></div>
              </div>
            </>
          )}
        </button>
      )}

      <h2 className="section-title">Planned</h2>
      <div className="list">
        {planned.map((s, i) => (
          <div className="row" key={i}>
            <TypeIcon icon={SESSION_ICON[s.kind]} accent={s.kind === "run"} />
            <div className="row-main">
              <div className="row-title">{s.label}</div>
              {s.optional && <div className="row-sub">Optional · or surf / rest</div>}
            </div>
            {(s.kind === "run" || s.kind === "gym" || s.kind === "surf") && (
              <button className="btn btn-secondary btn-sm" onClick={() => openLogger(s.kind as "run")}>Log</button>
            )}
          </div>
        ))}
        <div className="row">
          <TypeIcon icon={PersonStanding} />
          <div className="row-main">
            <div className="row-title">Mobility</div>
            <div className="row-sub">10–15 min</div>
          </div>
        </div>
      </div>

      <div className="section-head">
        <h2 className="section-title">This week</h2>
        <button className="link" onClick={onPlan} style={{ display: "inline-flex", alignItems: "center", color: "var(--accent)" }}>
          Plan <ChevronRight size={16} strokeWidth={STROKE} />
        </button>
      </div>
      <div className="card">
        <div className="stats">
          <div className="stat"><div className="v">{fmtKm(week.km)}<small>km</small></div><div className="l">Running</div></div>
          <div className="stat"><div className="v">{week.sessions}<small>/ {week.plannedCount}</small></div><div className="l">Sessions done</div></div>
        </div>
      </div>
    </main>
  );
}
