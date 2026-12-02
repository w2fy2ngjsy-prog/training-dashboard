import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "../../components/form";
import { STROKE } from "../../components/icons";
import { Sheet } from "../../components/Sheet";
import { knownExercises } from "../../lib/logs";
import { useDB } from "../../lib/store";

export function AddExerciseSheet({ exclude, onPick, onClose }: { exclude: string[]; onPick: (name: string) => void; onClose: () => void }) {
  const logs = useDB((d) => d.logs);
  const [q, setQ] = useState("");
  const all = useMemo(() => knownExercises(logs).filter((n) => !exclude.includes(n)), [logs, exclude]);
  const query = q.trim().toLowerCase();
  const list = query ? all.filter((n) => n.toLowerCase().includes(query)) : all;
  const exact = all.some((n) => n.toLowerCase() === query) || exclude.some((n) => n.toLowerCase() === query);

  return (
    <Sheet title="Add exercise" onClose={onClose}>
      <Input placeholder="Search or type a new exercise" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      <div className="list" style={{ marginTop: 12 }}>
        {query && !exact && (
          <button className="row plain" onClick={() => onPick(q.trim())}>
            <Plus size={18} strokeWidth={STROKE} color="var(--accent)" />
            <div className="row-main"><div className="row-title" style={{ color: "var(--accent)" }}>Add “{q.trim()}”</div></div>
          </button>
        )}
        {list.map((n) => (
          <button className="row plain" key={n} onClick={() => onPick(n)}>
            <div className="row-main"><div className="row-title" style={{ fontWeight: 500 }}>{n}</div></div>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
