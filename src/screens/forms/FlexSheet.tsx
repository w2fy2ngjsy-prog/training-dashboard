import { useState } from "react";
import { DeleteButton, Field, Input, NumInput, Segmented } from "../../components/form";
import { Sheet } from "../../components/Sheet";
import { fmtDayShort, today } from "../../lib/date";
import { fmtCm } from "../../lib/format";
import { deleteLog, newId, parseNum, saveLog } from "../../lib/logs";
import { flexCheck } from "../../lib/mobility";
import { useDB } from "../../lib/store";
import { closeSheet, toast } from "../../lib/ui";
import type { FlexLog } from "../../types";

const str = (v: number | null | undefined) => (v == null ? "" : String(Math.abs(v)));

/** Flexibility check: toe touch + front split hip height per side, in cm. */
export function FlexSheet({ id }: { id?: string }) {
  const logs = useDB((d) => d.logs);
  const existing = logs.find((l) => l.id === id && l.type === "flex") as FlexLog | undefined;
  const { last } = flexCheck(logs.filter((l) => l.id !== id), today());
  const [date, setDate] = useState(existing?.date ?? today());
  const [past, setPast] = useState<"above" | "past">((existing?.toeTouchCm ?? 0) < 0 ? "past" : "above");
  const [toe, setToe] = useState(str(existing?.toeTouchCm));
  const [left, setLeft] = useState(str(existing?.splitLeftCm));
  const [right, setRight] = useState(str(existing?.splitRightCm));

  const toeV = parseNum(toe), leftV = parseNum(left), rightV = parseNum(right);
  const ok = (v: number | null) => v == null || (v >= 0 && v < 150);
  const valid = (toeV != null || leftV != null || rightV != null) && ok(toeV) && ok(leftV) && ok(rightV);

  const save = () => {
    const now = Date.now();
    saveLog({
      ...(existing ?? { id: newId(), createdAt: now, updatedAt: now }),
      type: "flex", date,
      toeTouchCm: toeV == null ? null : past === "past" ? -toeV : toeV,
      splitLeftCm: leftV, splitRightCm: rightV,
    });
    toast(existing ? "Check updated" : "Flexibility check saved");
    closeSheet();
  };

  const prev = (v: number | null | undefined) => (v == null ? undefined : `last ${fmtCm(v)}`);

  return (
    <Sheet
      title={existing ? "Edit flexibility check" : "Flexibility check"}
      onClose={closeSheet}
      footer={<button className="btn btn-primary btn-block" disabled={!valid} onClick={save}>{existing ? "Save changes" : "Save"}</button>}
    >
      <div className="form">
        <p className="row-sub" style={{ margin: 0 }}>
          Warm up first. Measure at a mild stretch, never pain.{last && !existing ? ` Last check ${fmtDayShort(last.date)}.` : ""}
        </p>
        <Field label="Date"><Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || today())} /></Field>

        <div className="eyebrow" style={{ marginTop: 8 }}>Toe touch · fingertips to floor</div>
        <Segmented value={past} onChange={setPast}
          options={[{ value: "above", label: "Above the floor" }, { value: "past", label: "Past the floor" }]} />
        <Field label="Distance (cm)" hint={prev(last?.toeTouchCm)}>
          <NumInput value={toe} onChange={setToe} placeholder={past === "past" ? "Below floor level" : "0 = touching"} />
        </Field>

        <div className="eyebrow" style={{ marginTop: 8 }}>Front split · front hip crease to floor</div>
        <div className="form-row">
          <Field label="Left leg front" hint={prev(last?.splitLeftCm)}><NumInput value={left} onChange={setLeft} placeholder="cm" /></Field>
          <Field label="Right leg front" hint={prev(last?.splitRightCm)}><NumInput value={right} onChange={setRight} placeholder="cm" /></Field>
        </div>
        {existing && <DeleteButton onDelete={() => { deleteLog(existing.id); toast("Entry deleted"); closeSheet(); }} />}
      </div>
    </Sheet>
  );
}
