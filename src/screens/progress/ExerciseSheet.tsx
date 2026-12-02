import { useMemo } from "react";
import { Chart } from "../../components/Chart";
import { GraphCard, startNow } from "../../components/GraphCard";
import { Sheet } from "../../components/Sheet";
import { LIFT_TARGETS } from "../../data/gymPlans";
import { fmtDayShort } from "../../lib/date";
import { fmtKg } from "../../lib/format";
import { exerciseStats } from "../../lib/progress";
import { useDB } from "../../lib/store";
import { closeSheet } from "../../lib/ui";
import { setLabel } from "./Progress";

export function ExerciseSheet({ name }: { name: string }) {
  const logs = useDB((d) => d.logs);
  const stat = useMemo(() => exerciseStats(logs, "0000-00-00").find((e) => e.name === name), [logs, name]);
  if (!stat) return null;

  const unit = stat.bodyweight ? "reps" : "kg";
  const fmt = (v: number) => (stat.bodyweight ? `${Math.round(v)} reps` : `${v.toFixed(1)} kg`);
  const metric = stat.sessions.map((s) => ({ x: s.date, y: s.metric, hi: s.pr }));
  const vol = stat.sessions.map((s) => ({ x: s.date, y: Math.round(s.volume) }));
  const best = [...stat.sessions].sort((a, b) => b.metric - a.metric)[0];
  const prs = stat.sessions.filter((s) => s.pr).length;
  const targets = LIFT_TARGETS[name];

  return (
    <Sheet title={name} onClose={closeSheet}>
      <div className="stats" style={{ margin: "4px 0 16px" }}>
        <div className="stat"><div className="v num">{setLabel(best.best)}</div><div className="l">Best set</div></div>
        <div className="stat"><div className="v num">{stat.sessions.length}</div><div className="l">Sessions</div></div>
        <div className="stat"><div className="v num">{prs}</div><div className="l">PRs</div></div>
      </div>
      <GraphCard
        title={stat.bodyweight ? "Best reps" : "Estimated 1-rep max"} sub={stat.bodyweight ? undefined : "Epley formula · rings mark PRs"}
        empty={metric.length < 2} emptyText="Do this exercise at least twice to see a trend."
        summary={startNow(metric, fmt, fmtDayShort, { fmtDelta: (d) => `${stat.bodyweight ? Math.round(d) : d.toFixed(1)} ${unit}` })}
      >
        <Chart data={metric} fmtY={fmt} fmtX={fmtDayShort} />
      </GraphCard>
      <GraphCard title="Volume per session" sub="Weight × reps, all sets" empty={vol.length < 2 || stat.bodyweight}
        emptyText={stat.bodyweight ? "Bodyweight exercise: volume isn’t tracked." : "Do this exercise at least twice to see a trend."}
        summary={startNow(vol, (v) => `${fmtKg(v)}${v >= 1000 ? "" : " kg"}`, fmtDayShort)}>
        <Chart data={vol} kind="bar" fmtY={(v) => `${fmtKg(v)}${v >= 1000 ? "" : " kg"}`} fmtX={fmtDayShort} />
      </GraphCard>
      {targets && (
        <p className="row-sub num" style={{ margin: "0 4px" }}>Phase targets: {targets.map((t) => `${t.ph} ${t.kg} kg`).join(" · ")}</p>
      )}
    </Sheet>
  );
}
