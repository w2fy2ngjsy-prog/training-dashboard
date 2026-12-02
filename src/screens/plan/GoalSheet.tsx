import { useState } from "react";
import { DeleteButton, DurationInput, Field, Input, NumInput, Segmented, Toggle } from "../../components/form";
import { Sheet } from "../../components/Sheet";
import { today } from "../../lib/date";
import { fmtPace } from "../../lib/format";
import { newId, parseNum } from "../../lib/logs";
import { setDB, useDB } from "../../lib/store";
import { closeSheet, toast } from "../../lib/ui";
import type { Goal } from "../../types";

const split = (sec?: number) =>
  sec ? { h: String(Math.floor(sec / 3600)), m: String(Math.floor((sec % 3600) / 60)).padStart(2, "0"), s: String(sec % 60).padStart(2, "0") } : { h: "", m: "", s: "" };

export function GoalSheet({ id }: { id?: string }) {
  const settings = useDB((d) => d.settings);
  const existing = settings.goals.find((g) => g.id === id);
  const [name, setName] = useState(existing?.name ?? "");
  const [date, setDate] = useState(existing?.date ?? today());
  const [kind, setKind] = useState<Goal["kind"]>(existing?.kind ?? "time");
  const [dist, setDist] = useState(existing?.distanceKm ? String(existing.distanceKm) : "21.1");
  const [time, setTime] = useState(split(existing?.targetTimeSec));
  const [target, setTarget] = useState(existing?.targetDistanceKm ? String(existing.targetDistanceKm) : "");
  const [approx, setApprox] = useState(existing?.approxDate ?? false);
  const [active, setActive] = useState(existing ? settings.activeGoalId === existing.id : settings.goals.length === 0);

  const km = parseNum(dist);
  const sec = (parseInt(time.h) || 0) * 3600 + (parseInt(time.m) || 0) * 60 + (parseInt(time.s) || 0);
  const valid = name.trim() && date && (kind === "distance" || (km && km > 0));

  const save = () => {
    const goal: Goal = {
      id: existing?.id ?? newId(), name: name.trim(), date, kind, approxDate: approx || undefined,
      ...(kind === "time"
        ? { distanceKm: km ?? undefined, targetTimeSec: sec || undefined }
        : { targetDistanceKm: parseNum(target) ?? undefined }),
    };
    setDB((d) => ({
      ...d,
      settings: {
        ...d.settings,
        goals: existing ? d.settings.goals.map((g) => (g.id === goal.id ? goal : g)) : [...d.settings.goals, goal],
        activeGoalId: active ? goal.id : d.settings.activeGoalId === goal.id ? null : d.settings.activeGoalId,
      },
    }));
    toast(existing ? "Goal updated" : "Goal added");
    closeSheet();
  };

  const remove = () => {
    setDB((d) => {
      const goals = d.settings.goals.filter((g) => g.id !== existing!.id);
      return { ...d, settings: { ...d.settings, goals, activeGoalId: d.settings.activeGoalId === existing!.id ? goals[0]?.id ?? null : d.settings.activeGoalId } };
    });
    toast("Goal deleted");
    closeSheet();
  };

  return (
    <Sheet
      title={existing ? "Edit goal" : "New goal"}
      onClose={closeSheet}
      footer={<button className="btn btn-primary btn-block" disabled={!valid} onClick={save}>{existing ? "Save changes" : "Add goal"}</button>}
    >
      <div className="form">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Half marathon sub-2:00" /></Field>
        <Segmented value={kind} onChange={setKind} options={[{ value: "time", label: "Target time" }, { value: "distance", label: "Distance reached" }]} />
        <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value || today())} /></Field>
        {kind === "time" ? (
          <>
            <Field label="Distance (km)"><NumInput value={dist} onChange={setDist} /></Field>
            <Field label="Target time" hint={km && sec ? <span className="num">{fmtPace(sec / km)} /km</span> : undefined}>
              <DurationInput {...time} onChange={setTime} />
            </Field>
          </>
        ) : (
          <Field label="Distance to reach (km)"><NumInput value={target} onChange={setTarget} placeholder="15" /></Field>
        )}
        <Toggle label="Date is approximate" checked={approx} onChange={setApprox} />
        <Toggle label="Active goal" sub="Drives the countdown on Today" checked={active} onChange={setActive} />
        {existing && <DeleteButton label="Delete goal" onDelete={remove} />}
      </div>
    </Sheet>
  );
}
