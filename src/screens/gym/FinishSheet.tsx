import { Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { DeleteButton, Field, Input, NumInput, TextArea } from "../../components/form";
import { STROKE } from "../../components/icons";
import { Sheet } from "../../components/Sheet";
import { today } from "../../lib/date";
import { fmtKg } from "../../lib/format";
import { bestBefore, deleteLog, e1rm, isPR, parseNum, saveLog } from "../../lib/logs";
import { getDB, useDB } from "../../lib/store";
import { draftStore, gymOpenStore, toast, type GymDraft } from "../../lib/ui";
import type { GymLog, GymSet } from "../../types";
import { toSet } from "./GymSession";

export function FinishSheet({ draft, elapsed, onClose }: {
  draft: GymDraft; elapsed: number; onClose: () => void;
}) {
  const logs = useDB((d) => d.logs);
  const [date, setDate] = useState(draft.date);
  const [minutes, setMinutes] = useState(String(Math.max(1, Math.round(elapsed / 60))));
  const [notes, setNotes] = useState(draft.notes ?? "");

  const exercises = useMemo(
    () => draft.exercises
      .map((e) => ({ name: e.name, sets: e.sets.filter((s) => s.done).map((s) => toSet(s)).filter(Boolean) as GymSet[] }))
      .filter((e) => e.sets.length),
    [draft.exercises],
  );

  const prs = useMemo(() => exercises.flatMap((e) => {
    const best = bestBefore(logs, e.name, draft.id);
    const has = best.best > 0 || best.bodyweightReps > 0;
    const top = e.sets.filter((s) => isPR(s, best, has)).sort((a, b) => e1rm(b) - e1rm(a) || b.reps - a.reps)[0];
    return top ? [{ name: e.name, set: top }] : [];
  }), [exercises, logs, draft.id]);

  const sets = exercises.reduce((a, e) => a + e.sets.length, 0);
  const vol = exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.kg * s.reps, 0), 0);
  const existing = draft.editing ? (getDB().logs.find((l) => l.id === draft.id) as GymLog | undefined) : undefined;

  const save = () => {
    const now = Date.now();
    const mins = parseNum(minutes);
    const log: GymLog = {
      ...(existing ?? {}),
      id: draft.id, type: "gym", date, split: draft.split, variant: draft.variant, plan: draft.plan,
      exercises, durationSec: mins ? Math.round(mins * 60) : undefined, notes: notes.trim() || undefined,
      createdAt: draft.createdAt ?? draft.startedAt, updatedAt: now,
    };
    saveLog(log);
    draftStore.set(null);
    gymOpenStore.set(false);
    toast(draft.editing ? "Workout updated" : prs.length ? `Workout saved · ${prs.length} PR${prs.length > 1 ? "s" : ""}` : "Workout saved");
  };

  return (
    <Sheet
      title={draft.editing ? "Save workout" : "Workout complete"}
      onClose={onClose}
      footer={<button className="btn btn-primary btn-block" disabled={!sets} onClick={save}>{draft.editing ? "Save changes" : "Save workout"}</button>}
    >
      <div className="form">
        <div className="stats">
          <div className="stat"><div className="v num">{fmtKg(vol)}<small>{vol >= 1000 ? "" : "kg"}</small></div><div className="l">Volume</div></div>
          <div className="stat"><div className="v num">{sets}</div><div className="l">Sets</div></div>
          <div className="stat"><div className="v num">{exercises.length}</div><div className="l">Exercises</div></div>
          <div className="stat"><div className="v num">{prs.length}</div><div className="l">PRs</div></div>
        </div>
        {!sets && <div className="notice">Tick at least one set to save this workout.</div>}

        {prs.length > 0 && (
          <div className="list">
            {prs.map((p) => (
              <div className="row" key={p.name}>
                <span className="type-icon accent"><Trophy size={18} strokeWidth={STROKE} /></span>
                <div className="row-main">
                  <div className="row-title">{p.name}</div>
                  <div className="row-sub num">{p.set.kg} kg × {p.set.reps} · new best</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="form-row">
          <Field label="Date"><Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || today())} /></Field>
          <Field label="Duration (min)"><NumInput value={minutes} onChange={setMinutes} inputMode="numeric" /></Field>
        </div>
        <Field label="Notes"><TextArea value={notes} onChange={setNotes} placeholder="Energy, form, anything to remember" /></Field>
        {existing && (
          <DeleteButton label="Delete workout" onDelete={() => { deleteLog(existing.id); draftStore.set(null); gymOpenStore.set(false); toast("Workout deleted"); }} />
        )}
      </div>
    </Sheet>
  );
}
