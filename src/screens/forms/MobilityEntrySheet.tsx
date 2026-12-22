import { DeleteButton } from "../../components/form";
import { Sheet } from "../../components/Sheet";
import { DAILY, LEGS_UP, POST_RUN, PREHAB, SPLITS } from "../../data/routines";
import { fmtDayFull } from "../../lib/date";
import { deleteLog } from "../../lib/logs";
import { useDB } from "../../lib/store";
import { closeSheet, toast } from "../../lib/ui";
import type { MobilityLog } from "../../types";

const NAMES = Object.fromEntries([...POST_RUN, LEGS_UP, ...DAILY, ...PREHAB, ...SPLITS].map((i) => [i.id, i.name]));
const TITLE = { daily: "Mobility", prehab: "Prehab", postrun: "Post-run stretches", splits: "Toe touch & splits" } as const;

export function MobilityEntrySheet({ id }: { id: string }) {
  const log = useDB((d) => d.logs.find((l) => l.id === id)) as MobilityLog | undefined;
  if (!log) return null;
  return (
    <Sheet title={TITLE[log.routine]} onClose={closeSheet}>
      <p className="row-sub" style={{ margin: "0 4px 12px" }}>{fmtDayFull(log.date)} · {log.complete ? "Completed" : "Partly done"}</p>
      <div className="list">
        {log.itemsDone.map((i) => (
          <div className="row plain" key={i}><div className="row-main"><div className="row-title">{NAMES[i] ?? i}</div></div></div>
        ))}
      </div>
      <div style={{ marginTop: 16 }}>
        <DeleteButton onDelete={() => { deleteLog(log.id); toast("Entry deleted"); closeSheet(); }} />
      </div>
    </Sheet>
  );
}
