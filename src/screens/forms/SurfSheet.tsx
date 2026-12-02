import { useState } from "react";
import { ChoiceWithAdd, DeleteButton, Field, Input, NumInput, ScaleInput, TextArea, Toggle } from "../../components/form";
import { Sheet } from "../../components/Sheet";
import { today } from "../../lib/date";
import { deleteLog, newId, parseNum, saveLog } from "../../lib/logs";
import { setDB, useDB } from "../../lib/store";
import { closeSheet, toast } from "../../lib/ui";
import type { Settings, SurfLog } from "../../types";

const addTo = (key: "boards" | "spots") => (v: string) =>
  setDB((d) => ({ ...d, settings: { ...d.settings, [key]: [...d.settings[key], v] } as Settings }));

export function SurfSheet({ id }: { id?: string }) {
  const existing = useDB((d) => d.logs.find((l) => l.id === id && l.type === "surf")) as SurfLog | undefined;
  const settings = useDB((d) => d.settings);
  const [date, setDate] = useState(existing?.date ?? today());
  const [spot, setSpot] = useState(existing ? existing.spot : settings.lastSpot);
  const [board, setBoard] = useState(existing ? existing.board : settings.lastBoard);
  const [minutes, setMinutes] = useState(existing?.minutes ? String(existing.minutes) : "");
  const [waveSize, setWaveSize] = useState(existing?.waveSize ?? "");
  const [wind, setWind] = useState(existing?.wind ?? "");
  const [conditions, setConditions] = useState(existing?.conditions ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [rating, setRating] = useState(existing?.rating ?? 6);
  const [cardio, setCardio] = useState(existing?.countsAsCardio ?? false);

  const mins = parseNum(minutes);
  const valid = !!mins && mins > 0;

  const save = () => {
    const now = Date.now();
    const log: SurfLog = {
      ...(existing ?? { id: newId(), createdAt: now, updatedAt: now }),
      type: "surf", date, spot, board, minutes: mins ? Math.round(mins) : null,
      waveSize: waveSize.trim() || undefined, wind: wind.trim() || undefined,
      conditions: conditions.trim() || undefined, notes: notes.trim() || undefined,
      rating, countsAsCardio: cardio,
    };
    saveLog(log);
    if (!existing) setDB((d) => ({ ...d, settings: { ...d.settings, lastSpot: spot, lastBoard: board } }));
    toast(existing ? "Surf updated" : "Surf saved");
    closeSheet();
  };

  return (
    <Sheet
      title={existing ? "Edit surf" : "Log surf"}
      onClose={closeSheet}
      footer={<button className="btn btn-primary btn-block" disabled={!valid} onClick={save}>{existing ? "Save changes" : "Save surf"}</button>}
    >
      <div className="form">
        <Field label="Spot">
          <ChoiceWithAdd value={spot} options={settings.spots} onChange={setSpot} onAdd={addTo("spots")} noun="spot" />
        </Field>
        <Field label="Board">
          <ChoiceWithAdd value={board} options={settings.boards} onChange={setBoard} onAdd={addTo("boards")} noun="board" />
        </Field>
        <div className="form-row">
          <Field label="Time in water (min)"><NumInput value={minutes} onChange={setMinutes} placeholder="90" inputMode="numeric" /></Field>
          <Field label="Date"><Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || today())} /></Field>
        </div>
        <div className="form-row">
          <Field label="Wave size"><Input value={waveSize} onChange={(e) => setWaveSize(e.target.value)} placeholder="3–4 ft" /></Field>
          <Field label="Wind"><Input value={wind} onChange={(e) => setWind(e.target.value)} placeholder="Light offshore" /></Field>
        </div>
        <Field label="Conditions"><Input value={conditions} onChange={(e) => setConditions(e.target.value)} placeholder="Clean, long lines, mid tide" /></Field>
        <Field label="How it went"><TextArea value={notes} onChange={setNotes} placeholder="What went well, what you worked on" /></Field>
        <ScaleInput label="Rating" value={rating} min={1} onChange={setRating} lowLabel="Rough" highLabel="Epic" />
        <Toggle label="Counts as cardio" sub="Can stand in for an easy run this week" checked={cardio} onChange={setCardio} />
        {existing && <DeleteButton onDelete={() => { deleteLog(existing.id); toast("Surf deleted"); closeSheet(); }} />}
      </div>
    </Sheet>
  );
}
