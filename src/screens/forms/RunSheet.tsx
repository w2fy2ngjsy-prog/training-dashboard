import { useState } from "react";
import { DeleteButton, DurationInput, Field, Input, NumInput, ScaleInput, Segmented, TextArea } from "../../components/form";
import { Sheet } from "../../components/Sheet";
import { today } from "../../lib/date";
import { weekPlan } from "../../lib/plan";
import { fmtPace } from "../../lib/format";
import { deleteLog, newId, parseNum, saveLog } from "../../lib/logs";
import { getDB, useDB } from "../../lib/store";
import { closeSheet, openSheet, toast } from "../../lib/ui";
import type { RunLog, RunType } from "../../types";

const TYPES: { value: RunType; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "long", label: "Long" },
  { value: "quality", label: "Quality" },
  { value: "race", label: "Race" },
  { value: "tt", label: "TT" },
];

const split = (sec: number | null) => {
  if (!sec) return { h: "", m: "", s: "" };
  return { h: sec >= 3600 ? String(Math.floor(sec / 3600)) : "", m: String(Math.floor((sec % 3600) / 60)), s: String(sec % 60).padStart(2, "0") };
};

function defaultRunType(): RunType {
  const t = today();
  const run = weekPlan(getDB().settings, t).find((i) => i.day === t && i.session.kind === "run" && !i.skipped);
  return run?.session.runType ?? "easy";
}

export function RunSheet({ id }: { id?: string }) {
  const existing = useDB((d) => d.logs.find((l) => l.id === id && l.type === "run")) as RunLog | undefined;
  const [date, setDate] = useState(existing?.date ?? today());
  const [km, setKm] = useState(existing?.distanceKm ? String(existing.distanceKm) : "");
  const [dur, setDur] = useState(split(existing?.durationSec ?? null));
  const [runType, setRunType] = useState<RunType>(existing?.runType ?? defaultRunType());
  const [rpe, setRpe] = useState(existing?.rpe ?? 4);
  const [shin, setShin] = useState(existing?.shinPain ?? 0);
  const [ankle, setAnkle] = useState(existing?.anklePain ?? 0);
  const [notes, setNotes] = useState(existing?.notes ?? "");

  const distance = parseNum(km);
  const seconds = (parseInt(dur.h) || 0) * 3600 + (parseInt(dur.m) || 0) * 60 + (parseInt(dur.s) || 0);
  const pace = distance && seconds ? seconds / distance : null;
  // Imported v1 runs have no distance/time; allow editing their notes without inventing numbers.
  const valid = (!!distance && distance > 0 && seconds > 0) || (!!existing && !km && !seconds);

  const save = () => {
    const now = Date.now();
    const log: RunLog = {
      ...(existing ?? { id: newId(), createdAt: now, updatedAt: now }),
      type: "run", date, distanceKm: distance, durationSec: seconds || null, runType,
      rpe, shinPain: shin, anklePain: ankle, notes: notes.trim() || undefined,
    };
    saveLog(log);
    if (existing) { toast("Run updated"); closeSheet(); }
    else openSheet({ kind: "postrun", long: runType === "long" });
  };

  return (
    <Sheet
      title={existing ? "Edit run" : "Log run"}
      onClose={closeSheet}
      footer={<button className="btn btn-primary btn-block" disabled={!valid} onClick={save}>{existing ? "Save changes" : "Save run"}</button>}
    >
      <div className="form">
        <Segmented value={runType} options={TYPES} onChange={setRunType} />
        <div className="form-row">
          <Field label="Distance (km)"><NumInput value={km} onChange={setKm} placeholder="0.0" /></Field>
          <Field label="Date"><Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || today())} /></Field>
        </div>
        <Field label="Time" hint={pace ? <span className="num">{fmtPace(pace)} /km</span> : undefined}>
          <DurationInput {...dur} onChange={setDur} />
        </Field>
        <ScaleInput label="Effort (RPE)" value={rpe} min={1} onChange={setRpe} lowLabel="Very easy" highLabel="Max" />
        <ScaleInput label="Shin pain" value={shin} onChange={setShin} warnAt={4} lowLabel="None" highLabel="Severe" />
        <ScaleInput label="Ankle pain" value={ankle} onChange={setAnkle} warnAt={4} lowLabel="None" highLabel="Severe" />
        <Field label="Notes"><TextArea value={notes} onChange={setNotes} placeholder="How did it feel?" /></Field>
        {existing && <DeleteButton onDelete={() => { deleteLog(existing.id); toast("Run deleted"); closeSheet(); }} />}
      </div>
    </Sheet>
  );
}
