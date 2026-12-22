import { ChevronRight, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { Chart, StackedBars } from "../../components/Chart";
import { GraphCard, startNow } from "../../components/GraphCard";
import { STROKE } from "../../components/icons";
import { fmtDayShort, parseDay, today, weekStart } from "../../lib/date";
import { fmtCm, fmtKm, fmtPace } from "../../lib/format";
import { activityMonths, bodyStats, exerciseStats, flexSeries, RANGES, rangeStart, runningSeries, surfStats, type Range } from "../../lib/progress";
import { useDB } from "../../lib/store";
import { openSheet } from "../../lib/ui";
import type { Log } from "../../types";

type Section = "running" | "strength" | "body" | "flex" | "surf" | "all";
const SECTIONS: { key: Section; label: string }[] = [
  { key: "running", label: "Running" },
  { key: "strength", label: "Strength" },
  { key: "body", label: "Body" },
  { key: "flex", label: "Flex" },
  { key: "surf", label: "Surf" },
  { key: "all", label: "All" },
];

const fmtMonthShort = (x: string) => parseDay(x).toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
const km = (v: number) => `${fmtKm(v)} km`;
const pace = (v: number) => `${fmtPace(v)}/km`;
const kg = (v: number) => `${v.toFixed(1)} kg`;
const hrs = (v: number) => `${v.toFixed(1)} h`;

/** Drop the current, still-running period so START → NOW compares complete weeks/months. */
const complete = <T extends { x: string }>(pts: T[], current: string) => (pts.at(-1)?.x === current ? pts.slice(0, -1) : pts);
const thisWeek = () => weekStart(today());
const thisMonth = () => `${today().slice(0, 7)}-01`;

export const setLabel = (s: { kg: number; reps: number }) => (s.kg ? `${s.kg} × ${s.reps}` : `${s.reps} reps`);

export function Progress() {
  const logs = useDB((d) => d.logs);
  const settings = useDB((d) => d.settings);
  const [section, setSection] = useState<Section>("running");
  const [range, setRange] = useState<Range>("3M");
  const day = today();
  const start = useMemo(() => rangeStart(range, logs, day), [range, logs, day]);

  const goal = settings.goals.find((g) => g.id === settings.activeGoalId);
  const goalKm = (goal?.kind === "time" ? goal.distanceKm : goal?.targetDistanceKm) ?? 21.1;
  const goalPace = goal?.kind === "time" && goal.targetTimeSec && goal.distanceKm ? goal.targetTimeSec / goal.distanceKm : 7200 / 21.1;

  return (
    <div>
      <div className="chips compact" role="toolbar" aria-label="Progress section">
        {SECTIONS.map((s) => (
          <button key={s.key} className="chip" aria-pressed={section === s.key} onClick={() => setSection(s.key)}>{s.label}</button>
        ))}
      </div>
      <div className="range" role="toolbar" aria-label="Range">
        {RANGES.map((r) => <button key={r} aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>)}
      </div>

      {section === "running" && <Running logs={logs} start={start} goalKm={goalKm} goalPace={goalPace} />}
      {section === "strength" && <Strength logs={logs} start={start} />}
      {section === "body" && <Body logs={logs} start={start} target={settings.weightGoal?.target} />}
      {section === "flex" && <Flex logs={logs} start={start} />}
      {section === "surf" && <Surf logs={logs} start={start} />}
      {section === "all" && <All logs={logs} start={start} />}
    </div>
  );
}

type L = Log[];

function Running({ logs, start, goalKm, goalPace }: { logs: L; start: string; goalKm: number; goalPace: number }) {
  const s = useMemo(() => runningSeries(logs, start), [logs, start]);
  return (
    <>
      <GraphCard title="Weekly distance" empty={s.weekly.length < 2}
        summary={startNow(complete(s.weekly, thisWeek()), km, (x) => `w/c ${fmtDayShort(x)}`)}>
        <Chart data={s.weekly} kind="bar" fmtY={km} fmtX={(x) => fmtDayShort(x)} />
      </GraphCard>
      <GraphCard title="Longest run" sub={`Longest run each week · dashed line ${fmtKm(goalKm)} km`} empty={s.longest.length < 2}
        summary={startNow(complete(s.longest, thisWeek()), km, (x) => `w/c ${fmtDayShort(x)}`)}>
        <Chart data={s.longest} target={goalKm} zeroBase fmtY={km} fmtX={(x) => fmtDayShort(x)} />
      </GraphCard>
      <GraphCard title="Average pace" sub={`Weekly average of runs ≥ 5 km · faster is higher · dashed line ${fmtPace(goalPace)}/km`} empty={s.pace.length < 2}
        emptyText="Log at least two runs of 5 km or more to see your pace trend."
        summary={startNow(complete(s.pace, thisWeek()), pace, (x) => `w/c ${fmtDayShort(x)}`, { lowerIsBetter: true, fmtDelta: (d) => fmtPace(d) })}>
        <Chart data={s.pace} target={goalPace} invert fmtY={pace} fmtX={(x) => fmtDayShort(x)} />
      </GraphCard>
      <p className="row-sub" style={{ margin: "4px 4px 0" }}>Imported runs without distance are left out.</p>
    </>
  );
}

function Strength({ logs, start }: { logs: L; start: string }) {
  const ex = useMemo(() => exerciseStats(logs, start), [logs, start]);
  return (
    <>
      <h2 className="section-title" style={{ marginTop: 8 }}>Exercises</h2>
      {ex.length === 0 ? (
        <div className="card"><p className="graph-empty" style={{ margin: 0 }}>No workouts in this range.</p></div>
      ) : (
        <div className="list">
          {ex.map((e) => {
            const a = e.inRange[0], b = e.inRange.at(-1)!;
            return (
              <button className="row plain" key={e.name} onClick={() => openSheet({ kind: "exercise", name: e.name })}>
                <div className="row-main">
                  <div className="row-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</span>
                    {e.recentPR && <span className="pr-badge"><Trophy size={11} strokeWidth={2.4} />PR</span>}
                  </div>
                  <div className="row-sub num">{e.inRange.length > 1 ? `${setLabel(a.best)} → ${setLabel(b.best)}` : `${setLabel(b.best)} · 1 session`}</div>
                </div>
                <div className="row-trail num" style={{ color: e.pct && e.pct > 0 ? "var(--accent)" : "var(--text-2)", fontWeight: 600 }}>
                  {e.pct == null ? "—" : `${e.pct >= 0 ? "+" : "−"}${Math.abs(Math.round(e.pct * 100))}%`}
                  <ChevronRight size={18} strokeWidth={STROKE} color="var(--text-3)" />
                </div>
              </button>
            );
          })}
        </div>
      )}
      <p className="row-sub" style={{ margin: "8px 4px 0" }}>Change in estimated 1-rep max, first to latest session. Tap for detail.</p>
    </>
  );
}

function Body({ logs, start, target }: { logs: L; start: string; target?: number }) {
  const b = useMemo(() => bodyStats(logs, start, target), [logs, start, target]);
  const losing = target == null || b.points.length === 0 || target < b.points[0].y;
  const base = startNow(b.points, kg, fmtDayShort, { fmtDelta: (d) => `${d.toFixed(1)} kg`, lowerIsBetter: losing });
  const delta = b.points.length >= 2 ? b.points.at(-1)!.y - b.points[0].y : 0;
  const summary = base && { ...base, pct: delta < 0 ? "Lost" : delta > 0 ? "Gained" : "No change" };
  const rate = b.perWeek;

  return (
    <GraphCard
      title="Bodyweight"
      sub={`Dots: weigh-ins · line: weekly average${target != null ? ` · dashed: ${target} kg target` : ""}`}
      empty={b.points.length < 2}
      emptyText="Log your weight a couple of times in this range to see the trend."
      summary={summary}
    >
      <Chart data={b.points} overlay={b.weekly.length >= 2 ? b.weekly : undefined} pointsOnly={b.weekly.length >= 2}
        timeScale target={target} height={180} fmtY={kg} fmtX={fmtDayShort} />
      <div className="divider" />
      <div className="stats">
        <div className="stat">
          {target == null ? (
            <><div className="v">—</div><div className="l">No target set</div></>
          ) : b.toGo != null && (losing ? b.toGo > 0 : b.toGo < 0) ? (
            <><div className="v num">{Math.abs(b.toGo).toFixed(1)}<small>kg to go</small></div><div className="l">Target {target} kg</div></>
          ) : (
            <><div className="v" style={{ color: "var(--accent)" }}>Reached</div><div className="l">Target {target} kg</div></>
          )}
        </div>
        <div className="stat">
          <div className="v num" style={rate != null && (losing ? rate < 0 : rate > 0) ? { color: "var(--accent)" } : undefined}>
            {rate == null ? "—" : `${rate > 0 ? "+" : rate < 0 ? "−" : "±"}${Math.abs(rate).toFixed(2)}`}<small>kg/wk</small>
          </div>
          <div className="l">Avg change · last 4 weeks</div>
        </div>
      </div>
      <button className="link" style={{ marginTop: 12, fontSize: 15, color: "var(--accent)", fontWeight: 500 }} onClick={() => openSheet({ kind: "settings" })}>
        {target == null ? "Set a target in Settings" : "Edit target in Settings"}
      </button>
    </GraphCard>
  );
}

const cm = (v: number) => `${fmtCm(v)} cm`;

function Flex({ logs, start }: { logs: L; start: string }) {
  const f = useMemo(() => flexSeries(logs, start), [logs, start]);
  const sum = (pts: { x: string; y: number }[], pct = true) => {
    const s = startNow(pts, cm, fmtDayShort, { lowerIsBetter: true, fmtDelta: cm });
    // % change means nothing around zero (toe touch crosses the floor).
    return s && !pct ? { ...s, pct: undefined } : s;
  };
  const emptyText = "Log a flexibility check every 2 weeks to see your progress.";
  const cards = [
    { title: "Toe touch", sub: "Fingertips to floor · dashed line: floor · below it = past your toes", pts: f.toe },
    { title: "Front split · left leg front", sub: "Hip crease to floor · dashed line: full split", pts: f.left },
    { title: "Front split · right leg front", sub: "Hip crease to floor · dashed line: full split", pts: f.right },
  ];
  return (
    <>
      {cards.map((c) => (
        <GraphCard key={c.title} title={c.title} sub={c.sub} empty={c.pts.length < 2} emptyText={emptyText} summary={sum(c.pts, c.title !== "Toe touch")}>
          <Chart data={c.pts} target={0} timeScale zeroBase={c.pts.every((p) => p.y >= 0)} fmtY={cm} fmtX={fmtDayShort} />
        </GraphCard>
      ))}
      <button className="btn btn-secondary btn-block" onClick={() => openSheet({ kind: "flex" })}>Log a flexibility check</button>
    </>
  );
}

function Surf({ logs, start }: { logs: L; start: string }) {
  const s = useMemo(() => surfStats(logs, start), [logs, start]);
  const sessions = s.perMonth.map((m) => ({ x: m.x, y: m.sessions }));
  const hours = s.perMonth.map((m) => ({ x: m.x, y: m.hours }));
  const maxBoard = Math.max(1, ...s.byBoard.map((b) => b.sessions));
  const maxSpot = Math.max(1, ...s.bySpot.map((b) => b.sessions));
  return (
    <>
      <section className="card graph-card">
        <div className="graph-title">Totals</div>
        <div className="stat-grid" style={{ marginTop: 12 }}>
          <div className="stat"><div className="v num">{s.totals.yearSessions}<small>· {hrs(s.totals.yearHours)}</small></div><div className="l">This year</div></div>
          <div className="stat"><div className="v num">{s.totals.allSessions}<small>· {hrs(s.totals.allHours)}</small></div><div className="l">All time</div></div>
        </div>
        {s.cumulative.length >= 2 && <Chart data={s.cumulative} zeroBase height={120} fmtY={(v) => `${Math.round(v)} surfs`} fmtX={fmtDayShort} />}
      </section>
      <GraphCard title="Sessions per month" empty={sessions.length < 2} emptyText="Surf data for at least two months is needed for a trend."
        summary={startNow(complete(sessions, thisMonth()), (v) => String(v), fmtMonthShort)}>
        <Chart data={sessions} kind="bar" fmtY={(v) => `${Math.round(v)}`} fmtX={fmtMonthShort} />
      </GraphCard>
      <GraphCard title="Hours in the water" empty={hours.length < 2} emptyText="Surf data for at least two months is needed for a trend."
        summary={startNow(complete(hours, thisMonth()), hrs, fmtMonthShort)}>
        <Chart data={hours} kind="bar" fmtY={hrs} fmtX={fmtMonthShort} />
      </GraphCard>
      {[{ title: "By board", rows: s.byBoard, max: maxBoard }, { title: "By spot", rows: s.bySpot, max: maxSpot }].map((b) => (
        <section className="card graph-card" key={b.title}>
          <div className="graph-title">{b.title}</div>
          {b.rows.length === 0 ? <p className="graph-empty">No surfs in this range.</p> : b.rows.map((r) => (
            <div key={r.name} style={{ marginTop: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15 }}>
                <span>{r.name}</span><span className="num" style={{ color: "var(--text-2)" }}>{r.sessions} · {hrs(r.hours)}</span>
              </div>
              <div className="hbar" style={{ width: `${(r.sessions / b.max) * 100}%` }} />
            </div>
          ))}
        </section>
      ))}
    </>
  );
}

const SERIES = [
  { key: "run", label: "Run", color: "#2fbf9f" },
  { key: "gym", label: "Gym", color: "#e4e4e7" },
  { key: "surf", label: "Surf", color: "#1d6f5e" },
  { key: "mobility", label: "Mobility", color: "#5b5b62" },
];

function All({ logs, start }: { logs: L; start: string }) {
  const rows = useMemo(() => activityMonths(logs, start), [logs, start]);
  const totals = rows.map((r) => ({ x: r.x, y: Object.values(r.values).reduce((a, b) => a + b, 0) }));
  return (
    <GraphCard title="Sessions per month" sub="By activity type" empty={rows.length < 1}
      summary={startNow(complete(totals, thisMonth()), (v) => String(v), fmtMonthShort)}>
      <StackedBars rows={rows} series={SERIES} fmtX={fmtMonthShort} />
    </GraphCard>
  );
}
