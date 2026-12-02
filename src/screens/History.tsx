import { History as HistoryIcon } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { ActivityCard } from "../components/ActivityCard";
import { TypeIcon } from "../components/icons";
import { fmtMonth } from "../lib/date";
import { useDB } from "../lib/store";
import type { LogType } from "../types";

const FILTERS: { key: LogType | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "run", label: "Runs" },
  { key: "gym", label: "Gym" },
  { key: "surf", label: "Surf" },
  { key: "weight", label: "Weight" },
  { key: "mobility", label: "Mobility" },
];

export function History({ onLog }: { onLog: () => void }) {
  const logs = useDB((d) => d.logs);
  const [filter, setFilter] = useState<LogType | "all">("all");

  const groups = useMemo(() => {
    const list = logs
      .filter((l) => filter === "all" || l.type === filter)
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
          <p>{filter === "all" ? "Nothing logged yet." : `No ${FILTERS.find((f) => f.key === filter)?.label.toLowerCase()} logged yet.`}</p>
          <button className="btn btn-primary btn-sm" onClick={onLog}>Log activity</button>
        </div>
      ) : (
        groups.map((g) => (
          <Fragment key={g.month}>
            <h2 className="feed-month">{fmtMonth(`${g.month}-01`)}</h2>
            {g.items.map((l) => <ActivityCard key={l.id} log={l} />)}
          </Fragment>
        ))
      )}
    </main>
  );
}
