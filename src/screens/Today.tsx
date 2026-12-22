import { Check, ChevronRight, Moon, Pause, PersonStanding, Settings as Gear } from "lucide-react";
import { useMemo } from "react";
import { Banners } from "../components/Banners";
import { SESSION_ICON, STROKE, TypeIcon } from "../components/icons";
import { WeekStrip } from "../components/WeekStrip";
import { postRunItems, routineMinutes } from "../data/routines";
import { unlockAudio } from "../lib/sound";
import { daysBetween, fmtDayFull, fmtDayLong, fmtDayShort, today, weekday, weekStart, WEEKDAYS_SHORT } from "../lib/date";
import { fmtDuration, fmtKm, fmtPace } from "../lib/format";
import { isPrehabDay, pauseFor, planStart, resumed, weekPlan, weekSummary } from "../lib/plan";
import { setDB, useDB } from "../lib/store";
import { openSheet, toast } from "../lib/ui";
import { openLogger } from "./LogSheet";
import { logPostRun } from "./PostRunSheet";
import { HeartPulse, MoveHorizontal } from "lucide-react";
import { findLog, ROUTINE_ITEMS, ROUTINE_NAME, setTicks, splitsToday, streak, type Routine } from "../lib/mobility";
import type { Log } from "../types";

function MobilityRow({ routine, logs, day, onOpen, extra }: { routine: Routine; logs: Log[]; day: string; onOpen: () => void; extra?: string }) {
  const items = ROUTINE_ITEMS[routine];
  const n = findLog(logs, routine, day)?.itemsDone.length ?? 0;
  const done = n === items.length;
  return (
    <div className="row">
      <TypeIcon icon={routine === "daily" ? PersonStanding : routine === "prehab" ? HeartPulse : MoveHorizontal} accent={done} />
      <button className="row-main" style={{ textAlign: "left" }} onClick={onOpen}>
        <div className="row-title">{routine === "daily" ? "Mobility" : ROUTINE_NAME[routine]}</div>
        <div className="row-sub">
          {n > 0 && !done ? `${n} of ${items.length} done` : `~${routineMinutes(items)} min`}{extra ? ` · ${extra}` : ""}
        </div>
      </button>
      {done ? (
        <span className="status-done"><Check size={16} strokeWidth={2.6} />Done</span>
      ) : (
        <button className="check" style={{ width: 36, height: 36 }} aria-label={`Mark ${routine} done`}
          onClick={() => { setTicks(routine, items.map((i) => i.id), day); toast(`${ROUTINE_NAME[routine]} done`); }}>
          <Check size={18} strokeWidth={2.6} color="var(--text-3)" />
        </button>
      )}
    </div>
  );
}

export function Today({ onSettings, onPlan, onPlanDay, onMobility }: { onSettings: () => void; onPlan: () => void; onPlanDay: (day: string) => void; onMobility: (r: Routine) => void }) {
  const settings = useDB((d) => d.settings);
  const logs = useDB((d) => d.logs);
  const evening = useDB((d) => d.meta.eveningStretch);
  const day = today();

  const goal = settings.goals.find((g) => g.id === settings.activeGoalId) ?? settings.goals[0];
  const daysLeft = goal ? Math.max(0, daysBetween(day, goal.date)) : 0;
  const runPause = pauseFor(settings, "run", day);
  const gymPause = pauseFor(settings, "gym", day);
  const paused = runPause && gymPause ? "Running and gym" : runPause ? "Running" : gymPause ? "Gym" : null;
  const ends = [runPause, gymPause].filter((p) => !!p).map((p) => p.end);
  const pauseUntil = ends.every(Boolean) ? ends.sort().at(-1) : undefined;
  const week = useMemo(() => weekSummary(settings, logs, day, day), [settings, logs, day]);
  // Today's sessions after one-off moves; paused ones are hidden, skipped ones stay visible (muted).
  const planned = useMemo(() => weekPlan(settings, day).filter((i) => i.day === day && !i.paused && i.session.kind !== "rest"), [settings, day]);
  const mob = useMemo(() => streak(logs, day), [logs, day]);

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

      {paused && (
        <div className="card evening">
          <TypeIcon icon={Pause} accent />
          <div className="row-main">
            <div className="row-title">{paused} paused</div>
            <div className="row-sub">{pauseUntil ? `Until ${fmtDayShort(pauseUntil)}` : "Until you resume"} · mobility carries on</div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => {
            setDB((d) => ({ ...d, settings: resumed(d.settings, [runPause?.id, gymPause?.id].filter((x): x is string => !!x), day) }));
            toast(`${paused} resumed`);
          }}>Resume</button>
        </div>
      )}

      <Banners today={day} />

      {goal && (
        <button className="card" onClick={onPlan}>
          <div className="row-sub" style={{ marginTop: 0 }}>{goal.name}</div>
          <div style={{ display: "flex", alignItems: "baseline", marginTop: 8 }}>
            <span className="stat-big">{daysLeft}</span>
            <span className="stat-unit">days</span>
          </div>
          <div className="stat-label">
            {Math.floor(daysLeft / 7)} weeks{daysLeft % 7 ? ` ${daysLeft % 7} days` : ""} · {goal.approxDate ? "around " : ""}{fmtDayFull(goal.date)}
          </div>
          {goal.kind === "time" && goal.targetTimeSec && goal.distanceKm ? (
            <>
              <div className="divider" />
              <div className="stats">
                <div className="stat"><div className="v">{fmtDuration(goal.targetTimeSec)}</div><div className="l">Target time</div></div>
                <div className="stat"><div className="v">{fmtPace(goal.targetTimeSec / goal.distanceKm)}<small>/km</small></div><div className="l">Target pace</div></div>
                <div className="stat"><div className="v">{fmtKm(goal.distanceKm)}<small>km</small></div><div className="l">Distance</div></div>
              </div>
            </>
          ) : goal.kind === "distance" && goal.targetDistanceKm ? (
            <>
              <div className="divider" />
              <div className="stat"><div className="v">{fmtKm(goal.targetDistanceKm)}<small>km</small></div><div className="l">Distance goal</div></div>
            </>
          ) : null}
        </button>
      )}

      <h2 className="section-title">Planned</h2>
      <div className="list">
        {planned.length === 0 && !isPrehabDay(day) && (
          <div className="row">
            <TypeIcon icon={Moon} />
            <div className="row-main"><div className="row-title">Rest day</div></div>
          </div>
        )}
        {planned.map((it) => {
          const s = it.session;
          const slot = week.slots.find((x) => x.id === it.id);
          const loggable = s.kind === "run" || s.kind === "gym" || s.kind === "surf";
          const sub = it.skipped ? "Skipped this week" : it.movedFrom ? `Moved from ${WEEKDAYS_SHORT[weekday(it.movedFrom)]}` : s.optional ? "Optional · or surf / rest" : "";
          return (
            <div className="row" key={it.id} style={it.skipped ? { opacity: 0.6 } : undefined}>
              <TypeIcon icon={SESSION_ICON[s.kind]} accent={s.kind === "run" && !it.skipped} />
              <button className="row-main" style={{ textAlign: "left" }} onClick={() => openSheet({ kind: "session", day, id: it.id })}>
                <div className="row-title">{s.label}</div>
                {sub && <div className="row-sub">{sub}</div>}
              </button>
              {slot?.status === "done" ? (
                <span className="status-done"><Check size={16} strokeWidth={2.6} />Done</span>
              ) : loggable && !it.skipped ? (
                <button className="btn btn-secondary btn-sm" onClick={() => openLogger(s.kind as "run")}>Log it</button>
              ) : null}
            </div>
          );
        })}
        {isPrehabDay(day) && <MobilityRow routine="prehab" logs={logs} day={day} onOpen={() => onMobility("prehab")} extra="shins and ankles" />}
        {splitsToday(settings, logs, day) && <MobilityRow routine="splits" logs={logs} day={day} onOpen={() => onMobility("splits")} extra="do it warm" />}
        <MobilityRow routine="daily" logs={logs} day={day} onOpen={() => onMobility("daily")}
          extra={mob.current > 0 ? `${mob.current}-day streak` : undefined} />
      </div>

      <div className="section-head">
        <h2 className="section-title">This week</h2>
        <button className="link" onClick={onPlan} style={{ display: "inline-flex", alignItems: "center" }}>
          Plan <ChevronRight size={16} strokeWidth={STROKE} />
        </button>
      </div>
      <div className="card">
        <WeekStrip slots={week.slots} week={weekStart(day)} today={day} from={planStart(settings)} onDay={onPlanDay} />
        <div className="stats">
          <div className="stat"><div className="v">{fmtKm(week.km)}<small>km</small></div><div className="l">Running</div></div>
          <div className="stat"><div className="v">{week.done}<small>/ {week.planned}</small></div><div className="l">Sessions done</div></div>
          {week.missedRuns > 0 && <div className="stat"><div className="v">{week.missedRuns}</div><div className="l">Runs missed</div></div>}
          {week.bonus.filter((l) => l.date >= planStart(settings)).length > 0 && (
            <div className="stat"><div className="v">+{week.bonus.filter((l) => l.date >= planStart(settings)).length}</div><div className="l">Bonus</div></div>
          )}
        </div>
      </div>
    </main>
  );
}
