import { useState } from "react";
import { DeleteButton, Field, Input } from "../../components/form";
import { Sheet } from "../../components/Sheet";
import { addDays, today } from "../../lib/date";
import { newId } from "../../lib/logs";
import { setDB, useDB } from "../../lib/store";
import { closeSheet, toast } from "../../lib/ui";

export function AwaySheet({ id }: { id?: string }) {
  const existing = useDB((d) => d.settings.awayPeriods.find((p) => p.id === id));
  const [start, setStart] = useState(existing?.start ?? today());
  const [end, setEnd] = useState(existing?.end ?? addDays(today(), 7));
  const [label, setLabel] = useState(existing?.label ?? "");
  const valid = start && end && end >= start;

  const save = () => {
    const p = { id: existing?.id ?? newId(), start, end, label: label.trim() || undefined };
    setDB((d) => ({
      ...d,
      settings: { ...d.settings, awayPeriods: existing ? d.settings.awayPeriods.map((x) => (x.id === p.id ? p : x)) : [...d.settings.awayPeriods, p] },
    }));
    toast(existing ? "Trip updated" : "Away period added");
    closeSheet();
  };

  return (
    <Sheet
      title={existing ? "Edit away period" : "Away period"}
      onClose={closeSheet}
      footer={<button className="btn btn-primary btn-block" disabled={!valid} onClick={save}>{existing ? "Save changes" : "Add"}</button>}
    >
      <div className="form">
        <p className="row-sub" style={{ margin: 0 }}>Gym sessions are hidden on these days. Runs and mobility stay planned.</p>
        <div className="form-row">
          <Field label="From"><Input type="date" value={start} onChange={(e) => setStart(e.target.value || today())} /></Field>
          <Field label="Until"><Input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value || start)} /></Field>
        </div>
        <Field label="Label (optional)"><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Holiday" /></Field>
        {existing && (
          <DeleteButton label="Delete away period" onDelete={() => {
            setDB((d) => ({ ...d, settings: { ...d.settings, awayPeriods: d.settings.awayPeriods.filter((x) => x.id !== existing.id) } }));
            toast("Away period deleted");
            closeSheet();
          }} />
        )}
      </div>
    </Sheet>
  );
}
