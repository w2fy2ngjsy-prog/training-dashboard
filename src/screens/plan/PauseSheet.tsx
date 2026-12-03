import { useState } from "react";
import { DeleteButton, Field, Input, Segmented } from "../../components/form";
import { Sheet } from "../../components/Sheet";
import { addDays, today } from "../../lib/date";
import { newId } from "../../lib/logs";
import { resumed } from "../../lib/plan";
import { setDB, useDB } from "../../lib/store";
import { closeSheet, toast } from "../../lib/ui";
import type { Pause } from "../../types";

export const PAUSE_NAME = { run: "Running", gym: "Gym", both: "Running and gym" } as const;

export function PauseSheet({ id }: { id?: string }) {
  const existing = useDB((d) => d.settings.pauses.find((p) => p.id === id));
  const t = today();
  const [what, setWhat] = useState<Pause["what"]>(existing?.what ?? "run");
  const [start, setStart] = useState(existing?.start ?? t);
  const [open, setOpen] = useState<"resume" | "date">(existing && existing.end ? "date" : "resume");
  const [end, setEnd] = useState(existing?.end ?? addDays(t, 7));
  const [label, setLabel] = useState(existing?.label ?? "");
  const valid = !!start && (open === "resume" || end >= start);
  const active = existing && existing.start <= t && (!existing.end || existing.end >= t);

  const save = () => {
    const p: Pause = { id: existing?.id ?? newId(), what, start, end: open === "date" ? end : undefined, label: label.trim() || undefined };
    setDB((d) => ({
      ...d,
      settings: { ...d.settings, pauses: existing ? d.settings.pauses.map((x) => (x.id === p.id ? p : x)) : [...d.settings.pauses, p] },
    }));
    toast(existing ? "Pause updated" : `${PAUSE_NAME[what]} paused`);
    closeSheet();
  };

  return (
    <Sheet
      title={existing ? "Edit pause" : "Pause"}
      onClose={closeSheet}
      footer={<button className="btn btn-primary btn-block" disabled={!valid} onClick={save}>
        {existing ? "Save changes" : `Pause ${PAUSE_NAME[what].toLowerCase()}`}
      </button>}
    >
      <div className="form">
        <Segmented value={what} onChange={setWhat}
          options={[{ value: "run", label: "Running" }, { value: "gym", label: "Gym" }, { value: "both", label: "Both" }]} />
        <p className="row-sub" style={{ margin: 0 }}>
          Paused sessions aren’t planned or missed{what !== "gym" ? ", and running checks are off" : ""}. Mobility carries on. Anything you log still counts as a bonus.
        </p>
        <Field label="From"><Input type="date" value={start} onChange={(e) => setStart(e.target.value || t)} /></Field>
        <Segmented value={open} onChange={setOpen}
          options={[{ value: "resume", label: "Until I resume" }, { value: "date", label: "Until a date" }]} />
        {open === "date" && (
          <Field label="Last paused day"><Input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value || start)} /></Field>
        )}
        <Field label="Note (optional)"><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Travel, injury…" /></Field>
        {active && (
          <button className="btn btn-secondary btn-block" onClick={() => {
            setDB((d) => ({ ...d, settings: resumed(d.settings, [existing.id], t) }));
            toast(`${PAUSE_NAME[existing.what]} resumed`);
            closeSheet();
          }}>Resume today</button>
        )}
        {existing && (
          <DeleteButton label="Delete pause" onDelete={() => {
            setDB((d) => ({ ...d, settings: { ...d.settings, pauses: d.settings.pauses.filter((x) => x.id !== existing.id) } }));
            toast("Pause deleted");
            closeSheet();
          }} />
        )}
      </div>
    </Sheet>
  );
}
