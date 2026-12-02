import { ChevronRight, Flag, Plane, Plus, RotateCcw } from "lucide-react";
import { useMemo } from "react";
import { Chart } from "../components/Chart";
import { STROKE, TypeIcon } from "../components/icons";
import { WeekStrip } from "../components/WeekStrip";
import { DEFAULT_WEEK } from "../data/defaults";
import { addDays, daysBetween, fmtDayFull, fmtDayShort, parseDay, today, weekday, weekStart, WEEKDAYS_SHORT } from "../lib/date";
import { fmtDuration, fmtKm, fmtPace } from "../lib/format";
import { isAway, planStart, runKmBetween, weekSummary } from "../lib/plan";
import { toast } from "../lib/ui";
import { setDB, useDB } from "../lib/store";
import { openSheet } from "../lib/ui";
import type { RunLog } from "../types";

const fmtKmY = (v: number) => `${fmtKm(v)} km`;

export function Plan() {
  const settings = useDB((d) => d.settings);
  const logs = useDB((d) => d.logs);
  const day = today();
  const goals = [...settings.goals].sort((a, b) => a.date.localeCompare(b.date));
  const goal = settings.goals.find((g) => g.id === settings.activeGoalId) ?? goals[0];
  const goalKm = goal?.kind === "time" ? goal.distanceKm : goal?.targetDistanceKm;
  const targetPace = goal?.kind === "time" && goal.targetTimeSec && goal.distanceKm ? goal.targetTimeSec / goal.distanceKm : undefined;

  const data = useMemo(() => {
    const runs = logs.filter((l): l is RunLog => l.type === "run" && !!l.distanceKm);
    const wk = weekStart(day);
    const weeks = Array.from({ length: 12 }, (_, i) => addDays(wk, (i - 11) * 7));
    const weekly = weeks.map((w) => ({ x: w, y: +runKmBetween(logs, w, addDays(w, 6)).toFixed(1) }));
    const longRuns = weeks
      .map((w) => ({ x: w, y: Math.max(0, ...runs.filter((r) => r.date >= w && r.date <= addDays(w, 6)).map((r) => r.distanceKm!)) }))
      .filter((p) => p.y > 0);
    const thisWeek = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(wk, i);
      return { x: d, y: +runKmBetween(logs, d, d).toFixed(1) };
    });
    const since12 = addDays(day, -84), since6 = addDays(day, -42);
    const longest = runs.filter((r) => r.date >= since12).reduce((a, r) => Math.max(a, r.distanceKm!), 0);
    const paces = runs.filter((r) => r.date >= since6 && r.distanceKm! >= 5 && r.durationSec).map((r) => r.durationSec! / r.distanceKm!);
    return { weekly, longRuns, thisWeek, longest, bestPace: paces.length ? Math.min(...paces) : null };
  }, [logs, day]);

  const week = useMemo(() => weekSummary(settings, logs, day, day), [settings, logs, day]);
  const away = [...settings.awayPeriods].filter((p) => p.end >= addDays(day, -30)).sort((a, b) => a.start.localeCompare(b.start));
  const customised = JSON.stringify(settings.weekTemplate) !== JSON.stringify(DEFAULT_WEEK);

  return (
    <main className="screen">
      <header className="screen-header"><h1 className="title">Plan</h1></header>

      {goal && goalKm && (
        <section className="card">
          <div className="row-sub" style={{ marginTop: 0 }}>{goal.name} · progress</div>
          <div className="stat-grid" style={{ marginTop: 12 }}>
            <div>
              <div className="stat"><div className="v num">{fmtKm(data.longest)}<small>/ {fmtKm(goalKm)} km</small></div><div className="l">Longest run · 12 wk</div></div>
              <div className="progress"><div style={{ width: `${Math.min(100, (data.longest / goalKm) * 100)}%` }} /></div>
            </div>
            {targetPace && (
              <div>
                <div className="stat">
                  <div className="v num">{data.bestPace ? fmtPace(data.bestPace) : "—"}<small>/ {fmtPace(targetPace)}</small></div>
                  <div className="l">Best pace ≥ 5 km · 6 wk</div>
                </div>
                <div className="progress"><div style={{ width: `${data.bestPace ? Math.min(100, (targetPace / data.bestPace) * 100) : 0}%` }} /></div>
              </div>
            )}
          </div>
          {targetPace && data.bestPace && (
            <div className="row-sub" style={{ marginTop: 12 }}>
              {data.bestPace <= targetPace ? "At goal pace over 5 km+. Now extend the distance." : `${fmtPace(data.bestPace - targetPace)} /km to find. Most of it comes from easy volume.`}
            </div>
          )}
        </section>
      )}

      <h2 className="section-title">This week</h2>
      <section className="card">
        <WeekStrip slots={week.slots} day={day} from={planStart(settings)} />
        <Chart data={data.thisWeek} kind="bar" height={120} fmtY={fmtKmY} fmtX={(x) => WEEKDAYS_SHORT[weekday(x)]} />
        <div className="stats" style={{ marginTop: 12 }}>
          <div className="stat"><div className="v num">{fmtKm(week.km)}<small>km</small></div><div className="l">Running</div></div>
          <div className="stat"><div className="v num">{week.done}<small>/ {week.planned}</small></div><div className="l">Sessions</div></div>
          <div className="stat"><div className="v num">{week.missedRuns}</div><div className="l">Runs missed</div></div>
        </div>
      </section>

      <h2 className="section-title">Running</h2>
      <section className="card graph-card">
        <div className="graph-title">Weekly distance</div>
        <div className="row-sub" style={{ marginTop: 0 }}>Last 12 weeks</div>
        <Chart data={data.weekly} kind="bar" fmtY={fmtKmY} fmtX={(x) => fmtDayShort(x)} />
      </section>
      <section className="card graph-card">
        <div className="graph-title">Long run</div>
        <div className="row-sub" style={{ marginTop: 0 }}>Longest run each week{goalKm ? ` · dashed line ${fmtKm(goalKm)} km` : ""}</div>
        {data.longRuns.length >= 2
          ? <Chart data={data.longRuns} target={goalKm} zeroBase fmtY={fmtKmY} fmtX={(x) => fmtDayShort(x)} />
          : <p className="graph-empty">Log a couple of weeks of runs to see your long-run trend.</p>}
      </section>

      <div className="section-head">
        <h2 className="section-title">Goals</h2>
        <button className="link" onClick={() => openSheet({ kind: "goal" })} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <Plus size={16} strokeWidth={STROKE} /> Add
        </button>
      </div>
      <div className="list">
        {goals.map((g) => {
          const left = daysBetween(day, g.date);
          const target =
            g.kind === "time" && g.targetTimeSec && g.distanceKm ? `${fmtDuration(g.targetTimeSec)} · ${fmtPace(g.targetTimeSec / g.distanceKm)}/km`
            : g.kind === "distance" ? (g.targetDistanceKm ? `Reach ${fmtKm(g.targetDistanceKm)} km` : "Distance goal")
            : g.distanceKm ? `${fmtKm(g.distanceKm)} km` : "";
          return (
            <button className="row" key={g.id} onClick={() => openSheet({ kind: "goal", id: g.id })}>
              <TypeIcon icon={Flag} accent={g.id === settings.activeGoalId} />
              <div className="row-main">
                <div className="row-title">{g.name}</div>
                <div className="row-sub">{g.approxDate ? "Around " : ""}{fmtDayFull(g.date)}{target && ` · ${target}`}</div>
              </div>
              <div className="row-trail num">{left >= 0 ? `${left}d` : "Done"}<ChevronRight size={18} strokeWidth={STROKE} /></div>
            </button>
          );
        })}
      </div>

      <h2 className="section-title">Plan start</h2>
      <div className="list">
        <div className="row plain">
          <div className="row-main">
            <div className="row-title">Started</div>
            <div className="row-sub">
              Week {Math.floor(Math.max(0, daysBetween(weekStart(planStart(settings)), day)) / 7) + 1} · missed sessions and weekly checks count from here
            </div>
          </div>
          <input
            type="date" className="input" style={{ width: 150, height: 40, fontSize: 15 }} aria-label="Plan start date"
            value={settings.planStartDate ?? day} max={day}
            onChange={(e) => e.target.value && setDB((d) => ({ ...d, settings: { ...d.settings, planStartDate: e.target.value } }))}
          />
        </div>
        <button className="row plain" onClick={() => {
          if (!window.confirm("Restart the plan from today? Earlier sessions stay in History but no longer count as missed.")) return;
          setDB((d) => ({ ...d, settings: { ...d.settings, planStartDate: day } }));
          toast("Plan restarted from today");
        }}>
          <RotateCcw size={18} strokeWidth={STROKE} color="var(--accent)" />
          <div className="row-main"><div className="row-title" style={{ color: "var(--accent)" }}>Restart plan</div></div>
        </button>
      </div>

      <div className="section-head">
        <h2 className="section-title">Weekly template</h2>
        {customised && (
          <button className="link" onClick={() => window.confirm("Reset the weekly template to the default?") && setDB((d) => ({ ...d, settings: { ...d.settings, weekTemplate: DEFAULT_WEEK } }))}>
            Reset
          </button>
        )}
      </div>
      <div className="list">
        {WEEKDAYS_SHORT.map((label, i) => {
          const items = settings.weekTemplate[i] ?? [];
          return (
            <button className={`week-row${weekday(day) === i ? " is-today" : ""}`} key={label} onClick={() => openSheet({ kind: "templateDay", day: i })} style={{ width: "100%", textAlign: "left" }}>
              <div className="week-day">{label}</div>
              <div className="week-items" style={{ display: "flex", alignItems: "center" }}>
                <span style={{ flex: 1 }}>
                  {items.length === 0 ? <span className="opt">Rest</span> : items.map((s, j) => (
                    <span key={j} className={s.optional ? "opt" : undefined}>{j > 0 && " + "}{s.label}{s.optional && " (optional)"}</span>
                  ))}
                </span>
                <ChevronRight size={18} strokeWidth={STROKE} color="var(--text-3)" />
              </div>
            </button>
          );
        })}
      </div>
      <p className="row-sub" style={{ margin: "12px 4px 0" }}>Plus 10–15 min mobility every day. Garmin Coach sets the actual run workouts.</p>

      <div className="section-head">
        <h2 className="section-title">Away</h2>
        <button className="link" onClick={() => openSheet({ kind: "away" })} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <Plus size={16} strokeWidth={STROKE} /> Add
        </button>
      </div>
      {away.length === 0 ? (
        <div className="card"><p className="graph-empty" style={{ margin: 0 }}>No trips planned. While away, gym sessions are hidden and only runs and mobility are planned.</p></div>
      ) : (
        <div className="list">
          {away.map((p) => (
            <button className="row" key={p.id} onClick={() => openSheet({ kind: "away", id: p.id })}>
              <TypeIcon icon={Plane} accent={isAway(settings, day) && day >= p.start && day <= p.end} />
              <div className="row-main">
                <div className="row-title">{p.label || "Away"}</div>
                <div className="row-sub">{fmtDayShort(p.start)} – {fmtDayShort(p.end)}{parseDay(p.end).getFullYear() !== parseDay(day).getFullYear() ? ` ${parseDay(p.end).getFullYear()}` : ""} · {daysBetween(p.start, p.end) + 1} days</div>
              </div>
              <ChevronRight size={18} strokeWidth={STROKE} color="var(--text-3)" />
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
