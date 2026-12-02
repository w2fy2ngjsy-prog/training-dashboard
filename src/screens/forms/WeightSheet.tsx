import { useMemo, useState } from "react";
import { DeleteButton, Field, Input, NumInput } from "../../components/form";
import { Sheet } from "../../components/Sheet";
import { Sparkline } from "../../components/Sparkline";
import { fmtDayShort, today } from "../../lib/date";
import { deleteLog, newId, parseNum, saveLog } from "../../lib/logs";
import { useDB } from "../../lib/store";
import { closeSheet, toast } from "../../lib/ui";
import type { WeightLog } from "../../types";

export function WeightSheet({ id }: { id?: string }) {
  const logs = useDB((d) => d.logs);
  const goal = useDB((d) => d.settings.weightGoal);
  const existing = logs.find((l) => l.id === id && l.type === "weight") as WeightLog | undefined;

  const history = useMemo(
    () => logs.filter((l): l is WeightLog => l.type === "weight").sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt),
    [logs],
  );
  const latest = history.at(-1);
  const [date, setDate] = useState(existing?.date ?? today());
  const [kg, setKg] = useState(existing ? String(existing.kg) : "");
  const value = parseNum(kg);
  const valid = !!value && value > 20 && value < 300;

  const recent = history.slice(-30);
  const first = recent[0], last = recent.at(-1);
  const change = first && last ? last.kg - first.kg : 0;

  const save = () => {
    const now = Date.now();
    saveLog({ ...(existing ?? { id: newId(), createdAt: now, updatedAt: now }), type: "weight", date, kg: value! });
    toast(existing ? "Weight updated" : "Weight saved");
    closeSheet();
  };

  return (
    <Sheet
      title={existing ? "Edit weight" : "Bodyweight"}
      onClose={closeSheet}
      footer={<button className="btn btn-primary btn-block" disabled={!valid} onClick={save}>{existing ? "Save changes" : "Save"}</button>}
    >
      <div className="form">
        <div className="form-row">
          <Field label="Weight (kg)"><NumInput value={kg} onChange={setKg} placeholder={latest ? latest.kg.toFixed(1) : "75.0"} autoFocus={!existing} /></Field>
          <Field label="Date"><Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || today())} /></Field>
        </div>
        {recent.length >= 2 && first && last && (
          <div>
            <div className="stats" style={{ marginBottom: 12 }}>
              <div className="stat"><div className="v num">{first.kg.toFixed(1)}<small>kg</small></div><div className="l">{fmtDayShort(first.date)}</div></div>
              <div className="stat"><div className="v num">{last.kg.toFixed(1)}<small>kg</small></div><div className="l">{fmtDayShort(last.date)}</div></div>
              <div className="stat"><div className="v num">{change > 0 ? "+" : ""}{change.toFixed(1)}<small>kg</small></div><div className="l">Change</div></div>
            </div>
            <Sparkline values={recent.map((w) => w.kg)} target={goal?.target} />
            {goal && <div className="row-sub" style={{ marginTop: 6 }}>Dashed line: target {goal.target} kg</div>}
          </div>
        )}
        {existing && <DeleteButton onDelete={() => { deleteLog(existing.id); toast("Entry deleted"); closeSheet(); }} />}
      </div>
    </Sheet>
  );
}
