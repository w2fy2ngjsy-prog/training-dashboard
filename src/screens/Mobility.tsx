import { Check, Flame, Play, Ruler } from "lucide-react";
import { useMemo, useState } from "react";
import { Segmented } from "../components/form";
import { STROKE, TypeIcon } from "../components/icons";
import { RoutinePlayer } from "../components/RoutinePlayer";
import { StretchArt } from "../components/StretchArt";
import { Sheet } from "../components/Sheet";
import { PREHAB_DAYS } from "../data/defaults";
import { routineMinutes, type RoutineItem } from "../data/routines";
import { unlockAudio } from "../lib/sound";
import { addDays, fmtDayShort, today, weekStart, WEEKDAYS_SHORT } from "../lib/date";
import { findLog, flexCheck, longRunOn, ROUTINE_ITEMS, ROUTINE_NAME, setTicks, splitsDays, streak, type Routine } from "../lib/mobility";
import { setDB, useDB } from "../lib/store";
import { mobilityTabStore, openSheet, toast } from "../lib/ui";

const dur = (i: RoutineItem) =>
  i.reps ?? (i.phases ? `${i.sets} × ${i.phases.map((p) => p.sec).join("+")} s${i.sides ? "/leg" : ""}` : `${i.sets ? `${i.sets} × ` : ""}${i.sec >= 60 ? `${i.sec / 60} min` : `${i.sec} s`}${i.sides ? "/side" : ""}`);

export function Mobility() {
  const logs = useDB((d) => d.logs);
  const routine = mobilityTabStore.use();
  const settings = useDB((d) => d.settings);
  const sDays = splitsDays(settings);
  const longRun = routine === "splits" && longRunOn(settings, logs, today());
  const flex = useMemo(() => flexCheck(logs, today()), [logs]);
  const toggleDay = (i: number) => setDB((d) => {
    const cur = splitsDays(d.settings);
    const next = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].sort();
    return { ...d, settings: { ...d.settings, splitsDays: next } };
  });
  const [playing, setPlaying] = useState<RoutineItem[] | null>(null);
  const day = today();

  const items = ROUTINE_ITEMS[routine];
  const log = findLog(logs, routine, day);
  const ticked = new Set(log?.itemsDone ?? []);
  const s = useMemo(() => streak(logs, day), [logs, day]);
  const prehabDays = PREHAB_DAYS.map((i) => WEEKDAYS_SHORT[i]);
  const wk = weekStart(day);

  const toggle = (id: string) => {
    const next = new Set(ticked);
    if (next.has(id)) next.delete(id); else next.add(id);
    setTicks(routine, [...next], day);
    if (next.size === items.length && !ticked.has(id)) toast(`${ROUTINE_NAME[routine]} done`);
  };

  const start = () => {
    unlockAudio();
    const remaining = items.filter((i) => !ticked.has(i.id));
    setPlaying(remaining.length ? remaining : items);
  };

  const finish = (ids: string[]) => {
    const merged = [...new Set([...ticked, ...ids])];
    setTicks(routine, merged, day);
    setPlaying(null);
    if (merged.length === items.length) toast(`${ROUTINE_NAME[routine]} done`);
  };

  return (
    <main className="screen">
      <header className="screen-header"><h1 className="title">Mobility</h1></header>

      <section className="card">
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <span className="stat-big">{s.current}</span>
              <span className="stat-unit">{s.current === 1 ? "day" : "days"}</span>
            </div>
            <div className="stat-label">Current streak{s.best > s.current ? ` · best ${s.best}` : ""}</div>
          </div>
          <Flame size={28} strokeWidth={STROKE} color={s.doneToday ? "var(--accent)" : "var(--text-3)"} />
        </div>
        <div className="divider" />
        <div className="week-strip" style={{ marginBottom: 0 }}>
          {WEEKDAYS_SHORT.map((label, i) => {
            const d = addDays(wk, i);
            const done = s.days.has(d);
            return (
              <div key={label}>
                <div className={`ws-day${d === day ? " today" : ""}`}>{label[0]}</div>
                <div className="ws-dots">
                  <span className={`ws-dot${done ? " done" : d === day ? " today" : ""}`}>{done && <Check size={13} strokeWidth={3} />}</span>
                </div>
              </div>
            );
          })}
        </div>
        <p className="row-sub" style={{ margin: "12px 0 0" }}>The daily routine or post-run stretches keep the streak going.</p>
      </section>

      <div className="card evening" style={{ marginTop: 8 }}>
        <TypeIcon icon={Ruler} accent={flex.dueIn <= 0} />
        <div className="row-main">
          <div className="row-title">Flexibility check</div>
          <div className="row-sub">
            {!flex.last ? "Take your first check" : flex.dueIn > 0 ? `Next check: in ${flex.dueIn} ${flex.dueIn === 1 ? "day" : "days"}` : flex.dueIn === 0 ? "Next check: today" : `Due since ${fmtDayShort(addDays(flex.last.date, 14))}`}
          </div>
        </div>
        <button className={`btn btn-sm ${flex.dueIn <= 0 ? "btn-primary" : "btn-secondary"}`} onClick={() => openSheet({ kind: "flex" })}>Log check</button>
      </div>

      <div style={{ margin: "24px 0 12px" }}>
        <Segmented value={routine} onChange={(r: Routine) => mobilityTabStore.set(r)}
          options={[{ value: "daily", label: "Daily" }, { value: "prehab", label: "Prehab" }, { value: "splits", label: "Splits" }]} />
      </div>

      <div className="section-head" style={{ alignItems: "center", marginBottom: 8 }}>
        <div className="row-sub" style={{ margin: "0 4px" }}>
          {routine === "daily" ? `Every day · ~${routineMinutes(items)} min`
            : routine === "prehab" ? `Shins and ankles · ${prehabDays.join(" + ")} · ~${routineMinutes(items)} min`
            : `Toe touch & front splits · ~${routineMinutes(items)} min`}
        </div>
        <div className="row-sub num" style={{ margin: "0 4px" }}>{ticked.size} of {items.length} done</div>
      </div>
      {routine === "splits" && (
        <div style={{ margin: "0 0 12px" }}>
          <div className="day-pick" role="group" aria-label="Splits days">
            {WEEKDAYS_SHORT.map((label, i) => (
              <button key={label} className="chip" aria-pressed={sDays.includes(i)} onClick={() => toggleDay(i)}>{label}</button>
            ))}
          </div>
          <p className="row-sub" style={{ margin: "8px 4px 0" }}>
            {longRun ? "Long run today: skip splits, they’re not for after long runs. " : ""}
            Do it warm, after a run, gym or a shower. Never cold, never to pain.
          </p>
        </div>
      )}
      <div className="progress" style={{ margin: "0 0 12px" }}><div style={{ width: `${(ticked.size / items.length) * 100}%`, transition: "width 200ms" }} /></div>

      <div className="list">
        {items.map((it) => {
          const on = ticked.has(it.id);
          return (
            <div className="row stretch-row" key={it.id}>
              <button className={`check${on ? " on" : ""} tick-btn`} onClick={() => toggle(it.id)} aria-pressed={on} aria-label={`${on ? "Untick" : "Tick"} ${it.name}`}>
                <Check size={16} strokeWidth={3} />
              </button>
              <button className="illus-btn" onClick={() => openSheet({ kind: "stretch", id: it.id })} aria-label={`How to: ${it.name}`}>
                <StretchArt id={it.id} name={it.name} />
              </button>
              <button className="row-tap" onClick={() => toggle(it.id)} aria-pressed={on}>
                <div className="row-main">
                  <div className="row-title" style={on ? { color: "var(--text-2)" } : undefined}>{it.name}</div>
                  <div className="row-sub">{it.cue}</div>
                </div>
                <div className="row-trail num" style={{ fontSize: 13, whiteSpace: "nowrap", alignSelf: "flex-start", marginTop: 2 }}>{dur(it)}</div>
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 16 }}>
        <button className="btn btn-primary btn-block" onClick={start}>
          <Play size={18} strokeWidth={STROKE} />
          {ticked.size === 0 ? "Start routine" : ticked.size === items.length ? "Do it again" : "Continue routine"}
        </button>
        {ticked.size < items.length && (
          <button className="btn btn-text btn-block" onClick={() => { setTicks(routine, items.map((i) => i.id), day); toast("Marked as done"); }}>
            Mark all done
          </button>
        )}
      </div>

      {playing && (
        <Sheet title={ROUTINE_NAME[routine]} onClose={() => setPlaying(null)}>
          <RoutinePlayer items={playing} onComplete={finish} onEnd={finish} />
        </Sheet>
      )}
    </main>
  );
}
