import { History as HistoryIcon } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { Segmented } from "../components/form";
import { Progress } from "./progress/Progress";
import { ActivityCard } from "../components/ActivityCard";
import { TypeIcon } from "../components/icons";
import { fmtMonth } from "../lib/date";
import { useDB } from "../lib/store";
import type { Log, LogType } from "../types";
import { editWorkout } from "../lib/gym";
import { openSheet, toast } from "../lib/ui";
import { openLogger } from "./LogSheet";

const FILTERS: { key: LogType | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "run", label: "Runs" },
  { key: "gym", label: "Gym" },
  { key: "surf", label: "Surf" },
  { key: "weight", label: "Weight" },
  { key: "mobility", label: "Mobility" },
];

const EMPTY: Record<LogType | "all", { text: string; action?: string }> = {
  all: { text: "Nothing logged yet.", action: "Log activity" },
  run: { text: "No runs yet.", action: "Log a run" },
  gym: { text: "No workouts yet.", action: "Start a workout" },
  surf: { text: "No surfs yet.", action: "Log a surf" },
  weight: { text: "No weigh-ins yet.", action: "Log your weight" },
  mobility: { text: "No mobility sessions yet. They appear here after stretching." },
  flex: { text: "No flexibility checks yet." },
};

export function openLog(l: Log) {
  if (l.type === "gym") { if (!editWorkout(l)) toast("Finish or discard the current workout first"); }
  else if (l.type === "mobility") openSheet({ kind: "mobilityEntry", id: l.id });
  else openSheet({ kind: l.type, id: l.id });
}

export function History({ onLog }: { onLog: () => void }) {
  const logs = useDB((d) => d.logs);
  const [filter, setFilter] = useState<LogType | "all">("all");
  const [view, setView] = useState<"feed" | "progress">("feed");

  const groups = useMemo(() => {
    const list = logs
      .filter((l) => filter === "all" || l.type === filter || (filter === "mobility" && l.type === "flex"))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    const out: { month: string; items: typeof list }[] = [];
    for (const l of list) {
      const m = l.date.slice(0, 7);
      if (out.at(-1)?.month !== m) out.push({ month: m, items: [] });
      out.at(-1)!.items.push(l);
    }
    return out;
  }, [logs, filter]);

  return (
    <main className="screen">
      <header className="screen-header">
        <h1 className="title">History</h1>
      </header>

      <div className="seg-top">
        <Segmented value={view} onChange={setView} options={[{ value: "feed", label: "Feed" }, { value: "progress", label: "Progress" }]} />
      </div>

      {view === "progress" ? <Progress /> : <>
      <div className="chips" role="toolbar" aria-label="Filter">
        {FILTERS.map((f) => (
          <button key={f.key} className="chip" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <div className="empty">
          <TypeIcon icon={HistoryIcon} />
          <p>{EMPTY[filter].text}</p>
          {EMPTY[filter].action && (
            <button className="btn btn-primary btn-sm" onClick={() => (filter === "all" ? onLog() : openLogger(filter as "run"))}>
              {EMPTY[filter].action}
            </button>
          )}
        </div>
      ) : (
        groups.map((g) => (
          <Fragment key={g.month}>
            <h2 className="feed-month">{fmtMonth(`${g.month}-01`)}</h2>
            {g.items.map((l) => <ActivityCard key={l.id} log={l} onOpen={() => openLog(l)} />)}
          </Fragment>
        ))
      )}
      </>}
    </main>
  );
}
