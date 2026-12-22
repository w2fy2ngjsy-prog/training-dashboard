import type { Log } from "../types";
import { fmtRelative } from "../lib/date";
import { fmtCm, fmtDuration, fmtKg, fmtKm, fmtMinutes, fmtPace } from "../lib/format";
import { LOG_ICON, TypeIcon } from "./icons";
import { planTitle } from "../lib/gym";

const RUN_TITLE = { easy: "Easy run", long: "Long run", quality: "Quality run", race: "Race", tt: "Time trial" } as const;

interface Stat { v: string; unit?: string; l: string }

export function describe(log: Log): { title: string; stats: Stat[] } {
  switch (log.type) {
    case "run": {
      const stats: Stat[] = [];
      if (log.distanceKm) stats.push({ v: fmtKm(log.distanceKm), unit: "km", l: "Distance" });
      if (log.distanceKm && log.durationSec) stats.push({ v: fmtPace(log.durationSec / log.distanceKm), unit: "/km", l: "Pace" });
      if (log.durationSec) stats.push({ v: fmtDuration(log.durationSec), l: "Time" });
      return { title: log.runType ? RUN_TITLE[log.runType] : "Run", stats };
    }
    case "gym": {
      const sets = log.exercises.reduce((a, e) => a + e.sets.length, 0);
      const volume = log.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.kg * s.reps, 0), 0);
      const stats: Stat[] = [];
      if (volume) stats.push({ v: fmtKg(volume), unit: volume >= 1000 ? "" : "kg", l: "Volume" });
      if (sets) stats.push({ v: String(sets), l: "Sets" });
      if (log.durationSec) stats.push({ v: fmtDuration(log.durationSec), l: "Duration" });
      else if (log.exercises.length) stats.push({ v: String(log.exercises.length), l: "Exercises" });
      const name = log.split[0].toUpperCase() + log.split.slice(1);
      return { title: log.plan ? planTitle(log.plan) : log.variant === "B" ? `${name} B` : name, stats };
    }
    case "surf": {
      const stats: Stat[] = [];
      if (log.minutes) stats.push({ v: fmtMinutes(log.minutes), l: "Time" });
      if (log.board) stats.push({ v: log.board, l: "Board" });
      if (log.rating) stats.push({ v: String(log.rating), unit: "/10", l: "Rating" });
      return { title: log.spot ? `Surf · ${log.spot}` : "Surf", stats };
    }
    case "flex": {
      const stats: Stat[] = [];
      if (log.toeTouchCm != null) stats.push({ v: fmtCm(log.toeTouchCm), unit: "cm", l: "Toe touch" });
      if (log.splitLeftCm != null) stats.push({ v: fmtCm(log.splitLeftCm), unit: "cm", l: "Split L" });
      if (log.splitRightCm != null) stats.push({ v: fmtCm(log.splitRightCm), unit: "cm", l: "Split R" });
      return { title: "Flexibility check", stats };
    }
    case "weight":
      return { title: "Bodyweight", stats: [{ v: log.kg.toFixed(1), unit: "kg", l: "Weight" }] };
    case "mobility":
      return {
        title: log.routine === "prehab" ? "Prehab" : log.routine === "postrun" ? "Post-run stretches" : log.routine === "splits" ? "Toe touch & splits" : "Mobility",
        stats: [{ v: String(log.itemsDone.length), l: "Stretches" }],
      };
  }
}

export function ActivityCard({ log, onOpen }: { log: Log; onOpen: () => void }) {
  const { title, stats } = describe(log);
  const notes = "notes" in log ? log.notes : undefined;
  return (
    <button className="card" onClick={onOpen}>
      <div className="activity-head">
        <TypeIcon icon={LOG_ICON[log.type]} />
        <div className="row-main">
          <div className="activity-title">{title}</div>
          <div className="activity-date">{fmtRelative(log.date)}</div>
        </div>
        {log.source === "v1" && <span className="badge">Imported</span>}
      </div>
      {stats.length > 0 && (
        <div className="stats activity-stats">
          {stats.map((s) => (
            <div className="stat" key={s.l}>
              <div className="v">{s.v}{s.unit && <small>{s.unit}</small>}</div>
              <div className="l">{s.l}</div>
            </div>
          ))}
        </div>
      )}
      {notes && <div className="activity-notes">{notes}</div>}
    </button>
  );
}

/** "Long run · 14 km" style one-liner. */
export function logLine(log: Log): string {
  const { title, stats } = describe(log);
  const s = stats[0];
  return s && log.type !== "weight" ? `${title} · ${s.v}${s.unit && s.unit !== "/10" ? ` ${s.unit}` : ""}` : title;
}
