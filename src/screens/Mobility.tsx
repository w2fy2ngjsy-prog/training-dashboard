import { Check, Flame, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { Segmented } from "../components/form";
import { STROKE } from "../components/icons";
import { RoutinePlayer } from "../components/RoutinePlayer";
import { Sheet } from "../components/Sheet";
import { routineMinutes, type RoutineItem } from "../data/routines";
import { unlockAudio } from "../lib/beep";
import { addDays, today, weekStart, WEEKDAYS_SHORT } from "../lib/date";
import { findLog, ROUTINE_ITEMS, setTicks, streak, type Routine } from "../lib/mobility";
import { useDB } from "../lib/store";
import { mobilityTabStore, toast } from "../lib/ui";

const dur = (i: RoutineItem) =>
  i.reps ?? `${i.sets ? `${i.sets} × ` : ""}${i.sec >= 60 ? `${i.sec / 60} min` : `${i.sec} s`}${i.sides ? "/side" : ""}`;

export function Mobility() {
  const logs = useDB((d) => d.logs);
  const template = useDB((d) => d.settings.weekTemplate);
  const routine = mobilityTabStore.use();
  const [playing, setPlaying] = useState<RoutineItem[] | null>(null);
  const day = today();

  const items = ROUTINE_ITEMS[routine];
  const log = findLog(logs, routine, day);
  const ticked = new Set(log?.itemsDone ?? []);
  const s = useMemo(() => streak(logs, day), [logs, day]);
  const prehabDays = WEEKDAYS_SHORT.filter((_, i) => (template[i] ?? []).some((x) => x.kind === "prehab"));
  const wk = weekStart(day);

  const toggle = (id: string) => {
    const next = new Set(ticked);
    if (next.has(id)) next.delete(id); else next.add(id);
    setTicks(routine, [...next], day);
    if (next.size === items.length && !ticked.has(id)) toast(routine === "daily" ? "Daily mobility done" : "Prehab done");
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
    if (merged.length === items.length) toast(routine === "daily" ? "Daily mobility done" : "Prehab done");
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

      <div style={{ margin: "24px 0 12px" }}>
        <Segmented value={routine} onChange={(r: Routine) => mobilityTabStore.set(r)}
          options={[{ value: "daily", label: `Daily · ~${routineMinutes(ROUTINE_ITEMS.daily)} min` }, { value: "prehab", label: `Prehab · ~${routineMinutes(ROUTINE_ITEMS.prehab)} min` }]} />
      </div>

      <div className="section-head" style={{ alignItems: "center", marginBottom: 8 }}>
        <div className="row-sub" style={{ margin: "0 4px" }}>
          {routine === "daily" ? "Every day, 10–15 min" : `Shins and ankles${prehabDays.length ? ` · ${prehabDays.join(" + ")}` : ""}`}
        </div>
        <div className="row-sub num" style={{ margin: "0 4px" }}>{ticked.size} of {items.length} done</div>
      </div>
      <div className="progress" style={{ margin: "0 0 12px" }}><div style={{ width: `${(ticked.size / items.length) * 100}%`, transition: "width 200ms" }} /></div>

      <div className="list">
        {items.map((it) => {
          const on = ticked.has(it.id);
          return (
            <button className="row" key={it.id} onClick={() => toggle(it.id)} aria-pressed={on}>
              <span className={`check${on ? " on" : ""}`} aria-hidden><Check size={16} strokeWidth={3} /></span>
              <div className="row-main">
                <div className="row-title" style={on ? { color: "var(--text-2)" } : undefined}>{it.name}</div>
                <div className="row-sub">{it.cue}</div>
              </div>
              <div className="row-trail num" style={{ fontSize: 13, whiteSpace: "nowrap", alignSelf: "flex-start", marginTop: 2 }}>{dur(it)}</div>
            </button>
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
        <Sheet title={routine === "daily" ? "Daily mobility" : "Prehab"} onClose={() => setPlaying(null)}>
          <RoutinePlayer items={playing} onComplete={finish} onEnd={finish} />
        </Sheet>
      )}
    </main>
  );
}
